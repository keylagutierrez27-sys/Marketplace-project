"""UniMarket OpenAPI profile validator 1.0.0. All resolution is offline.

This validates the supported OpenAPI 3.0.3 profile, not every possible OAS feature.
Unknown features fail closed. PyYAML parses syntax; JSON Schema Draft 4 validates
schema definitions and examples, with explicit OAS nullable/trim adaptations.
"""
from copy import deepcopy
from importlib.metadata import version
from pathlib import Path
import json
import re
import sys

import yaml
from jsonschema import Draft4Validator, FormatChecker, ValidationError, validators
from referencing import Registry

VERSION = "1.0.0"
ROOT = Path(__file__).resolve().parents[2]
CONTRACT = ROOT / "specs/002-first-delivery/contracts/openapi.yaml"


class ProfileError(Exception):
    def __init__(self, category):
        self.category = category
        super().__init__(category)


def require(condition, category="invalid_document"):
    if not condition:
        raise ProfileError(category)


def check_versions():
    for requirement in Path(__file__).with_name("requirements.txt").read_text(encoding="utf-8").splitlines():
        if requirement.strip():
            package, expected = requirement.split("==")
            require(version(package) == expected, "tool_version_mismatch")


class UniqueLoader(yaml.SafeLoader):
    pass


def unique_mapping(loader, node, deep=False):
    result = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node, deep=deep)
        require(isinstance(key, str) and key not in result, "invalid_yaml_mapping")
        result[key] = loader.construct_object(value_node, deep=deep)
    return result


UniqueLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, unique_mapping)


def load_contract():
    return yaml.load(CONTRACT.read_text(encoding="utf-8"), Loader=UniqueLoader)


def keys(value, allowed, required=()):
    require(isinstance(value, dict))
    require(set(required) <= set(value) <= set(allowed), "unsupported_or_missing_feature")


def blocked_resource(_uri):
    raise ProfileError("external_reference_forbidden")


def trim_keyword(_validator, enabled, instance, _schema):
    if enabled and isinstance(instance, str) and not instance.strip(" "):
        yield ValidationError("empty_after_ascii_trim")


def points_keyword(_validator, limit, instance, schema):
    if isinstance(instance, str):
        value = instance.strip(" ") if schema.get("x-unimarket-ascii-trim") else instance
        if len(value) > limit:
            yield ValidationError("unicode_codepoint_limit")


LocalValidator = validators.extend(Draft4Validator, {
    "x-unimarket-ascii-trim": trim_keyword,
    "x-unimarket-max-codepoints": points_keyword,
})


