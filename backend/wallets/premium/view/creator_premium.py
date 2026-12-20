from rest_framework import (
    generics,
    permissions,
    status,
)
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from django.shortcuts import get_object_or_404
from django.db.models import Sum
from rest_framework.views import APIView
from collections import defaultdict
from decimal import Decimal

from wallets.premium.services.creator_currency import (
    convert_to_user_currency,
)

from wallets.utils.currency import quantize_money

from wallets.premium.models import CreatorPremium, CreatorPremiumItem, CreatorPremiumPurchase

from wallets.premium.serializers.creator_premium import (
    CreatorPremiumSerializer,
    CreatorPremiumPurchaseSerializer,
    StartCreatorPremiumPurchaseSerializer,
    CreatorPremiumItemSerializer,
)
from wallets.selectors.settings import (
  get_or_create_monetization_settings,
)

from wallets.premium.services.creator_premium import (
    can_access_premium,
    create_creator_premium,
    get_published_product,
    list_published_creator_premiums,
    publish_creator_premium,
    update_creator_premium,
    require_tribe_premium_creator,
)

from wallets.premium.selectors.creator_premium import (
    get_creator_premiums,
)

class CreatorPremiumPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 30

class CreatorPremiumListView(generics.ListAPIView):
    """
    GET /wallets/creator-premium/
    GET /wallets/creator-premium/?creator=username

    Publicly lists published products.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = CreatorPremiumSerializer
    pagination_class = CreatorPremiumPagination

    def get_queryset(self):
        queryset = list_published_creator_premiums()

        username = self.request.query_params.get("creator")

        if username:
            queryset = queryset.filter(
                creator__username=username
            )

        return queryset.order_by("-published_at", "-id")


class MyCreatorPremiumListCreateView(
    generics.ListCreateAPIView
):
    """
    GET  /wallets/creator-premium/mine/
    POST /wallets/creator-premium/mine/
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CreatorPremiumSerializer

    def get_queryset(self):
        return get_creator_premiums(self.request.user)

    def perform_create(self, serializer):
        require_tribe_premium_creator(
            self.request.user
        )

        premium = create_creator_premium(
            creator=self.request.user,
            validated_data=serializer.validated_data,
        )

        self.created_premium = premium

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        self.perform_create(serializer)

        output = self.get_serializer(self.created_premium)

        return Response(
            output.data,
            status=status.HTTP_201_CREATED,
        )


class CreatorPremiumContentListCreateView(
    generics.ListCreateAPIView
):
    serializer_class = CreatorPremiumItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_premium(self):
        return get_object_or_404(
            CreatorPremium,
            id=self.kwargs["premium_id"],
            creator=self.request.user,
        )

    def get_queryset(self):
        premium = self.get_premium()

        return (
            CreatorPremiumItem.objects
            .filter(premium=premium)
            .select_related("post")
            .order_by("position", "id")
        )

    def perform_create(self, serializer):
        require_tribe_premium_creator(
            self.request.user
        )

        premium = self.get_premium()

        post = serializer.validated_data["post"]

        # Make sure the creator owns the post.
        if post.user_id != self.request.user.id:
            raise PermissionDenied(
                "You can only add your own posts to your premium content."
            )

        # A post can belong to only one premium product.
        if getattr(post, "is_premium", False):
            from rest_framework.exceptions import ValidationError

            raise ValidationError({
                "post": (
                    "This post is already part of a premium product."
                )
            })

        # Extra protection against duplicate content
        # inside the same premium product.
        if CreatorPremiumItem.objects.filter(
            premium=premium,
            post=post,
        ).exists():
            from rest_framework.exceptions import ValidationError

            raise ValidationError({
                "post": (
                    "This post is already part of this premium product."
                )
            })

        last_item = (
            CreatorPremiumItem.objects
            .filter(premium=premium)
            .order_by("-position")
            .first()
        )

        next_position = (
            last_item.position + 1
            if last_item
            else 0
        )

        # Create the premium content relationship.
        serializer.save(
            premium=premium,
            position=next_position,
        )

        # Mark the post as premium.
        post.is_premium = True
        post.save(update_fields=["is_premium"])


class CreatorPremiumContentDeleteView(
    generics.DestroyAPIView
):
    serializer_class = CreatorPremiumItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    lookup_url_kwarg = "item_id"

    def get_queryset(self):
        return CreatorPremiumItem.objects.filter(
            id=self.kwargs["item_id"],
            premium__id=self.kwargs["premium_id"],
            premium__creator=self.request.user,
        )

    def perform_destroy(self, instance):
        post = instance.post

        instance.delete()

        if post:
            post.is_premium = False
            post.save(update_fields=["is_premium"])

