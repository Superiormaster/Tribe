from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.db import models
from django.contrib.auth.password_validation import validate_password
from django.core.validators import validate_email
import pycountry
import ast
from users.services.reputation import (
    get_reputation_level,
    get_next_reputation_level,
)
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.db import IntegrityError
from .models import Star, PrivacySettings, BlockedUser, MutedUser
from .utils import get_user_avatar, get_user_cover
from post.models import PostView

User = get_user_model()

class AvatarMixin:
    avatar = serializers.SerializerMethodField()

    def get_avatar(self, obj):
        return get_user_avatar(obj)

class CoverMixin:
    cover_photo = serializers.SerializerMethodField()

    def get_cover_photo(self, obj):
        return get_user_cover(obj)

class AvatarCoverMixin:
    avatar = serializers.SerializerMethodField()
    cover_photo = serializers.SerializerMethodField()

    def get_avatar(self, obj):
        return get_user_avatar(obj)

    def get_cover_photo(self, obj):
        return get_user_cover(obj)

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['username', 'email', 'password']

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("A user with that username already exists.")
        return value

    def validate_email(self, value):
        validate_email(value)

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "A user with that email already exists."
            )

        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        try:
            user = User.objects.create_user(
                username=validated_data["username"],
                email=validated_data["email"],
                password=validated_data["password"],
                email_verified=False,
            )

            user.generate_verification_code()

            return user

        except IntegrityError:
            raise serializers.ValidationError(
                {"detail": "Registration failed. Username or email already exists."}
            )

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        data = super().validate(attrs)

        user = self.user

        if not user.email_verified:
            raise serializers.ValidationError({
                "error": "Email not verified. Please verify your email first."
            })

        return data

class GoogleAuthSerializer(serializers.Serializer):
    token = serializers.CharField(write_only=True)  # the Google OAuth token

    def validate(self, data):
        token = data.get('token')
        # Verify token with Google API
        from google.oauth2 import id_token
        from google.auth.transport import requests

        try:
            idinfo = id_token.verify_oauth2_token(token, requests.Request())
        except ValueError:
            raise serializers.ValidationError("Invalid Google token")

        # idinfo contains user info
        data['email'] = idinfo.get('email')
        data['name'] = idinfo.get('name')
        return data

class ProfileSerializer(AvatarCoverMixin, serializers.ModelSerializer):
    stars_count = serializers.SerializerMethodField()
    starred_count = serializers.SerializerMethodField()
    avatar_asset_id = serializers.SerializerMethodField()
    cover_asset_id = serializers.SerializerMethodField()
    reputation_score = serializers.IntegerField(read_only=True)
    reputation_level = serializers.SerializerMethodField()
    reputation_level_name = serializers.SerializerMethodField()
    reputation_next_level = serializers.SerializerMethodField()
    reputation_next_level_name = serializers.SerializerMethodField()
    reputation_points_to_next_level = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "avatar",
            "cover_photo",
            "avatar_asset_id",
            "cover_asset_id",
            "full_name",
            "bio",
            "city",
            "country",
            "country_code",
            "website",
            "what_do_you_do",
            "role",
            "gender",
            "date_of_birth",

            # optional profile fields
            "verified",
            "tips_enabled",
            "subscription_price",
            "support_link",
            "newsletter_link",

            # star stats
            "stars_count",
            "starred_count",
            "reputation_score",
            "reputation_level",
            "reputation_level_name",
            "reputation_next_level",
            "reputation_next_level_name",
            "reputation_points_to_next_level",
            "onboarding_step",
        ]

        read_only_fields = ["email", "avatar", "cover_photo", "avatar_asset_id", "reputation_score",
            "reputation_level",
            "reputation_level_name",
            "reputation_next_level",
            "reputation_next_level_name",
            "reputation_points_to_next_level", "cover_asset_id"]

    def get_reputation_level(self, obj):
        return get_reputation_level(
            obj.reputation_score
        )["key"]

    def get_reputation_level_name(self, obj):
        return get_reputation_level(
            obj.reputation_score
        )["name"]

    def get_reputation_next_level(self, obj):
        next_level = get_next_reputation_level(
            obj.reputation_score
        )
        return next_level["key"] if next_level else None

    def get_reputation_next_level_name(self, obj):
        next_level = get_next_reputation_level(
            obj.reputation_score
        )
        return next_level["name"] if next_level else None

    def get_reputation_points_to_next_level(self, obj):
        next_level = get_next_reputation_level(
            obj.reputation_score
        )
        return next_level["points_remaining"] if next_level else 0
  
    def get_avatar_asset_id(self, obj):
        return (
            obj.avatar_asset.media_id
            if obj.avatar_asset
            else None
        )

    def get_cover_asset_id(self, obj):
        return (
            obj.cover_asset.media_id
            if obj.cover_asset
            else None
        )
  
    def validate_avatar(self, value):
        # Only check size if it's a file upload
        if hasattr(value, "size") and value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Avatar file too large.")
        return value

    def validate_username(self, value):
      user = self.instance
  
      exists = User.objects.exclude(id=user.id).filter(
          username=value
      ).exists()
  
      if exists:
          raise serializers.ValidationError(
              "This username is already taken."
          )
  
      return value
  
    def get_stars_count(self, obj):
        return obj.stars_given.count() if hasattr(obj, "stars_given") else 0

    def get_starred_count(self, obj):
        return obj.stars_received.count() if hasattr(obj, "stars_received") else 0

    def validate(self, attrs):
        country = attrs.get("country")
        country_code = attrs.get("country_code")
        
        if country_code:
            country_code = country_code.strip().upper()
    
            country_data = pycountry.countries.get(
                alpha_2=country_code
            )
    
            if not country_data:
                raise serializers.ValidationError({
                    "country_code": "Invalid ISO alpha-2 country code."
                })
    
            if country and country_data.name.casefold() != country.strip().casefold():
                raise serializers.ValidationError({
                    "country": "Country name does not match country code."
                })
    
            attrs["country_code"] = country_code
    
        elif country:
            country_data = None
    
            try:
                country_data = pycountry.countries.lookup(country.strip())
            except LookupError:
                raise serializers.ValidationError({
                    "country": "Invalid country name."
                })
    
            attrs["country_code"] = country_data.alpha_2
    
        return super().validate(attrs)

