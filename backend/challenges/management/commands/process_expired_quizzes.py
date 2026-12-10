from django.core.management.base import (
    BaseCommand,
    CommandError,
)
from django.utils import timezone

from challenges.models import Challenge
from challenges.services.quiz.engine import QuizEngine


class Command(BaseCommand):
    help = (
        "Process expired solo quiz challenges "
        "and automatically settle their results."
    )

    QUIZ_TYPES = (
        Challenge.TYPE_TRIVIA,
        Challenge.TYPE_NEWS,
        Challenge.TYPE_ENTERTAINMENT,
        Challenge.TYPE_TECH,
        Challenge.TYPE_FINANCE,
        Challenge.TYPE_GENERAL,
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
            help=(
                "Maximum number of expired quizzes to process. "
                "Default: 100."
            ),
        )

    def handle(self, *args, **options):
        limit = options["limit"]

        if limit < 1:
            raise CommandError(
                "--limit must be greater than zero."
            )

        now = timezone.now()

        self.stdout.write(
            self.style.NOTICE(
                "Processing expired quizzes..."
            )
        )

        expired_quizzes = (
            Challenge.objects
            .filter(
                challenge_type__in=self.QUIZ_TYPES,
                status=Challenge.STATUS_LIVE,
                ends_at__lte=now,
            )
            .order_by("ends_at")[:limit]
        )

        checked = 0
        processed = 0
        errors = 0

        for challenge in expired_quizzes:
            checked += 1

            try:
                QuizEngine.expire_quiz(
                    challenge_id=challenge.id,
                )

                processed += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Quiz {challenge.id} "
                        f"({challenge.title}) processed successfully."
                    )
                )

            except Exception as exc:
                errors += 1

                self.stderr.write(
                    self.style.ERROR(
                        f"Failed to process quiz "
                        f"{challenge.id}: {exc}"
                    )
                )

        self.stdout.write("")
        self.stdout.write(
            f"Quizzes checked: {checked}"
        )

        self.stdout.write(
            f"Quizzes processed: {processed}"
        )

        self.stdout.write(
            f"Errors: {errors}"
        )

        if errors:
            self.stdout.write(
                self.style.WARNING(
                    "Quiz timeout processing finished with errors."
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    "Quiz timeout processing completed."
                )
            )