class CreatorPremiumPurchasesView(APIView):
    """
    GET /wallets/creator-premium/purchases/

    Returns:
    - Creator purchase history.
    - Total successful sales.
    - Total fiat revenue.
    - Total TRBC earnings.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        settings = get_or_create_monetization_settings(
            request.user
        )

        currency = (
            settings.currency or "NGN"
        ).upper()

        # All purchases belonging to this creator.
        purchases = (
            CreatorPremiumPurchase.objects
            .filter(
                premium__creator=request.user
            )
            .select_related(
                "buyer",
                "premium",
            )
            .order_by(
                "-purchased_at",
                "-id",
            )
        )

        # Only successfully completed purchases
        # contribute to sales and earnings.
        paid_purchases = purchases.filter(
            status=CreatorPremiumPurchase.STATUS_PAID
        )
    
        total_sales = paid_purchases.count()
        
        # Group revenue by original payment currency.
        revenue_by_currency = defaultdict(Decimal)
        
        total_trbc_revenue = Decimal("0")
        
        for purchase in paid_purchases.iterator():
        
            source_currency = (
                purchase.currency or "NGN"
            ).upper()
        
            revenue_by_currency[source_currency] += (
                Decimal(str(purchase.amount))
            )
        
            total_trbc_revenue += Decimal(
                str(purchase.trbc_amount or 0)
            )
        
        
        # Convert each currency group independently.
        total_revenue = Decimal("0")
        
        for source_currency, amount in revenue_by_currency.items():
        
            converted = convert_to_user_currency(
                amount=amount,
                source_currency=source_currency,
                user=request.user,
            )
        
            # Never add amounts from different currencies.
            if converted["currency"] != currency:
                continue
        
            total_revenue += Decimal(
                converted["amount"]
            )
    
        total_revenue = quantize_money(total_revenue)

        serializer = CreatorPremiumPurchaseSerializer(
            purchases,
            many=True,
            context={
                "request": request,
            },
        )

        return Response({
            "currency": currency,

            "stats": {
                "total_sales": total_sales,
                "total_revenue": str(total_revenue),
                "total_trbc_revenue": str(
                    total_trbc_revenue
                ),
            },

            "purchases": serializer.data,
        })

class CreatorPremiumContentAccessView(generics.ListAPIView):
    """
    GET /wallets/creator-premium/<premium_id>/view-content/

    Allows the creator and users with valid purchase access
    to view premium content.
    """
    serializer_class = CreatorPremiumItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        premium = get_object_or_404(
            CreatorPremium,
            id=self.kwargs["premium_id"],
            status=CreatorPremium.STATUS_PUBLISHED,
        )

        user = self.request.user

        # The creator can always view their own product content.
        if premium.creator_id == user.id:
            has_access = True
        else:
            # Check the existing purchase/access rules.
            has_access = can_access_premium(
                user=user,
                premium_id=premium.id,
            )

        if not has_access:
            raise PermissionDenied(
                "You must purchase this premium product to view its content."
            )

        return (
            CreatorPremiumItem.objects
            .filter(premium=premium)
            .select_related("post")
            .order_by("position", "id")
        )

class CreatorPremiumDetailView(generics.RetrieveAPIView):
    """
    GET /wallets/creator-premium/<premium_id>/

    Public users can retrieve published products.
    Authenticated creators can retrieve their own products,
    including drafts and archived products.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = CreatorPremiumSerializer
    lookup_url_kwarg = "premium_id"

    def get_queryset(self):
        # Use the same publication rules as the public listing.
        queryset = list_published_creator_premiums()

        user = self.request.user

        # Creators may also retrieve their own unpublished products.
        if user.is_authenticated:
            from django.db.models import Q

            queryset = CreatorPremium.objects.filter(
                Q(status=CreatorPremium.STATUS_PUBLISHED)
                | Q(creator=user)
            )

        return queryset.select_related("creator")


class UpdateMyCreatorPremiumView(APIView):
    """
    PATCH /wallets/creator-premium/<premium_id>/edit/
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, premium_id):
        require_tribe_premium_creator(
            request.user
        )

        serializer = CreatorPremiumSerializer(
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        premium = update_creator_premium(
            creator=request.user,
            premium_id=premium_id,
            validated_data=serializer.validated_data,
        )

        return Response(
            CreatorPremiumSerializer(
                premium,
                context={"request": request},
            ).data
        )


class PublishMyCreatorPremiumView(APIView):
    """
    POST /wallets/creator-premium/<premium_id>/publish/
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, premium_id):
        require_tribe_premium_creator(
            request.user
        )

        premium = publish_creator_premium(
            creator=request.user,
            premium_id=premium_id,
        )

        return Response(
            CreatorPremiumSerializer(
                premium,
                context={"request": request},
            ).data
        )


class CreatorPremiumAccessCheckView(APIView):
    """
    GET /wallets/creator-premium/<premium_id>/access/
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, premium_id):
        allowed = can_access_premium(
            user=request.user,
            premium_id=premium_id,
        )

        return Response({
            "premium_id": premium_id,
            "has_access": allowed,
        })