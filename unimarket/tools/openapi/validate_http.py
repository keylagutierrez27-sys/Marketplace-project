"""Validate captured local HTTP responses; never retrieves remote schemas."""
import json
import re
import sys
from urllib.parse import urlsplit, parse_qs
from validator import Profile, ProfileError, check_versions, load_contract, require

try:
    check_versions()
    doc = load_contract()
    profile = Profile(doc)
    profile.validate()
    observed = set()
    captures = json.load(sys.stdin)
    for capture in captures:
        parsed = urlsplit(capture['path'])
        matches = [(path, re.fullmatch(re.sub(r'\{[^}]+\}', r'([^/]+)', path), parsed.path)) for path in doc['paths']]
        matches = [(path, match) for path, match in matches if match]
        require(len(matches) == 1, 'unmapped_route')
        path, match = matches[0]
        method = capture['method'].lower()
        require(method in doc['paths'][path], 'unmapped_method')
        op = doc['paths'][path][method]
        observed.add((method, path))
        expected_security = [] if method == 'get' and path in ['/products', '/products/{id}'] else [{'bearerAuth': []}]
        require(op.get('security', doc['security']) == expected_security, 'security_mismatch')
        require(capture['cache_control'] == 'no-store', 'cache_mismatch')
        status = str(capture['status'])
        require(status in op['responses'], 'undocumented_status')
        schema = op['responses'][status]['content']['application/json']['schema']
        profile.instance(schema, capture['response'])
        if capture['status'] < 400:
            query = parse_qs(parsed.query)
            names = re.findall(r'\{([^}]+)\}', path)
            params = dict(zip(names, match.groups()))
            for param in op.get('parameters', []):
                value = params.get(param['name']) if param['in'] == 'path' else query.get(param['name'], [None])[0]
                if param['required'] or value is not None:
                    if param['schema'].get('type') == 'integer' and isinstance(value, str) and value.isdigit():
                        value = int(value)
                    profile.instance(param['schema'], value)
        if 'requestBody' in op and 'request' in capture:
            schema = op['requestBody']['content']['application/json']['schema']
            valid = True
            try:
                profile.instance(schema, capture['request'])
            except ProfileError as error:
                require(error.category == 'invalid_instance')
                valid = False
            if capture['status'] < 400:
                require(valid, 'accepted_invalid_request')
            if capture['status'] == 422:
                require(not valid, 'rejected_schema_valid_request')
    require(observed == set(profile.operations), 'uncovered_operation')
    print('OPENAPI_HTTP_PASS captures=' + str(len(captures)) + ' operations=' + str(len(observed)))
except ProfileError as error:
    print('OPENAPI_HTTP_FAIL category=' + error.category)
    sys.exit(1)
except Exception:
    print('OPENAPI_HTTP_FAIL category=local_tool_error')
    sys.exit(1)