class Profile:
    expected_operations = {('post', '/requests/{id}/decision'), ('get', '/admin/access'), ('get', '/incidents'), ('post', '/products/{id}/availability'), ('get', '/profiles/{id}'), ('get', '/agreements/{id}/review'), ('get', '/tutoring/{id}'), ('post', '/agreements/{id}/commands'), ('get', '/agreements/{id}'), ('get', '/admin'), ('post', '/products'), ('get', '/requests'), ('patch', '/me/profile'), ('post', '/tutoring/commands'), ('get', '/requests/{id}'), ('post', '/admin/commands'), ('get', '/notifications'), ('get', '/tutoring/availability'), ('patch', '/me/payment-settings'), ('post', '/incidents'), ('get', '/tutoring'), ('get', '/session'), ('patch', '/products/{id}'), ('get', '/profiles/{id}/reputation'), ('get', '/categories'), ('get', '/my/products/{id}'), ('post', '/agreements/{id}/review'), ('get', '/agreements'), ('get', '/incidents/{id}'), ('post', '/requests'), ('get', '/my/products'), ('get', '/me/profile'), ('get', '/admin/report.xlsx'), ('get', '/products'), ('get', '/me/payment-settings'), ('post', '/notifications/{id}/read'), ('post', '/incidents/{id}/evidence'), ('get', '/products/{id}')}
    schema_keys = {
        "$ref", "type", "format", "description", "properties", "required", "additionalProperties",
        "items", "enum", "nullable", "pattern", "minLength", "maxLength", "minItems", "maxItems",
        "uniqueItems", "minimum", "maximum", "default", "allOf", "anyOf", "oneOf", "example", "readOnly",
        "x-unimarket-ascii-trim", "x-unimarket-max-codepoints",
    }

    def __init__(self, document):
        self.document = document
        self.schemas = document.get("components", {}).get("schemas", {}) if isinstance(document, dict) else {}
        self.operations = []
        self.examples = 0
        self.checked_schemas = 0

    def schema(self, value):
        keys(value, self.schema_keys)
        if "$ref" in value:
            require(set(value) == {"$ref"}, "reference_siblings_unsupported")
            ref = value["$ref"]
            require(isinstance(ref, str) and ref.startswith("#/components/schemas/"), "external_reference_forbidden")
            name = ref.removeprefix("#/components/schemas/")
            require(re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", name) is not None and name in self.schemas, "unresolved_reference")
            return
        if "type" in value:
            require(value["type"] in ["object", "array", "string", "integer", "number", "boolean"], "invalid_schema")
        if "format" in value:
            require(value["format"] in ["uuid", "date-time"], "unsupported_format")
        for field in ["nullable", "readOnly", "uniqueItems", "x-unimarket-ascii-trim"]:
            if field in value:
                require(type(value[field]) is bool, "invalid_schema")
        if "x-unimarket-max-codepoints" in value:
            require(type(value["x-unimarket-max-codepoints"]) is int and value["x-unimarket-max-codepoints"] > 0, "invalid_schema")
        if "nullable" in value:
            require("type" in value, "nullable_requires_type")
        if "properties" in value:
            require(isinstance(value["properties"], dict), "invalid_schema")
            for child in value["properties"].values():
                self.schema(child)
        if "items" in value:
            self.schema(value["items"])
        if value.get("type") == "array":
            require("items" in value, "invalid_schema")
        if isinstance(value.get("additionalProperties"), dict):
            self.schema(value["additionalProperties"])
        for keyword in ["allOf", "anyOf", "oneOf"]:
            if keyword in value:
                require(isinstance(value[keyword], list) and value[keyword], "invalid_schema")
                for child in value[keyword]:
                    self.schema(child)
        if value.get("additionalProperties") is False and "required" in value:
            require(set(value["required"]) <= set(value.get("properties", {})), "invalid_schema")
        try:
            Draft4Validator.check_schema(self.convert(value))
            if "pattern" in value:
                re.compile(value["pattern"])
        except Exception:
            raise ProfileError("invalid_schema") from None
        self.checked_schemas += 1
        if "example" in value:
            self.instance(value, value["example"])
            self.examples += 1

    def convert(self, value):
        if not isinstance(value, dict):
            return value
        output = {}
        for key, child in value.items():
            if key in ["nullable", "example", "readOnly", "description"]:
                continue
            if key == "$ref":
                output[key] = child.replace("#/components/schemas/", "#/definitions/", 1)
            elif key == "properties":
                output[key] = {name: self.convert(schema) for name, schema in child.items()}
            elif key in ["allOf", "anyOf", "oneOf"]:
                output[key] = [self.convert(schema) for schema in child]
            elif key in ["items", "additionalProperties"] and isinstance(child, dict):
                output[key] = self.convert(child)
            else:
                output[key] = deepcopy(child)
        if value.get("nullable"):
            output["type"] = [value["type"], "null"]
        return output

    def instance(self, schema, instance):
        converted = self.convert(schema)
        converted["definitions"] = {name: self.convert(value) for name, value in self.schemas.items()}
        try:
            validator = LocalValidator(converted, format_checker=FormatChecker(), registry=Registry(retrieve=blocked_resource))
            require(not any(validator.iter_errors(instance)), "invalid_instance")
        except ProfileError:
            raise
        except Exception:
            raise ProfileError("invalid_instance") from None

    def content(self, value, binary=False):
        if binary:
            require(value == {"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {"schema": {"type": "string", "format": "binary"}}}, "invalid_binary_content")
            return
        keys(value, ["application/json"], ["application/json"])
        media = value["application/json"]
        keys(media, ["schema", "example"], ["schema"])
        self.schema(media["schema"])
        if "example" in media:
            self.instance(media["schema"], media["example"])
            self.examples += 1

    def validate(self):
        doc = self.document
        keys(doc, ["openapi", "info", "servers", "security", "paths", "components", "tags"], ["openapi", "info", "paths", "components", "security", "servers"])
        require(doc["openapi"] == "3.0.3", "unsupported_openapi_version")
        keys(doc["info"], ["title", "version", "description"], ["title", "version"])
        require(all(isinstance(doc["info"][key], str) and doc["info"][key] for key in ["title", "version"]))
        if "description" in doc["info"]:
            require(isinstance(doc["info"]["description"], str))
        require(doc["servers"] == [{"url": "/api/v1"}], "invalid_server")
        keys(doc["components"], ["schemas", "securitySchemes"], ["schemas", "securitySchemes"])
        require(doc["components"]["securitySchemes"] == {"bearerAuth": {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}}, "invalid_security")
        require(doc["security"] == [{"bearerAuth": []}], "invalid_security")
        require(isinstance(self.schemas, dict) and self.schemas)
        # Check references before any example validation, independent of schema order.
        # This never follows a URI; only the supported local schema registry is allowed.
        def references(node):
            if isinstance(node, dict):
                if "$ref" in node:
                    ref = node["$ref"]
                    require(isinstance(ref, str) and ref.startswith("#/components/schemas/"), "external_reference_forbidden")
                    require(ref.removeprefix("#/components/schemas/") in self.schemas, "unresolved_reference")
                for key, child in node.items():
                    if key != "example":
                        references(child)
            elif isinstance(node, list):
                for child in node:
                    references(child)
        references(doc)
        for name, schema in self.schemas.items():
            require(re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", name) is not None, "invalid_schema_name")
            self.schema(schema)
        require(isinstance(doc["paths"], dict) and doc["paths"])
        ids = set()
        for path, methods in doc["paths"].items():
            require(isinstance(path, str) and path.startswith("/"))
            keys(methods, ["get", "post", "patch"])
            require(methods)
            for method, op in methods.items():
                keys(op, ["operationId", "summary", "description", "tags", "parameters", "requestBody", "responses", "security"], ["operationId", "responses", "summary"])
                require(isinstance(op["operationId"], str) and op["operationId"] not in ids, "duplicate_operation_id")
                require(re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", op["operationId"]) is not None)
                require(isinstance(op["summary"], str) and op["summary"])
                if "description" in op:
                    require(isinstance(op["description"], str))
                if "tags" in op:
                    require(isinstance(op["tags"], list) and all(isinstance(tag, str) for tag in op["tags"]))
                ids.add(op["operationId"])
                expected_security = [] if method == "get" and path in ["/products", "/products/{id}", "/profiles/{id}", "/profiles/{id}/reputation", "/categories", "/tutoring/availability"] else [{"bearerAuth": []}]
                require(op.get("security", doc["security"]) == expected_security, "invalid_security")
                parameters = op.get("parameters", [])
                require(isinstance(parameters, list))
                names = set()
                for param in parameters:
                    keys(param, ["name", "in", "required", "schema", "description"], ["name", "in", "required", "schema"])
                    require(param["in"] in ["path", "query"] and type(param["required"]) is bool)
                    pair = (param["in"], param["name"])
                    require(pair not in names, "duplicate_parameter")
                    names.add(pair)
                    if param["in"] == "path":
                        require(param["required"] is True)
                    self.schema(param["schema"])
                require({name for location, name in names if location == "path"} == set(re.findall(r"\{([^}]+)\}", path)), "invalid_path_parameters")
                if "requestBody" in op:
                    require(method in ["post", "patch"])
                    keys(op["requestBody"], ["required", "content"], ["required", "content"])
                    require(op["requestBody"]["required"] is True)
                    self.content(op["requestBody"]["content"])
                require(isinstance(op["responses"], dict) and any(str(code).startswith("2") for code in op["responses"]))
                for status, response in op["responses"].items():
                    require(isinstance(status, str) and re.fullmatch(r"[1-5][0-9]{2}", status) is not None)
                    not_modified = status == "304" and method == "get" and path in ["/products", "/products/{id}"]
                    keys(response, ["description", "headers"] if not_modified else ["description", "headers", "content"], ["description", "headers"] if not_modified else ["description", "headers", "content"])
                    require(isinstance(response["description"], str) and response["description"])
                    keys(response["headers"], ["Cache-Control"], ["Cache-Control"])
                    keys(response["headers"]["Cache-Control"], ["schema", "description"], ["schema"])
                    expected_cache = "public, max-age=0, must-revalidate" if method == "get" and path in ["/products", "/products/{id}"] and status in ["200", "304"] else "no-store"
                    require(response["headers"]["Cache-Control"]["schema"] == {"type": "string", "enum": [expected_cache]}, "invalid_cache_policy")
                    if not not_modified:
                        self.content(response["content"], binary=path == "/admin/report.xlsx" and method == "get" and status == "200")
                self.operations.append((method, path))
        require(set(self.operations) == self.expected_operations, "contract_operations_mismatch")
        return {"operations": len(self.operations), "paths": len(doc["paths"]), "schemas": len(self.schemas), "examples": self.examples}


def validate_fixtures(profile, fixtures):
    count = 0
    for fixture in fixtures:
        require(isinstance(fixture, dict) and set(fixture) == {"schema", "value", "valid"}, "invalid_fixture")
        require(fixture["schema"] in profile.schemas and type(fixture["valid"]) is bool, "invalid_fixture")
        try:
            profile.instance({"$ref": "#/components/schemas/" + fixture["schema"]}, fixture["value"])
            passed = True
        except ProfileError as error:
            require(error.category == "invalid_instance", "invalid_fixture")
            passed = False
        require(passed == fixture["valid"], "fixture_expectation_mismatch")
        count += 1
    return count


if __name__ == "__main__":
    try:
        check_versions()
        profile = Profile(load_contract())
        counts = profile.validate()
        counts["fixtures"] = validate_fixtures(profile, json.load(sys.stdin))
        print("OPENAPI_PROFILE_PASS " + json.dumps({"tool": VERSION, **counts}, sort_keys=True))
    except ProfileError as error:
        print("OPENAPI_PROFILE_FAIL category=" + error.category)
        sys.exit(1)
    except Exception:
        print("OPENAPI_PROFILE_FAIL category=parser_or_tool_error")
        sys.exit(1)