class PublicProfileSerializer(AvatarMixin, serializers.ModelSerializer):
    stars_count = serializers.SerializerMethodField()
    starred_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "avatar", "bio", "creator_type",
            "stars_count", "starred_count",
        ]

    def get_stars_count(self, obj):
        return obj.stars_given.count() if hasattr(obj, "stars_given") else 0

    def get_starred_count(self, obj):
        return obj.stars_received.count() if hasattr(obj, "stars_received") else 0

class UserSerializer(AvatarMixin, serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'avatar', 'bio']

class MiniUserSerializer(AvatarMixin, serializers.ModelSerializer):
    is_starred_by_user = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "avatar",
            "is_starred_by_user",
        ]

    def get_is_starred_by_user(self, obj):
        user = self.context.get("user")

        if user is None:
            request = self.context.get("request")

            if request and request.user.is_authenticated:
                user = request.user

        if user is None or not user.is_authenticated:
            return False

        return Star.objects.filter(
            star=user,
            starred_user=obj,
        ).exists()

class DiscoveryUserSerializer(AvatarMixin, serializers.ModelSerializer):
    stars_received_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'avatar', 'bio', 'creator_type', 'stars_received_count']

    def get_stars_received_count(self, obj):
        return obj.stars_received.count() if hasattr(obj, "stars_received") else 0

class PrivacySettingsSerializer(serializers.ModelSerializer): 
  class Meta: 
    model = PrivacySettings 
    fields = [ "profile_visibility", "location_visible", ]

class BlockedUserSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source="blocked_user.id")
    username = serializers.CharField(source="blocked_user.username")
    full_name = serializers.CharField(source="blocked_user.full_name")
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = BlockedUser
        fields = ["id", "username", "full_name", "avatar", "created_at"]

    def get_avatar(self, obj):
      return get_user_avatar(obj.blocked_user)

class MutedUserSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source="muted_user.id")
    username = serializers.CharField(source="muted_user.username")
    full_name = serializers.CharField(source="muted_user.full_name")
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = MutedUser
        fields = ["id", "username", "full_name", "avatar", "created_at"]

    def get_avatar(self, obj):
        return get_user_avatar(obj.muted_user)

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

    def validate_new_password(self, value):
        from django.contrib.auth.password_validation import validate_password
        validate_password(value)
        return value