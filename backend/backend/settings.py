"""
Django settings for backend project.
Updated to support multi-account JWT login (PWA & mobile-ready)
"""

from pathlib import Path
import os
from datetime import timedelta
import sentry_sdk
from sentry_sdk.integrations.django import DjangoIntegration
import cloudinary
from dotenv import load_dotenv

LANGUAGE_CODE = "en-us"

TIME_ZONE = "Africa/Lagos"
CELERY_TIMEZONE = "Africa/Lagos"

USE_I18N = True
USE_TZ = True

# -----------------------------
# Environment & Paths
# -----------------------------
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

REDIS_URL = os.getenv("REDIS_URL")

TRIBE_REWARD_CRON_SECRET = os.environ.get(
    "TRIBE_REWARD_CRON_SECRET",
    "",
)

SPORTS_CRON_SECRET = os.environ.get(
    "SPORTS_CRON_SECRET",
    "",
)

CHALLENGES_CRON_SECRET = os.environ.get(
    "CHALLENGES_CRON_SECRET",
    "",
)

WALLETS_CRON_SECRET = os.environ.get(
    "WALLETS_CRON_SECRET",
    "",
)

CALLS_CRON_SECRET = os.getenv(
    "CALLS_CRON_SECRET",
    "",
).strip()
CALL_RING_TIMEOUT_SECONDS = 60

FLW_SECRET_KEY = os.environ.get("FLW_SECRET_KEY", "")
FLW_SECRET_HASH = os.getenv("FLW_SECRET_HASH", "")

SUPERIOR_ACCOUNT_DELETION_SERVICE_TOKEN = os.getenv(
    "SUPERIOR_ACCOUNT_DELETION_SERVICE_TOKEN",
    "",
).strip()

SUPERIOR_API_SERVICE_TOKEN = os.getenv(
    "SUPERIOR_API_SERVICE_TOKEN",
    "",
).strip()

TRIBE_API_BASE_URL = os.getenv(
    "TRIBE_API_BASE_URL",
    "",
).strip()

TRIBE_PAYMENT_REDIRECT_URL = os.environ.get(
    "TRIBE_PAYMENT_REDIRECT_URL",
    "https://tribe-app.app/payment/callback",
)

FLW_SECRET_HASH = os.environ.get(
    "FLW_SECRET_HASH",
    "",
)

PAYOUT_GATEWAY_URL = os.getenv(
    "PAYOUT_GATEWAY_URL", ""
).rstrip("/")

PAYOUT_GATEWAY_SECRET = os.getenv(
    "PAYOUT_GATEWAY_SECRET", ""
)

SPORTS_GATEWAY_URL = os.getenv(
    "SPORTS_GATEWAY_URL",
    "",
).rstrip("/")

SPORTS_GATEWAY_SECRET = os.getenv(
    "SPORTS_GATEWAY_SECRET",
    "",
)

SECRET_KEY = os.getenv("SECRET_KEY")
BREVO_API_KEY = os.getenv("BREVO_API_KEY")
NODE_URL = os.getenv("NODE_URL", "").strip()

NODE_INTERNAL_SECRET = os.getenv(
    "NODE_INTERNAL_SECRET",
    "",
).strip()

FRONTEND_URLS = [
    url.strip().rstrip("/")
    for url in os.getenv(
        "FRONTEND_URL",
        "http://localhost:3000"
    ).split(",")
    if url.strip()
]

# Primary frontend URL (used for emails)
FRONTEND_URL = FRONTEND_URLS[0]
FLW_PAYOUTS_ENABLED = True
FLW_PAYOUT_QUOTE_MAX_AGE_SECONDS = 300

LOGO_URL = f"{FRONTEND_URL}/tribe2.png"
UNSUBSCRIBE_URL = f"{FRONTEND_URL}/unsubscribe"

DEBUG = os.getenv("DEBUG", "True").lower() == "true"
IS_DEV = DEBUG

# -----------------------------
# Hosts & CORS
# -----------------------------

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv(
        "ALLOWED_HOSTS",
        "localhost,127.0.0.1",
    ).split(",")
    if host.strip()
]

from corsheaders.defaults import default_headers, default_methods

CORS_ALLOW_CREDENTIALS = True

