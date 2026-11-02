from django.core.management.base import (
    BaseCommand,
)

from challenges.services.head_to_head.expiration import (
    HeadToHeadExpirationService,
)


class Command(BaseCommand):

    help = (
        "Expire unmatched H2H waiting rooms "
        "and refund their creators."
    )

    def handle(self, *args, **options):

        expired = (
            HeadToHeadExpirationService
            .expire_waiting_matches()
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Expired {expired} H2H waiting match(es)."
            )
        )