import logging

from django.core.management.base import (
    BaseCommand,
    CommandError,
)

from chats.services.call_timeout_service import (
    expire_due_calls,
)


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Expire overdue Tribe audio and video calls."

    def add_arguments(self, parser):
        parser.add_argument(
            "--batch-size",
            type=int,
            default=100,
        )

    def handle(self, *args, **options):
        batch_size = options["batch_size"]

        if batch_size < 1:
            raise CommandError(
                "Batch size must be greater than zero."
            )

        try:
            expired_count = expire_due_calls(
                batch_size=batch_size,
            )

            self.stdout.write(
                self.style.SUCCESS(
                    f"Successfully processed overdue calls. "
                    f"Expired: {expired_count}"
                )
            )

        except Exception as exc:
            logger.exception(
                "Failed to expire overdue calls."
            )

            raise CommandError(
                f"Call expiration failed: {exc}"
            ) from exc