CORS_ALLOWED_ORIGINS = list(
    dict.fromkeys([
        *FRONTEND_URLS,
        "https://www.tribe-app.app",
    ])
)

CORS_ALLOW_HEADERS = [
    *default_headers,
    "x-viewer-id",
    "x-device-fingerprint",
]

CORS_ALLOW_METHODS = [
    *default_methods,
]
CELERY_BROKER_URL = REDIS_URL
CELERY_RESULT_BACKEND = REDIS_URL

CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_TIME_LIMIT = 300
CELERY_TASK_SOFT_TIME_LIMIT = 240
CELERY_ACCEPT_CONTENT = [
    "json",
]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = TIME_ZONE
CELERY_ENABLE_UTC = True
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_ACKS_LATE = True
CELERY_TASK_REJECT_ON_WORKER_LOST = True
CELERY_WORKER_PREFETCH_MULTIPLIER = 1

SPORTS_CHALLENGE_MODE = "testing"

SPORTS_CHALLENGE_TEST_DATE = "2026-09-29"

SPORTS_CHALLENGE_COMPETITION_ID = None

SPORTS_FIXTURE_MODE = "production"

SPORTS_TEST_DATE = "2026-09-22"

SPORTS_PROVIDER = os.getenv(
    "SPORTS_PROVIDER",
    "api-football",
)

API_FOOTBALL_KEY = os.getenv(
    "API_FOOTBALL_KEY",
)

API_FOOTBALL_BASE_URL = os.getenv(
    "API_FOOTBALL_BASE_URL",
    "https://v3.football.api-sports.io",
)

SPORTS_PROVIDER_TIMEOUT = int(
    os.getenv(
        "SPORTS_PROVIDER_TIMEOUT",
        "10",
    )
)

SPORTS_PROVIDER_PER_MINUTE_LIMIT = int(
    os.getenv(
        "SPORTS_PROVIDER_PER_MINUTE_LIMIT",
        "10",
    )
)

SPORTS_INTERNAL_DAILY_LIMIT = 100

SPORTS_INITIAL_STANDINGS = [
    39,   # Premier League
    140,  # La Liga
    135,  # Serie A
    78,   # Bundesliga
    61,   # Ligue 1
    2,    # Champions League
    3,    # Europa League
    848,  # Conference League
    94,   # Primeira Liga
    88,   # Eredivisie
    203,  # Süper Lig
    253,  # MLS
    71,   # Brazil Serie A
    128,  # Argentina Primera
]

SPORTS_POPULAR_COMPETITIONS = [
    # Major European leagues
    39,   # Premier League
    140,  # La Liga
    135,  # Serie A
    78,   # Bundesliga
    61,   # Ligue 1
    94,   # Primeira Liga
    88,   # Eredivisie
    203,  # Süper Lig

    # Major European competitions
    2,    # UEFA Champions League
    3,    # UEFA Europa League
    848,  # UEFA Conference League

    # Major international competitions
    1,    # World Cup
    4,    # Euro Championship
    6,    # Africa Cup of Nations
    9,    # Copa America
    5,    # UEFA Nations League

    # Major African competitions
    12,   # CAF Champions League
    13,   # CAF Confederation Cup

    # Major American competitions
    71,   # Brazil Serie A
    128,  # Argentina Primera
    253,  # MLS

    # Major Asian competition
    7,    # AFC Asian Cup
]

SPORTS_CATALOG_SYNC = True

SPORTS_CATALOG_PAGES_PER_RUN = 1

# Catalog synchronization can run for several days.
SPORTS_CATALOG_SYNC_DAYS = 3

SPORTS_CATALOG_INCLUDE_CURRENT = True

# Superior Ads integration

TRIBE_API_SERVICE_TOKEN = os.getenv(
    "TRIBE_API_SERVICE_TOKEN",
    "",
).rstrip("/")

SUPERIOR_ADS_BASE_URL = os.getenv(
    "SUPERIOR_ADS_BASE_URL",
    "",
).rstrip("/")

SUPERIOR_ADS_TIMEOUT = 3
TRIBE_ADVERTISING_ENABLED = True


AWS_ACCESS_KEY_ID = os.getenv("R2_ACCESS_KEY_ID")
AWS_SECRET_ACCESS_KEY = os.getenv("R2_SECRET_ACCESS_KEY")

