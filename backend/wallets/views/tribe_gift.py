from django.contrib.auth import get_user_model
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from wallets.tribe_coins.models import TribeCoinGift
from wallets.tribe_coins.gift_service import (
    TribeCoinGiftService,
    GiftError,
    GiftRecipientError,
    GiftInsufficientCoinsError,
)
from wallets.serializers import TribeCoinGiftCreateSerializer

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def tribe_coin_send_gift(request):
    serializer = TribeCoinGiftCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    recipient_value = serializer.validated_data["recipient"].strip()
    amount = serializer.validated_data["amount"]
    message = serializer.validated_data["message"]
    reference = serializer.validated_data["reference"].strip()

    User = get_user_model()

    recipient = None
  
    # First try a numeric value as the user's primary key.
    if recipient_value.isdigit():
        recipient = User.objects.filter(
            pk=recipient_value
        ).first()
  
    # If no user was found by ID, try the Tribe username.
    if recipient is None:
        recipient = User.objects.filter(
            username__iexact=recipient_value
        ).first()

    if recipient is None:
        return Response(
            {"error": "We couldn't find that recipient."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if recipient.pk == request.user.pk:
        return Response(
            {"error": "You cannot send a gift to yourself."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        gift = TribeCoinGiftService.send_gift(
            sender=request.user,
            recipient=recipient,
            amount=amount,
            reference=reference,
            message=message,
        )

    except GiftInsufficientCoinsError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    except GiftRecipientError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    except GiftError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    return Response(
        {
            "success": True,
            "message": "Gift sent successfully.",
            "gift": {
                "id": gift.pk,
                "recipient_id": gift.recipient_id,
                "amount": str(gift.amount),
                "message": gift.message,
                "reference": gift.reference,
                "created_at": gift.created_at,
            },
        },
        status=status.HTTP_201_CREATED,
    )