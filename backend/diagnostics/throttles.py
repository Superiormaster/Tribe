from rest_framework.throttling import SimpleRateThrottle


class DiagnosticSubmissionThrottle(SimpleRateThrottle):

    scope = "diagnostics"

    def get_rate(self):
        return "30/hour"

    def get_cache_key(self, request, view):

        if not request.user or not request.user.is_authenticated:
            return None

        return self.cache_format % {
            "scope": self.scope,
            "ident": request.user.pk,
        }