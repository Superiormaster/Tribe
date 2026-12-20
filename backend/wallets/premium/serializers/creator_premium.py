from rest_framework import serializers

from wallets.premium.services.creator_currency import (
    convert_to_user_currency,
)
from wallets.premium.models import (
    CreatorPremium,
    CreatorPremiumItem,
    CreatorPremiumPurchase,
)
from post.serializers import PostSerializer
from post.models import Post
from media.models import MediaAsset
from django.utils.text import slugify

class PremiumMediaSerializer(serializers.ModelSerializer):
    original_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = MediaAsset
        fields = [
            "id",
            "media_id",
            "original_url",
            "thumbnail_url",
            "media_type",
            "content_type",
            "size",
            "duration",
            "status",
        ]

    def get_original_url(self, obj):
        if isinstance(obj.original_url, list):
            return obj.original_url[0] if obj.original_url else None

        return obj.original_url

    def get_thumbnail_url(self, obj):
        if isinstance(obj.thumbnail_url, list):
            return (
                obj.thumbnail_url[0]
                if obj.thumbnail_url
                else None
            )

        return obj.thumbnail_url

class CreatorPremiumItemSerializer(serializers.ModelSerializer):
    post = PostSerializer(read_only=True)
    post_id = serializers.PrimaryKeyRelatedField(
        source="post",
        queryset=Post.objects.all(),
        write_only=True,
    )

    class Meta:
        model = CreatorPremiumItem
        fields = [
            "id",
            "post",
            "post_id",
            "position",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "post",
            "position",
            "created_at",
        ]


class CreatorPremiumSerializer(serializers.ModelSerializer):
    creator_id = serializers.IntegerField(
        source="creator.id",
        read_only=True,
    )

    items = CreatorPremiumItemSerializer(
        many=True,
        read_only=True,
    )

    cover_media = PremiumMediaSerializer(
        read_only=True,
    )

    video_media = PremiumMediaSerializer(
        read_only=True,
    )

    cover_media_id = serializers.PrimaryKeyRelatedField(
        source="cover_media",
        queryset=MediaAsset.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )

    video_media_id = serializers.PrimaryKeyRelatedField(
        source="video_media",
        queryset=MediaAsset.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )

    slug = serializers.SlugField(
        required=False,
        allow_blank=True,
        max_length=220,
    )

    creator_username = serializers.CharField(
        source="creator.username",
        read_only=True,
    )

    class Meta:
        model = CreatorPremium
        fields = [
            "id",
            "creator_id",
            "creator",
            "creator_username",
            "title",
            "slug",
            "description",
            "premium_type",
            "price",
            "currency",
            "cover_image",
            "cover_media",
            "cover_media_id",
            "video_media",
            "video_media_id",
            "status",
            "published_at",
            "items",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "creator",
            "creator_id",
            "published_at",
            "created_at",
        ]

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "The price must be greater than zero."
            )
        return value

    def validate_slug(self, value):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return value

        queryset = CreatorPremium.objects.filter(
            creator=request.user,
            slug=value,
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "You already have a premium product with this slug."
            )

        return value
  
    def validate(self, attrs):
      request = self.context.get("request")
  
      if self.instance is None:
          supplied_slug = attrs.get("slug", "").strip()
  
          if not supplied_slug:
              title = attrs.get("title", "").strip()
              base_slug = slugify(title)[:220].strip("-")
  
              if not base_slug:
                  base_slug = "premium"
  
              slug = base_slug
              counter = 2
  
              creator = (
                  request.user
                  if request and request.user.is_authenticated
                  else None
              )
  
              while creator and CreatorPremium.objects.filter(
                  creator=creator,
                  slug=slug,
              ).exists():
                  suffix = f"-{counter}"
                  slug = f"{base_slug[:220 - len(suffix)]}{suffix}"
                  counter += 1
  
              attrs["slug"] = slug
  
      # Preserve the existing media validation.
      if not request or not request.user.is_authenticated:
          return attrs
  
      cover_media = attrs.get("cover_media")
      video_media = attrs.get("video_media")
  
      if cover_media:
          if cover_media.user_id != request.user.id:
              raise serializers.ValidationError({
                  "cover_media_id": "You do not own this media."
              })
  
          if cover_media.media_type not in {"image", "gif"}:
              raise serializers.ValidationError({
                  "cover_media_id": "Cover media must be an image."
              })
  
      if video_media:
          if video_media.user_id != request.user.id:
              raise serializers.ValidationError({
                  "video_media_id": "You do not own this media."
              })
  
          if video_media.media_type != "video":
              raise serializers.ValidationError({
                  "video_media_id": "Premium video must be a video asset."
              })
  
      return attrs
  
    def to_representation(self, instance):
        data = super().to_representation(instance)
    
        request = self.context.get("request")
    
        viewer = (
            request.user
            if request and request.user.is_authenticated
            else None
        )
    
        converted = convert_to_user_currency(
            amount=instance.price,
            source_currency=instance.currency,
            user=viewer,
        )
    
        data["price"] = converted["amount"]
        data["currency"] = converted["currency"]
    
        return data


class CreatorPremiumPurchaseSerializer(
    serializers.ModelSerializer
):
    premium_title = serializers.CharField(
        source="premium.title",
        read_only=True,
    )

    creator_id = serializers.IntegerField(
        source="creator.id",
        read_only=True,
    )

    class Meta:
        model = CreatorPremiumPurchase
        fields = [
            "id",
            "premium",
            "premium_title",
            "creator_id",
            "amount",
            "currency",
            "status",
            "payment_provider",
            "payment_reference",
            "purchased_at",
            "created_at",
        ]
        read_only_fields = fields
  
    def to_representation(self, instance):
        data = super().to_representation(instance)
    
        request = self.context.get("request")
    
        viewer = (
            request.user
            if request and request.user.is_authenticated
            else instance.premium.creator
        )
    
        converted = convert_to_user_currency(
            amount=instance.amount,
            source_currency=instance.currency,
            user=viewer,
        )
    
        data["amount"] = converted["amount"]
        data["currency"] = converted["currency"]
    
        return data


class StartCreatorPremiumPurchaseSerializer(serializers.Serializer):
    premium_id = serializers.IntegerField(min_value=1)