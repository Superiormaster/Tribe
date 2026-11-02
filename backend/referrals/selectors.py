# referrals/selectors.py

from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.db.models.functions import Coalesce
from django.db.models import DecimalField, Value
from django.core.exceptions import ValidationError

from referrals.models import Referral, ReferralCode, ReferralReward


User = get_user_model()


class ReferralSelector:
    """
    Read-only database queries for the referral system.

    Selectors must not:
    - Create referral codes.
    - Attribute referrals.
    - Change referral statuses.
    - Credit or reverse TRBC.
    """

    @staticmethod
    def get_referral_code(user):
        """
        Retrieve the user's referral code.

        Returns:
            ReferralCode instance or None if the user has no code.
        """
        return (
            ReferralCode.objects
            .filter(user=user)
            .first()
        )

    @staticmethod
    def get_referral_by_id(referral_id):
        """
        Retrieve a referral with its related users and referral code.
        """
        return (
            Referral.objects
            .select_related(
                "referral_code",
                "referrer",
                "referred_user",
            )
            .filter(pk=referral_id)
            .first()
        )

    @staticmethod
    def get_user_referrals(user, *, status=None):
        """
        Retrieve referrals made by a particular user.

        Args:
            user: The referrer.
            status: Optional referral status filter.

        Returns:
            QuerySet ordered from newest to oldest.
        """
        queryset = (
            Referral.objects
            .filter(referrer=user)
            .select_related(
                "referral_code",
                "referred_user",
            )
            .order_by("-created_at", "-pk")
        )

        if status is not None:
            queryset = queryset.filter(status=status)

        return queryset

    @staticmethod
    def get_referral_for_referred_user(user):
        """
        Retrieve the referral associated with a registered user.
        """
        return (
            Referral.objects
            .filter(referred_user=user)
            .select_related(
                "referral_code",
                "referrer",
            )
            .first()
        )

    @staticmethod
    def get_referral_reward(referral):
        """
        Retrieve the reward record for a referral, if one exists.
        """
        return (
            ReferralReward.objects
            .filter(referral=referral)
            .first()
        )

    @staticmethod
    def get_user_referral_rewards(user, *, status=None):
        """
        Retrieve referral rewards earned by a user.
        """
        queryset = (
            ReferralReward.objects
            .filter(user=user)
            .select_related(
                "referral",
                "referral__referred_user",
            )
            .order_by("-created_at", "-pk")
        )

        if status is not None:
            queryset = queryset.filter(status=status)

        return queryset

    @staticmethod
    def get_referral_summary(user):
        """
        Return referral statistics for a user's dashboard.

        Counts are calculated from referral records rather than relying
        exclusively on denormalized counters on ReferralCode.
        """
        referrals = Referral.objects.filter(referrer=user)

        total_referrals = referrals.count()

        pending_referrals = referrals.filter(
            status=Referral.STATUS_PENDING
        ).count()

        qualified_referrals = referrals.filter(
            status__in=[
                Referral.STATUS_QUALIFIED,
                Referral.STATUS_REWARDED,
            ]
        ).count()

        rewarded_referrals = referrals.filter(
            status=Referral.STATUS_REWARDED
        ).count()

        rejected_referrals = referrals.filter(
            status=Referral.STATUS_REJECTED
        ).count()

        reward_totals = ReferralReward.objects.filter(
            user=user,
            status=ReferralReward.STATUS_CREDITED,
        ).aggregate(
            total=Coalesce(
                Sum("amount"),
                Value(0),
                output_field=DecimalField(
                    max_digits=24,
                    decimal_places=8,
                ),
            )
        )

        return {
            "total_referrals": total_referrals,
            "pending_referrals": pending_referrals,
            "qualified_referrals": qualified_referrals,
            "rewarded_referrals": rewarded_referrals,
            "rejected_referrals": rejected_referrals,
            "total_rewards_earned": reward_totals["total"],
            "reward_currency": "TRBC",
        }

    @staticmethod
    def get_referral_code_details(user):
        """
        Return the user's referral-code information.

        This selector does not create a code. Code creation belongs
        to ReferralService.
        """
        code = (
            ReferralCode.objects
            .filter(user=user)
            .first()
        )

        if code is None:
            return None

        return {
            "code": code.code,
            "is_active": code.is_active,
            "total_referrals": code.total_referrals,
            "qualified_referrals": code.qualified_referrals,
            "created_at": code.created_at,
        }

    @staticmethod
    def get_qualified_referrals(user):
        """
        Retrieve referrals that qualified or have already been rewarded.
        """
        return (
            Referral.objects
            .filter(
                referrer=user,
                status__in=[
                    Referral.STATUS_QUALIFIED,
                    Referral.STATUS_REWARDED,
                ],
            )
            .select_related("referred_user", "referral_code")
            .order_by("-qualified_at", "-pk")
        )

    @staticmethod
    def get_pending_referral_rewards(user):
        """
        Retrieve rewards awaiting crediting.
        """
        return (
            ReferralReward.objects
            .filter(
                user=user,
                status=ReferralReward.STATUS_PENDING,
            )
            .select_related("referral", "referral__referred_user")
            .order_by("created_at", "pk")
        )