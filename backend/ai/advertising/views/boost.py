from datetime import datetime, time, timedelta
from decimal import Decimal
from uuid import uuid4

from django.db import transaction
from django.utils import timezone

from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from post.serializers import (
    PostSerializer,
    get_annotated_post_queryset,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from ai.advertising.authentication import get_boost_session_user
from rest_framework.exceptions import AuthenticationFailed
from rest_framework import status

from ai.advertising.models import BoostCampaign
from ai.advertising.serializers import BoostCampaignCreateSerializer
from post.models import Post

from wallets.tribe_coins.models import (
    PostBoost,
    TribeCoinTransaction,
    TribeCoinAccount,
)

from wallets.tribe_coins.services import (
    TribeCoinService,
    InsufficientCoinsError,
    InvalidCoinAmountError,
    TribeCoinError,
)


import logging

logger = logging.getLogger(__name__)


MINIMUM_BOOST_BUDGET = Decimal("100")


def _boost_payment_error(
    code,
    message,
    http_status,
    **extra,
):
    return Response(
        {
            "success": False,
            "code": code,
            "message": message,
            **extra,
        },
        status=http_status,
    )


def _boost_payment_response(
    boost,
    post_boost,
    *,
    delivery_message=None,
):
    ready_for_delivery = bool(
        post_boost
        and post_boost.status in (
            PostBoost.STATUS_PENDING,
            PostBoost.STATUS_ACTIVE,
        )
    )

    response_data = {
        "success": True,
        "paid": bool(boost.paid_at),
        "boost": {
            "id": boost.id,
            "post_id": boost.post_id,
            "objective": boost.objective,
            "status": boost.status,
            "budget": str(boost.budget_trbc),
            "currency": boost.currency,
            "payment_reference": (
                post_boost.reference if post_boost else None
            ),
        },
        "delivery": {
            "managed_by": "tribe",
            "ready": ready_for_delivery,
            "post_boost_id": (
                post_boost.id if post_boost else None
            ),
            "status": (
                post_boost.status if post_boost else None
            ),
        },
    }

    if delivery_message:
        response_data["message"] = delivery_message
    elif ready_for_delivery:
        response_data["message"] = (
            "Payment confirmed. Tribe Boost is ready for native delivery."
        )
    else:
        response_data["message"] = (
            "Payment recorded. Boost delivery is pending."
        )

    return Response(
        response_data,
        status=200 if ready_for_delivery else 202,
    )

def _ensure_paid_post_boost(boost, boost_user):
    """
    Ensure a successfully paid BoostCampaign has a matching PostBoost.
    
    This function never deducts TRBC.
    
    It repairs missing or inconsistent payment-linked fields while
    preserving existing delivery spending and Superior identifiers.
    
    Call inside transaction.atomic() while holding a lock on boost.
    """
    
    if boost.paid_at is None:
        raise ValueError(
            "Cannot create a PostBoost for an unpaid campaign."
        )
    
    payment_reference = boost.payment_transaction_id
    
    if not payment_reference:
        raise ValueError(
            "Paid boost is missing its payment transaction reference."
        )
    
    amount = Decimal(str(boost.budget_trbc))
    
    if amount <= 0:
        raise ValueError(
            "Paid boost has an invalid budget."
        )
    
    if boost.user_id != boost_user.id:
        raise ValueError(
            "Boost user does not match the payment owner."
        )
    
    post_boost = (
        PostBoost.objects
        .select_for_update()
        .filter(campaign=boost)
        .first()
    )
    
    if post_boost is None:
        # Recovery path: reconstruct the delivery record.
        # Never charge the wallet again here.
        post_boost = PostBoost.objects.create(
            user=boost_user,
            post=boost.post,
            campaign=boost,
            budget=amount,
            spent=Decimal("0"),
            currency=boost.currency,
            status=PostBoost.STATUS_PENDING,
            reference=payment_reference,
            metadata={
                "boost_campaign_id": boost.id,
                "objective": boost.objective,
                "payment_reference": payment_reference,
                "recovered": True,
            },
        )
    
        return post_boost
    
    if (
        post_boost.user_id != boost_user.id
        or post_boost.post_id != boost.post_id
        or post_boost.campaign_id != boost.id
    ):
        raise ValueError(
            "Existing PostBoost does not match its BoostCampaign."
        )
    
    # A reference must not silently be changed if it conflicts
    # with another delivery record.
    reference_owner = (
        PostBoost.objects
        .filter(reference=payment_reference)
        .exclude(pk=post_boost.pk)
        .exists()
    )
    
    if reference_owner:
        raise ValueError(
            "Payment reference belongs to another PostBoost."
        )
    
    update_fields = []
    
    if post_boost.budget != amount:
        post_boost.budget = amount
        update_fields.append("budget")
    
    if post_boost.currency != boost.currency:
        post_boost.currency = boost.currency
        update_fields.append("currency")
    
    if post_boost.reference != payment_reference:
        post_boost.reference = payment_reference
        update_fields.append("reference")
    
    metadata = dict(post_boost.metadata or {})
    
    metadata.update({
        "boost_campaign_id": boost.id,
        "objective": boost.objective,
        "payment_reference": payment_reference,
    })
    
    if metadata != (post_boost.metadata or {}):
        post_boost.metadata = metadata
        update_fields.append("metadata")
    
    if update_fields:
        update_fields.append("updated_at")
    
        post_boost.save(
            update_fields=update_fields
        )
    
    return post_boost

def _deliver_paid_boost(
    boost_id,
    user_id,
    request=None,
):
    """
    Prepare an already-paid Boost for native Tribe delivery.

    Tribe owns Boost delivery.
    This function never calls Superior Ads and never deducts TRBC.

    Payment is handled by confirm_boost_payment().
    Actual delivery eligibility and impression limits are enforced
    by Tribe's Boost delivery services.
    """

    with transaction.atomic():
        boost = (
            BoostCampaign.objects
            .select_for_update()
            .select_related("post", "user")
            .filter(
                id=boost_id,
                user_id=user_id,
            )
            .first()
        )

        if boost is None:
            return _boost_payment_error(
                "BOOST_NOT_FOUND",
                "Boost campaign not found.",
                status.HTTP_404_NOT_FOUND,
            )

        if boost.paid_at is None:
            return _boost_payment_error(
                "BOOST_NOT_PAID",
                "This Boost has not been paid for.",
                status.HTTP_400_BAD_REQUEST,
            )

        if not boost.payment_transaction_id:
            return _boost_payment_error(
                "PAYMENT_REFERENCE_MISSING",
                "The paid Boost has no payment reference.",
                status.HTTP_409_CONFLICT,
            )

        try:
            post_boost = _ensure_paid_post_boost(
                boost,
                boost.user,
            )
        except ValueError:
            logger.exception(
                "Unable to reconcile paid BoostCampaign id=%s",
                boost.id,
            )

            return _boost_payment_error(
                "POST_BOOST_RECONCILIATION_FAILED",
                (
                    "Payment is recorded, but the Tribe delivery "
                    "record could not be reconciled safely."
                ),
                status.HTTP_409_CONFLICT,
                boost_id=boost.id,
                payment_reference=boost.payment_transaction_id,
            )

        today = timezone.localdate()
        now = timezone.now()

        if boost.status in (
            BoostCampaign.STATUS_CANCELLED,
            BoostCampaign.STATUS_REJECTED,
            BoostCampaign.STATUS_COMPLETED,
        ):
            return _boost_payment_error(
                "BOOST_NOT_DELIVERABLE",
                "This Boost campaign cannot be delivered in its current state.",
                status.HTTP_409_CONFLICT,
                boost_id=boost.id,
                campaign_status=boost.status,
            )

        if boost.end_date < today:
            return _boost_payment_error(
                "BOOST_EXPIRED",
                "This Boost campaign has expired.",
                status.HTTP_409_CONFLICT,
                boost_id=boost.id,
            )

        if boost.start_date > today:
            post_boost.status = PostBoost.STATUS_PENDING
            post_boost.started_at = None

            if boost.status != BoostCampaign.STATUS_SCHEDULED:
                boost.status = BoostCampaign.STATUS_SCHEDULED
                boost.save(
                    update_fields=["status", "updated_at"]
                )
        else:
            post_boost.status = PostBoost.STATUS_ACTIVE

            if post_boost.started_at is None:
                post_boost.started_at = now

            if boost.status != BoostCampaign.STATUS_ACTIVE:
                boost.status = BoostCampaign.STATUS_ACTIVE
                boost.activated_at = boost.activated_at or now
                boost.save(
                    update_fields=[
                        "status",
                        "activated_at",
                        "updated_at",
                    ]
                )

        post_boost.ends_at = timezone.make_aware(
            datetime.combine(
                boost.end_date + timedelta(days=1),
                time.min,
            ),
            timezone.get_current_timezone(),
        )

        post_boost.save(
            update_fields=[
                "status",
                "started_at",
                "ends_at",
                "updated_at",
            ]
        )

        return _boost_payment_response(
            boost,
            post_boost,
        )


@api_view(["POST"])
@permission_classes([AllowAny])
def confirm_boost_payment(request, boost_id):
    """
    Pay for a Boost once using TRBC, then deliver it to Superior.

    Tribe is authoritative for payment and PostBoost records.

    Repeating this endpoint:
    - Never intentionally charges a paid campaign again.
    - Retries delivery if payment succeeded but delivery did not.
    - Returns the existing delivery status if already delivered.
    """

    # Authenticate the Boost session before accessing the campaign.
    try:
        boost_user = get_boost_session_user(request)
    except AuthenticationFailed as exc:
        return _boost_payment_error(
            "BOOST_SESSION_INVALID",
            str(exc.detail),
            status.HTTP_401_UNAUTHORIZED,
        )

    with transaction.atomic():
        boost = (
            BoostCampaign.objects
            .select_for_update()
            .select_related("post", "user")
            .filter(
                id=boost_id,
                user_id=boost_user.id,
            )
            .first()
        )

        if boost is None:
            return _boost_payment_error(
                "BOOST_NOT_FOUND",
                "Boost campaign not found.",
                status.HTTP_404_NOT_FOUND,
            )

        if boost.paid_at is not None:
            already_paid = True
        else:
            already_paid = False

        if already_paid:
            # Leave the transaction before performing network I/O.
            pass
        else:
            if boost.status not in (
                BoostCampaign.STATUS_DRAFT,
                BoostCampaign.STATUS_PENDING_PAYMENT,
            ):
                return _boost_payment_error(
                    "INVALID_STATUS",
                    "This Boost cannot be paid in its current state.",
                    status.HTTP_400_BAD_REQUEST,
                    boost_id=boost.id,
                    campaign_status=boost.status,
                )

            if boost.currency != "TRBC":
                return _boost_payment_error(
                    "INVALID_CURRENCY",
                    "Boost payments must use TRBC.",
                    status.HTTP_400_BAD_REQUEST,
                )

            amount = Decimal(str(boost.budget_trbc))

            if amount < MINIMUM_BOOST_BUDGET:
                return _boost_payment_error(
                    "BELOW_MINIMUM",
                    "Minimum Boost budget is 100 TRBC.",
                    status.HTTP_400_BAD_REQUEST,
                    required_trbc=str(
                        MINIMUM_BOOST_BUDGET
                    ),
                )

            post = boost.post

            if post.user_id != boost_user.id:
                return _boost_payment_error(
                    "POST_NOT_OWNED",
                    "You can only Boost your own post.",
                    status.HTTP_403_FORBIDDEN,
                )

            if getattr(post, "is_deleted", False):
                return _boost_payment_error(
                    "POST_DELETED",
                    "This post is no longer available.",
                    status.HTTP_400_BAD_REQUEST,
                )

            if not getattr(post, "is_approved", True):
                return _boost_payment_error(
                    "POST_NOT_APPROVED",
                    "This post is not approved for Boost.",
                    status.HTTP_400_BAD_REQUEST,
                )

            payment_reference = (
                boost.payment_transaction_id
                or f"BOOST_{boost.id}_{uuid4().hex}"
            )

            now = timezone.now()

            try:
                TribeCoinService.spend(
                    user=boost_user,
                    amount=amount,
                    source=TribeCoinTransaction.SOURCE_BOOST,
                    source_type="boost_campaign",
                    source_id=str(boost.id),
                    description=(
                        f"Boost #{boost.id} payment"
                    ),
                    reference=payment_reference,
                    metadata={
                        "boost_id": boost.id,
                        "post_id": boost.post_id,
                        "objective": boost.objective,
                        "payment_type": "post_boost",
                    },
                )

            except InsufficientCoinsError as exc:
                return _boost_payment_error(
                    "INSUFFICIENT_TRBC",
                    str(exc),
                    status.HTTP_400_BAD_REQUEST,
                    boost_id=boost.id,
                    required_trbc=str(amount),
                )

            except InvalidCoinAmountError as exc:
                return _boost_payment_error(
                    "INVALID_TRBC_AMOUNT",
                    str(exc),
                    status.HTTP_400_BAD_REQUEST,
                )

            except TribeCoinError:
                # The payment service may reject reused or invalid
                # transaction references.
                return _boost_payment_error(
                    "TRBC_TRANSACTION_ERROR",
                    (
                        "The Tribe Coin transaction could not be "
                        "completed safely. Please retry or contact support."
                    ),
                    status.HTTP_409_CONFLICT,
                )

            boost.spent_trbc = Decimal("0")
            boost.payment_transaction_id = payment_reference
            boost.paid_at = now

            today = timezone.localdate()

            if boost.start_date <= today:
                boost.status = BoostCampaign.STATUS_ACTIVE
                boost.activated_at = now
            else:
                boost.status = BoostCampaign.STATUS_SCHEDULED

            boost.save(
                update_fields=[
                    "spent_trbc",
                    "payment_transaction_id",
                    "paid_at",
                    "status",
                    "activated_at",
                    "updated_at",
                ]
            )

        try:
            post_boost = _ensure_paid_post_boost(
                boost,
                boost_user,
            )

        except ValueError:
            # Do not charge again or silently overwrite conflicting
            # payment/delivery records.
            return _boost_payment_error(
                "POST_BOOST_RECONCILIATION_FAILED",
                (
                    "Payment is recorded, but the boost delivery "
                    "record could not be reconciled safely. "
                    "Please contact support."
                ),
                status.HTTP_409_CONFLICT,
                boost_id=boost.id,
                payment_reference=boost.payment_transaction_id,
            )

    return _deliver_paid_boost(
        boost_id=boost_id,
        user_id=boost_user.id,
        request=request,
    )

@api_view(["POST"])
@permission_classes([AllowAny])
def create_boost(request):

    try:
        boost_user = get_boost_session_user(request)
    except AuthenticationFailed as exc:
        return Response(
            {
                "success": False,
                "message": str(exc.detail),
            },
            status=401,
        )

    serializer = BoostCampaignCreateSerializer(
        data=request.data
    )

    if not serializer.is_valid():
        logger.warning(
            "Boost creation serializer rejected payload. "
            "user_id=%s errors=%s payload_keys=%s",
            boost_user.id,
            serializer.errors,
            list(request.data.keys()),
        )

        return Response(
            {
                "success": False,
                "code": "BOOST_VALIDATION_FAILED",
                "message": "The Boost payload failed validation.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    validated = serializer.validated_data

    post_id = request.data.get(
        "tribe_post_id"
    )

    if not post_id:
        return Response(
            {
                "success": False,
                "message": (
                    "tribe_post_id is required."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        post_id = int(post_id)
    except (TypeError, ValueError):
        return Response(
            {
                "success": False,
                "message": (
                    "Invalid tribe_post_id."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    post = (
        Post.objects
        .filter(
            id=post_id,
            user=boost_user,
            is_deleted=False,
        )
        .first()
    )

    if not post:
        return Response(
            {
                "success": False,
                "message": (
                    "Post not found or you do not "
                    "own this post."
                ),
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    if not getattr(
        post,
        "is_approved",
        True,
    ):
        return Response(
            {
                "success": False,
                "message": (
                    "This post is not approved "
                    "for Boost."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    budget = validated[
        "budget_trbc"
    ]

    objective = validated[
        "objective"
    ]

    audience = validated.get(
        "audience",
        {},
    )

    if not isinstance(audience, dict):
        audience = {}

    audience = {
        "type": audience.get(
            "type",
            BoostCampaign.AUDIENCE_ALL,
        ),
        "countries": audience.get(
            "countries",
            [],
        ),
        "tribes": audience.get(
            "tribes",
            [],
        ),
        "age_min": audience.get(
            "age_min",
            18,
        ),
        "age_max": audience.get(
            "age_max",
            65,
        ),
        "gender": audience.get(
            "gender",
            "all",
        ),
    }

    schedule = validated[
        "schedule"
    ]

    boost = BoostCampaign.objects.create(
        user=boost_user,
        post=post,

        objective=objective,

        budget_trbc=budget,
        spent_trbc=0,

        currency="TRBC",

        audience_type=audience[
            "type"
        ],

        audience_countries=audience[
            "countries"
        ],

        audience_tribes=audience[
            "tribes"
        ],

        audience_age_min=audience[
            "age_min"
        ],

        audience_age_max=audience[
            "age_max"
        ],

        audience_gender=audience[
            "gender"
        ],

        start_date=schedule[
            "start_date"
        ],

        end_date=schedule[
            "end_date"
        ],

        status=(
            BoostCampaign
            .STATUS_PENDING_PAYMENT
        ),

        delivery_config={
            "objective": objective,
        },

        ai_instructions={
            "promote_post": True,
            "optimize_for": objective,
            "use_campaign_audience": True,
        },
    )
  
    annotated_post = get_annotated_post_queryset(
        boost_user
    ).filter(
        pk=post.pk
    ).first()

    post_data = PostSerializer(
        annotated_post,
        context={
            "request": request,
            "user": boost_user,
        },
    ).data

    # -------------------------------------------------
    # Return campaign
    # -------------------------------------------------

    return Response(
        {
            "success": True,
            "message": (
                "Boost campaign created. "
                "Payment is still required."
            ),

            "boost": {
                "id": boost.id,
                "post_id": boost.post_id,

                "objective": boost.objective,

                "status": boost.status,

                "post": post_data,

                "audience": {
                    "type": (
                        boost.audience_type
                    ),
                    "countries": (
                        boost.audience_countries
                    ),
                    "tribes": (
                        boost.audience_tribes
                    ),
                    "age_min": (
                        boost.audience_age_min
                    ),
                    "age_max": (
                        boost.audience_age_max
                    ),
                    "gender": (
                        boost.audience_gender
                    ),
                },

                "schedule": {
                    "start_date": (
                        boost.start_date.isoformat()
                    ),
                    "end_date": (
                        boost.end_date.isoformat()
                    ),
                },

                "budget": {
                    "currency": "TRBC",
                    "amount": str(
                        boost.budget_trbc
                    ),
                    "spent": str(
                        boost.spent_trbc
                    ),
                },

                "delivery": {
                    "objective": (
                        boost.objective
                    ),
                    "config": (
                        boost.delivery_config
                    ),
                    "metadata": (
                        boost.delivery_metadata
                    ),
                },

                "ai_instructions": (
                    boost.ai_instructions
                ),

                "payment": {
                    "required": True,
                    "paid": False,
                    "transaction_id": None,
                },
            },
        },
        status=status.HTTP_201_CREATED,
    )

@api_view(["PATCH"])
@permission_classes([AllowAny])
def update_boost(request, boost_id):
    """
    Update an existing unpaid BoostCampaign.

    This endpoint never creates a new campaign and never deducts TRBC.
    The authenticated user must own the existing campaign.
    """

    try:
        boost_user = get_boost_session_user(request)
    except AuthenticationFailed as exc:
        return Response(
            {
                "success": False,
                "code": "BOOST_SESSION_INVALID",
                "message": str(exc.detail),
            },
            status=status.HTTP_401_UNAUTHORIZED,
        )

    with transaction.atomic():
        boost = (
            BoostCampaign.objects
            .select_for_update()
            .select_related("post", "user")
            .filter(
                id=boost_id,
                user=boost_user,
            )
            .first()
        )

        if boost is None:
            return Response(
                {
                    "success": False,
                    "code": "BOOST_NOT_FOUND",
                    "message": "Boost campaign not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Editing is restricted to campaigns that have not been paid.
        if boost.paid_at is not None:
            return Response(
                {
                    "success": False,
                    "code": "BOOST_ALREADY_PAID",
                    "message": (
                        "This Boost has already been paid for "
                        "and cannot be edited through this endpoint."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        if boost.status not in (
            BoostCampaign.STATUS_DRAFT,
            BoostCampaign.STATUS_PENDING_PAYMENT,
        ):
            return Response(
                {
                    "success": False,
                    "code": "BOOST_NOT_EDITABLE",
                    "message": (
                        "This Boost cannot be edited in its current state."
                    ),
                    "campaign_status": boost.status,
                },
                status=status.HTTP_409_CONFLICT,
            )

        # The existing campaign's post is authoritative.
        # Do not let the request switch it to a different post.
        requested_post_id = request.data.get("tribe_post_id")

        if requested_post_id is not None:
            try:
                requested_post_id = int(requested_post_id)
            except (TypeError, ValueError):
                return Response(
                    {
                        "success": False,
                        "message": "Invalid tribe_post_id.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if requested_post_id != boost.post_id:
                return Response(
                    {
                        "success": False,
                        "code": "BOOST_POST_MISMATCH",
                        "message": (
                            "Editing a Boost cannot change its original post."
                        ),
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # Reuse the existing serializer for payload validation.
        serializer = BoostCampaignCreateSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "code": "BOOST_VALIDATION_FAILED",
                    "message": "The Boost payload failed validation.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        validated = serializer.validated_data

        budget = validated["budget_trbc"]
        objective = validated["objective"]
        audience = validated.get("audience", {})
        schedule = validated["schedule"]

        if not isinstance(audience, dict):
            audience = {}

        audience_type = audience.get(
            "type",
            BoostCampaign.AUDIENCE_ALL,
        )
        audience_countries = audience.get("countries", [])
        audience_tribes = audience.get("tribes", [])
        audience_age_min = audience.get("age_min", 18)
        audience_age_max = audience.get("age_max", 65)
        audience_gender = audience.get("gender", "all")

        # Update the existing database record.
        boost.objective = objective
        boost.budget_trbc = budget

        boost.audience_type = audience_type
        boost.audience_countries = audience_countries
        boost.audience_tribes = audience_tribes
        boost.audience_age_min = audience_age_min
        boost.audience_age_max = audience_age_max
        boost.audience_gender = audience_gender

        boost.start_date = schedule["start_date"]
        boost.end_date = schedule["end_date"]

        boost.delivery_config = {
            **(boost.delivery_config or {}),
            "objective": objective,
        }

        boost.ai_instructions = {
            **(boost.ai_instructions or {}),
            "promote_post": True,
            "optimize_for": objective,
            "use_campaign_audience": True,
        }

        # Preserve the existing campaign ID and reset its unpaid
        # campaign to the payment-required state.
        boost.status = BoostCampaign.STATUS_PENDING_PAYMENT

        boost.save(
            update_fields=[
                "objective",
                "budget_trbc",
                "audience_type",
                "audience_countries",
                "audience_tribes",
                "audience_age_min",
                "audience_age_max",
                "audience_gender",
                "start_date",
                "end_date",
                "delivery_config",
                "ai_instructions",
                "status",
                "updated_at",
            ]
        )

        # Return the original post with the updated campaign.
        annotated_post = get_annotated_post_queryset(
            boost_user
        ).filter(
            pk=boost.post_id
        ).first()

        post_data = (
            PostSerializer(
                annotated_post,
                context={
                    "request": request,
                    "user": boost_user,
                },
            ).data
            if annotated_post
            else None
        )

        return Response(
            {
                "success": True,
                "message": "Boost campaign updated successfully.",
                "boost": {
                    "id": boost.id,
                    "post_id": boost.post_id,
                    "objective": boost.objective,
                    "status": boost.status,
                    "post": post_data,
                    "audience": {
                        "type": boost.audience_type,
                        "countries": boost.audience_countries,
                        "tribes": boost.audience_tribes,
                        "age_min": boost.audience_age_min,
                        "age_max": boost.audience_age_max,
                        "gender": boost.audience_gender,
                    },
                    "schedule": {
                        "start_date": boost.start_date.isoformat(),
                        "end_date": boost.end_date.isoformat(),
                    },
                    "budget": {
                        "currency": boost.currency,
                        "amount": str(boost.budget_trbc),
                        "spent": str(boost.spent_trbc),
                    },
                    "payment": {
                        "required": True,
                        "paid": False,
                        "transaction_id": boost.payment_transaction_id,
                    },
                },
            },
            status=status.HTTP_200_OK,
        )

@api_view(["GET"])
@permission_classes([AllowAny])
def boost_detail(request, boost_id):
    """
    Return a Boost campaign for the Review page.

    Only the owner of the Boost can access it.
    The TRBC balance is read live from the user's wallet.
    """

    try:
        boost_user = get_boost_session_user(request)
    except AuthenticationFailed as exc:
        return Response(
            {
                "success": False,
                "message": str(exc.detail),
            },
            status=401,
        )

    boost = (
        BoostCampaign.objects
        .select_related(
            "post",
            "user",
        )
        .filter(
            id=boost_id,
            user=boost_user,
        )
        .first()
    )

    if not boost:
        return Response(
            {
                "success": False,
                "message": "Boost campaign not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    coin_account, _ = (
        TribeCoinAccount.objects.get_or_create(
            user=boost_user
        )
    )

    trbc_balance = coin_account.total_balance

    post = boost.post

    budget = boost.budget_trbc

    try:
        can_afford = (
            trbc_balance >= budget
        )
    except TypeError:
        can_afford = False

    payment_required = (
        boost.paid_at is None
    )

    annotated_post = get_annotated_post_queryset(
        boost_user
    ).filter(
        pk=post.pk
    ).first()

    post_data = PostSerializer(
        annotated_post,
        context={
            "request": request,
            "user": boost_user,
        },
    ).data

    return Response(
        {
            "success": True,

            "boost": {
                "id": boost.id,

                "post_id": boost.post_id,

                "objective": (
                    boost.objective
                ),

                "status": boost.status,

                "post": post_data,

                "audience": {
                    "type": (
                        boost.audience_type
                    ),
                    "countries": (
                        boost.audience_countries
                    ),
                    "tribes": (
                        boost.audience_tribes
                    ),
                    "age_min": (
                        boost.audience_age_min
                    ),
                    "age_max": (
                        boost.audience_age_max
                    ),
                    "gender": (
                        boost.audience_gender
                    ),
                },

                "schedule": {
                    "start_date": (
                        boost.start_date.isoformat()
                    ),
                    "end_date": (
                        boost.end_date.isoformat()
                    ),
                },

                "budget": {
                    "currency": "TRBC",
                    "amount": str(
                        boost.budget_trbc
                    ),
                    "spent": str(
                        boost.spent_trbc
                    ),
                },

                "delivery": {
                    "objective": (
                        boost.objective
                    ),
                    "config": (
                        boost.delivery_config
                    ),
                    "metadata": (
                        boost.delivery_metadata
                    ),
                },

                "ai_instructions": (
                    boost.ai_instructions
                ),

                "payment": {
                    "required": payment_required,
                    "paid": (
                        boost.paid_at is not None
                    ),
                    "transaction_id": (
                        boost.payment_transaction_id
                    ),
                    "paid_at": (
                        boost.paid_at.isoformat()
                        if boost.paid_at
                        else None
                    ),
                },
            },

            "wallet": {
                "currency": "TRBC",
                "balance": str(
                    trbc_balance
                ),
                "required": str(
                    budget
                ),
                "can_afford": can_afford,
                "shortfall": str(
                    max(
                        Decimal("0"),
                        budget - trbc_balance,
                    )
                ),
            },
        },
        status=status.HTTP_200_OK,
    )