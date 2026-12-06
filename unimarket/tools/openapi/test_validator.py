from copy import deepcopy
import unittest
import yaml
from validator import Profile, ProfileError, load_contract, check_versions, validate_fixtures, UniqueLoader


class ValidatorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        check_versions()
        cls.document = load_contract()

    def profile(self):
        return Profile(deepcopy(self.document))

    def test_current_document_and_versions(self):
        counts = self.profile().validate()
        self.assertEqual((counts["paths"], counts["operations"], counts["schemas"]), (31, 38, 38))
        self.assertGreater(counts["examples"], 0)

    def test_external_reference_rejected_without_retrieval(self):
        profile = self.profile()
        profile.schemas["Price"] = {"$ref": "https://synthetic.invalid/never-fetch"}
        with self.assertRaises(ProfileError) as caught:
            profile.validate()
        self.assertEqual(caught.exception.category, "external_reference_forbidden")

    def test_external_reference_category_does_not_depend_on_schema_order(self):
        profile = self.profile()
        profile.schemas["Price"] = {"$ref": "https://synthetic.invalid/never-fetch"}
        profile.schemas = dict(reversed(list(profile.schemas.items())))
        profile.document["components"]["schemas"] = profile.schemas
        with self.assertRaises(ProfileError) as caught:
            profile.validate()
        self.assertEqual(caught.exception.category, "external_reference_forbidden")

    def test_missing_internal_reference(self):
        profile = self.profile()
        profile.schemas["Price"] = {"$ref": "#/components/schemas/Missing"}
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_missing_operation_is_not_a_complete_contract(self):
        profile = self.profile()
        del profile.document["paths"]["/session"]
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_duplicate_yaml_key_rejected(self):
        with self.assertRaises(ProfileError):
            yaml.load("openapi: 3.0.3\nopenapi: 3.0.2\n", Loader=UniqueLoader)

    def test_duplicate_operation_ids(self):
        profile = self.profile()
        profile.document["paths"]["/products"]["get"]["operationId"] = "getSession"
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_public_security_override_rejected(self):
        profile = self.profile()
        profile.document["paths"]["/session"]["get"]["security"] = []
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_cache_policy_rejected(self):
        profile = self.profile()
        profile.document["paths"]["/session"]["get"]["responses"]["200"]["headers"]["Cache-Control"]["schema"]["enum"] = ["public"]
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_path_parameter_required(self):
        profile = self.profile()
        profile.document["paths"]["/products/{id}"]["get"]["parameters"] = []
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_unsupported_features_fail_closed(self):
        profile = self.profile()
        profile.schemas["Price"]["unknownKeyword"] = True
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_invalid_schema_type(self):
        profile = self.profile()
        profile.schemas["Price"]["type"] = "null"
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_invalid_example(self):
        profile = self.profile()
        profile.schemas["ProductInput"]["example"]["price_amount"] = "-1.00"
        with self.assertRaises(ProfileError):
            profile.validate()

    def test_exact_cents_and_trailing_zeros(self):
        profile = self.profile()
        for value in ["0", "1.23", "1.230", "9999999999.99"]:
            profile.instance({"$ref": "#/components/schemas/Price"}, value)
        for value in ["1.231", "-0.001", "10000000000.00", "NaN", 1.23]:
            with self.assertRaises(ProfileError):
                profile.instance({"$ref": "#/components/schemas/Price"}, value)

    def test_trim_unicode_and_empty(self):
        profile = self.profile()
        schema = profile.schemas["ProductInput"]["properties"]["title"]
        for value in ["  Texto  ", "📘" * 160, "\tTexto\t", "\u00a0Texto\u00a0"]:
            profile.instance(schema, value)
        for value in ["", "   ", "📘" * 161]:
            with self.assertRaises(ProfileError):
                profile.instance(schema, value)

    def test_nullable_decision_and_state(self):
        profile = self.profile()
        value = deepcopy(profile.schemas["PurchaseRequest"]["example"])
        profile.instance({"$ref": "#/components/schemas/PurchaseRequest"}, value)
        value["status"] = "accepted"
        with self.assertRaises(ProfileError):
            profile.instance({"$ref": "#/components/schemas/PurchaseRequest"}, value)
        value["decided_at"] = "2026-11-26T12:02:00.000Z"
        profile.instance({"$ref": "#/components/schemas/PurchaseRequest"}, value)

    def test_payload_extra_and_uuid(self):
        profile = self.profile()
        value = deepcopy(profile.schemas["RequestInput"]["example"])
        value["buyer_id"] = "synthetic-forged"
        with self.assertRaises(ProfileError):
            profile.instance({"$ref": "#/components/schemas/RequestInput"}, value)
        del value["buyer_id"]
        value["product_id"] = "invalid"
        with self.assertRaises(ProfileError):
            profile.instance({"$ref": "#/components/schemas/RequestInput"}, value)

    def test_fixture_mismatch_does_not_pass(self):
        with self.assertRaises(ProfileError):
            validate_fixtures(self.profile(), [{"schema": "Price", "value": "-1.00", "valid": True}])

    def test_failure_never_includes_payload_value(self):
        try:
            self.profile().instance({"$ref": "#/components/schemas/Price"}, "synthetic-private-value")
        except ProfileError as error:
            self.assertNotIn("synthetic-private-value", str(error))
        else:
            self.fail("expected rejection")
