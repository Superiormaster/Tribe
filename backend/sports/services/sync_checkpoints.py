from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone

from sports.models import SportsSyncCheckpoint


class SportsSyncCheckpointService:
    """
    Centralized database-backed progress tracking for sports sync jobs.

    Supports:
    - Competition-specific synchronization
    - Competition-season synchronization
    - Global synchronization
    - Paginated synchronization
    - Retry of failed jobs
    - Skipping completed jobs
    - Recovery of stale running jobs
    """

    DEFAULT_PROVIDER = "api_football"

    # --------------------------------------------------
    # CHECKPOINT CREATION
    # --------------------------------------------------

    @staticmethod
    def get_or_create_checkpoint(
        job,
        scope_key,
        provider=DEFAULT_PROVIDER,
        competition=None,
        season=None,
    ):
        """
        Retrieve an existing checkpoint or create one.

        The unique constraint protects against duplicate checkpoints.
        """

        try:
            checkpoint, created = (
                SportsSyncCheckpoint.objects.get_or_create(
                    provider=provider,
                    job=job,
                    scope_key=scope_key,
                    defaults={
                        "competition": competition,
                        "season": season,
                    },
                )
            )

        except IntegrityError:
            # Another worker may have created the same checkpoint.
            checkpoint = SportsSyncCheckpoint.objects.get(
                provider=provider,
                job=job,
                scope_key=scope_key,
            )
            created = False

        return checkpoint, created

    # --------------------------------------------------
    # CLAIM CHECKPOINT
    # --------------------------------------------------

    @classmethod
    def claim(
        cls,
        job,
        scope_key,
        provider=DEFAULT_PROVIDER,
        competition=None,
        season=None,
        force=False,
        stale_after_minutes=None,
    ):
        """
        Attempt to claim a synchronization job.

        Returns:
            (checkpoint, True)  -> Job successfully claimed.
            (checkpoint, False) -> Job should be skipped.

        Completed jobs are skipped unless force=True.

        Running jobs are skipped unless they are stale and
        stale_after_minutes has been provided.
        """

        checkpoint, _ = cls.get_or_create_checkpoint(
            job=job,
            scope_key=scope_key,
            provider=provider,
            competition=competition,
            season=season,
        )

        with transaction.atomic():

            checkpoint = (
                SportsSyncCheckpoint.objects
                .select_for_update()
                .get(pk=checkpoint.pk)
            )

            now = timezone.now()

            # ------------------------------------------
            # SKIP COMPLETED JOBS
            # ------------------------------------------

            if (
                checkpoint.status
                == SportsSyncCheckpoint.Status.COMPLETED
                and not force
            ):
                return checkpoint, False

            # ------------------------------------------
            # HANDLE RUNNING JOBS
            # ------------------------------------------

            if (
                checkpoint.status
                == SportsSyncCheckpoint.Status.RUNNING
            ):

                is_stale = False

                if (
                    stale_after_minutes is not None
                    and checkpoint.last_attempt_at
                ):
                    stale_limit = now - timedelta(
                        minutes=stale_after_minutes
                    )

                    is_stale = (
                        checkpoint.last_attempt_at < stale_limit
                    )

                if not is_stale:
                    return checkpoint, False

            # ------------------------------------------
            # CLAIM JOB
            # ------------------------------------------

            checkpoint.status = (
                SportsSyncCheckpoint.Status.RUNNING
            )

            checkpoint.attempts += 1
            checkpoint.started_at = now
            checkpoint.last_attempt_at = now
            checkpoint.completed_at = None
            checkpoint.last_error = ""

            if force:
                checkpoint.page = 1
                checkpoint.total_pages = 0
                checkpoint.records_synced = 0
                checkpoint.metadata = {}

            checkpoint.save(
                update_fields=[
                    "status",
                    "attempts",
                    "started_at",
                    "last_attempt_at",
                    "completed_at",
                    "last_error",
                    "page",
                    "total_pages",
                    "records_synced",
                    "metadata",
                    "updated_at",
                ]
            )

            return checkpoint, True

    # --------------------------------------------------
    # UPDATE PROGRESS
    # --------------------------------------------------

    @staticmethod
    def update_progress(
        checkpoint_id,
        page=None,
        total_pages=None,
        records_synced=None,
        metadata=None,
    ):
        """
        Update synchronization progress.

        records_synced represents the cumulative number of
        records successfully synchronized by this job.

        metadata is merged with existing metadata rather
        than replacing it.
        """

        with transaction.atomic():

            checkpoint = (
                SportsSyncCheckpoint.objects
                .select_for_update()
                .get(pk=checkpoint_id)
            )

            if page is not None:
                checkpoint.page = page

            if total_pages is not None:
                checkpoint.total_pages = total_pages

            if records_synced is not None:
                checkpoint.records_synced = records_synced

            if metadata is not None:
                current_metadata = checkpoint.metadata or {}

                current_metadata.update(metadata)

                checkpoint.metadata = current_metadata

            checkpoint.last_attempt_at = timezone.now()

            checkpoint.save(
                update_fields=[
                    "page",
                    "total_pages",
                    "records_synced",
                    "metadata",
                    "last_attempt_at",
                    "updated_at",
                ]
            )

            return checkpoint

    # --------------------------------------------------
    # COMPLETE JOB
    # --------------------------------------------------

    @staticmethod
    def complete(
        checkpoint_id,
        records_synced=None,
        metadata=None,
    ):
        """
        Mark a synchronization job as completed.
        """

        with transaction.atomic():

            checkpoint = (
                SportsSyncCheckpoint.objects
                .select_for_update()
                .get(pk=checkpoint_id)
            )

            if records_synced is not None:
                checkpoint.records_synced = records_synced

            if metadata is not None:
                current_metadata = checkpoint.metadata or {}
                current_metadata.update(metadata)
                checkpoint.metadata = current_metadata

            now = timezone.now()

            checkpoint.status = (
                SportsSyncCheckpoint.Status.COMPLETED
            )

            checkpoint.completed_at = now
            checkpoint.last_attempt_at = now
            checkpoint.last_error = ""

            checkpoint.save(
                update_fields=[
                    "status",
                    "records_synced",
                    "metadata",
                    "completed_at",
                    "last_attempt_at",
                    "last_error",
                    "updated_at",
                ]
            )

            return checkpoint

    # --------------------------------------------------
    # FAIL JOB
    # --------------------------------------------------

    @staticmethod
    def fail(checkpoint_id, error):
        """
        Mark a synchronization job as failed.

        Progress is preserved so the job can resume later.
        """

        with transaction.atomic():

            checkpoint = (
                SportsSyncCheckpoint.objects
                .select_for_update()
                .get(pk=checkpoint_id)
            )

            checkpoint.status = (
                SportsSyncCheckpoint.Status.FAILED
            )

            checkpoint.last_error = str(error)
            checkpoint.last_attempt_at = timezone.now()
            checkpoint.completed_at = None

            checkpoint.save(
                update_fields=[
                    "status",
                    "last_error",
                    "last_attempt_at",
                    "completed_at",
                    "updated_at",
                ]
            )

            return checkpoint

    # --------------------------------------------------
    # GET CHECKPOINT
    # --------------------------------------------------

    @staticmethod
    def get_checkpoint(
        job,
        scope_key,
        provider=DEFAULT_PROVIDER,
    ):
        """
        Retrieve a checkpoint without creating one.
        """

        return SportsSyncCheckpoint.objects.filter(
            provider=provider,
            job=job,
            scope_key=scope_key,
        ).first()

    # --------------------------------------------------
    # GET PENDING OR FAILED JOBS
    # --------------------------------------------------

    @staticmethod
    def get_retryable_jobs(
        job,
        provider=DEFAULT_PROVIDER,
    ):
        """
        Retrieve jobs that have not completed.

        Running jobs are deliberately excluded.
        """

        return SportsSyncCheckpoint.objects.filter(
            provider=provider,
            job=job,
            status__in=[
                SportsSyncCheckpoint.Status.PENDING,
                SportsSyncCheckpoint.Status.FAILED,
            ],
        ).order_by("created_at")