AWS_STORAGE_BUCKET_NAME = os.getenv("R2_DOCUMENT_BUCKET")

AWS_S3_ENDPOINT_URL = (
    f"https://{os.getenv('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com"
)

AWS_S3_REGION_NAME = "auto"
AWS_S3_SIGNATURE_VERSION = "s3v4"

AWS_DEFAULT_ACL = None
AWS_QUERYSTRING_AUTH = False

AWS_S3_FILE_OVERWRITE = False
AWS_S3_OBJECT_PARAMETERS = {
    "CacheControl": "max-age=86400",
}

R2_DOCUMENT_PUBLIC_URL = os.getenv("R2_DOCUMENT_PUBLIC_URL")

STORAGES = {
    "default": {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "bucket_name": AWS_STORAGE_BUCKET_NAME,
            "endpoint_url": AWS_S3_ENDPOINT_URL,
            "region_name": AWS_S3_REGION_NAME,
            "access_key": AWS_ACCESS_KEY_ID,
            "secret_key": AWS_SECRET_ACCESS_KEY,
            "default_acl": None,
            "querystring_auth": False,
            "file_overwrite": False,
            "location": "documents",
        },
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}


SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=365),

    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,

    "AUTH_HEADER_TYPES": ("Bearer",),
}

# -----------------------------
# Installed Apps
# -----------------------------
INSTALLED_APPS = [
    # Django
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Third-party
    'rest_framework',
    'corsheaders',
    'channels',
    'cloudinary',
    'cloudinary_storage',
    'django_extensions',

    # Local apps
    'chats',
    'communities',
    'wallets',
    'post',
    'notifications.apps.NotificationsConfig',
    'rest_framework.authtoken',
    'users',
    'search',
    'admin_panel',
    'feedback',
    'media.apps.MediaConfig',
    'dashboard',
    'sports',
    'ai',
    'challenges',
    'referrals',
    'ads',
    'storages',
    'founding_creators',
    'diagnostics.apps.DiagnosticsConfig',
]

# -----------------------------
# Middleware
# -----------------------------
MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'backend.urls'

# -----------------------------
# Templates
# -----------------------------
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# -----------------------------
# WSGI / ASGI
# -----------------------------
WSGI_APPLICATION = 'backend.wsgi.application'
ASGI_APPLICATION = 'backend.asgi.application'

# -----------------------------
# Custom User Model
# -----------------------------
AUTH_USER_MODEL = 'users.User'

# -----------------------------
# Database
# -----------------------------
DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    import dj_database_url

    DATABASES = {
        "default": dj_database_url.parse(
            DATABASE_URL,
            conn_max_age=60,
            conn_health_checks=True,
        )
    }
else:
    DATABASES = {
      "default": {
          "ENGINE": "django.db.backends.sqlite3",
          "NAME": BASE_DIR / "db.sqlite3",
          "OPTIONS": {
              "timeout": 30,
          },
      }
    }

# -----------------------------
# Password Validation
# -----------------------------
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# -----------------------------
# Static files
# -----------------------------
STATIC_URL = 'static/'

LIVEKIT_API_KEY = os.getenv("LIVEKIT_API_KEY", "").strip()
LIVEKIT_API_SECRET = os.getenv("LIVEKIT_API_SECRET", "").strip()
LIVEKIT_URL = os.getenv("LIVEKIT_URL", "").strip()

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# -----------------------------
# Channels (Redis)
# -----------------------------
CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {
            "hosts": [REDIS_URL],
        },
    },
}

CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": REDIS_URL,
        "OPTIONS": {
            "CLIENT_CLASS": "django_redis.client.DefaultClient",
        },
    }
}

# -----------------------------
# DRF & JWT
# -----------------------------
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
        "rest_framework.authentication.TokenAuthentication",
    ),
}
AUTHENTICATION_BACKENDS = [
    "users.authentication.EmailBackend",
]

# -----------------------------
# Sentry
# -----------------------------
SENTRY_DSN = os.getenv("SENTRY_DSN", "")
if SENTRY_DSN:
    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration()],
        traces_sample_rate=1.0,
        send_default_pii=True,
    )