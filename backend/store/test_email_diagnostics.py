import io
from urllib.error import HTTPError

from django.test import SimpleTestCase

from .views import _email_error_code


class EmailDiagnosticsTests(SimpleTestCase):
    def test_logs_only_known_codes(self):
        error = HTTPError("https://example.com", 400, "", {},
                          io.BytesIO(b'{"error":"invalid_grant","message":"secret"}'))
        self.assertEqual(_email_error_code(error), "invalid_grant")

    def test_unrecognized_or_malformed_response_is_hidden(self):
        for body in (b'{"name":"secret"}', b"not json", b"[]"):
            error = HTTPError("https://example.com", 403, "", {}, io.BytesIO(body))
            self.assertEqual(_email_error_code(error), "unavailable")
