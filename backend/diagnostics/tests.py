from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from .models import MobileDiagnostic


User = get_user_model()


class MobileDiagnosticTests(APITestCase):

    def setUp(self):

        self.user = User.objects.create_user(
            username="diagnostic_test_user",
            email="diagnostics@example.com",
            password="TestPassword123!",
        )

        self.client.force_authenticate(
            user=self.user
        )

        self.url = reverse(
            "diagnostics:mobile-diagnostic-create"
        )

    def test_authenticated_user_can_submit_report(self):

        payload = {
            "error_type": "JAVASCRIPT_ERROR",
            "message": "Test JavaScript error",
            "stack_trace": "Error: test\nat App.js:10",
            "platform": "android",
            "app_version": "1.0.0",
            "build_variant": "preview",
            "device_model": "Android device",
            "os_version": "Android 12",
            "startup_stage": "EXPO_ROUTER_STARTING",
            "is_fatal": True,
            "extra_data": {
                "source": "mobile",
            },
        }

        response = self.client.post(
            self.url,
            payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            MobileDiagnostic.objects.count(),
            1,
        )

        report = MobileDiagnostic.objects.first()

        self.assertEqual(
            report.user,
            self.user,
        )

        self.assertEqual(
            report.build_variant,
            "preview",
        )

    def test_unauthenticated_user_cannot_submit_report(self):

        self.client.force_authenticate(
            user=None
        )

        response = self.client.post(
            self.url,
            {
                "error_type": "UNKNOWN",
                "message": "Test error",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self.assertEqual(
            MobileDiagnostic.objects.count(),
            0,
        )

    def test_empty_message_is_rejected(self):

        response = self.client.post(
            self.url,
            {
                "error_type": "UNKNOWN",
                "message": "",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )