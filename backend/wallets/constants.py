# wallet/constants.py

from decimal import Decimal

DEFAULT_CURRENCY = "NGN"

SUPPORTED_CURRENCIES = (
    "NGN",
    "USD",
    "GBP",
    "EUR",
)

ZERO = Decimal("0.00")

TRBC_CURRENCY = "TRBC"

TRBC_REFERENCE_CURRENCY = "USD"

# User purchase reference:
TRBC_PURCHASE_VALUE_USD = Decimal("0.01")

# Creator withdrawal value:
TRBC_WITHDRAWAL_VALUE_USD = Decimal("0.007")
TRBC_WITHDRAWAL_REFERENCE_PREFIX = "TRBCWDR"

TRBC_REWARD_EVENTS = (
    "post_created",
    "like_received",
    "comment_received",
    "repost_received",
    "share_received",
    "qualified_view",
    "star_received",
    "community_created",
    "referral",
    "challenge",
)

TRBC_REWARD_WEIGHTS = {
    "post_created": Decimal("10"),
    "like_received": Decimal("2"),
    "comment_received": Decimal("5"),
    "repost_received": Decimal("8"),
    "share_received": Decimal("8"),
    "qualified_view": Decimal("1"),
    "star_received": Decimal("8"),
    "community_created": Decimal("10"),
    "referral": Decimal("7"),
    "challenge": Decimal("5"),
}

# Base TRBC earned per qualified activity.
#
# These are initial product settings, not permanent economic
# values. Adjust them after evaluating the reward budget.
#
# Qualified views:
# 1,000,000 qualified views = 10 TRBC before reputation
# multipliers, provided the pool budget is sufficient.

TRBC_REWARD_RATES = {
    "post_created": Decimal("0.05"),
    "like_received": Decimal("0.001"),
    "comment_received": Decimal("0.005"),
    "repost_received": Decimal("0.01"),
    "share_received": Decimal("0.01"),
    "qualified_view": Decimal("0.00001"),
    "star_received": Decimal("0.10"),
    "community_created": Decimal("0.25"),
    "referral": Decimal("0.25"),
    "challenge": Decimal("0.10"),
}

# Reputation-based reward multipliers.
# The score is read from the creator's current reputation.
#
# We snapshot the multiplier when a contribution is recorded,
# so future reputation changes do not rewrite old contributions.

TRBC_REPUTATION_REWARD_MULTIPLIERS = (
    (25000, Decimal("2.50")),
    (10000, Decimal("2.00")),
    (5000, Decimal("1.50")),
    (2000, Decimal("1.25")),
    (500, Decimal("1.10")),
    (0, Decimal("1.00")),
)

TRBC_MAX_REPUTATION_REWARD_MULTIPLIER = Decimal("2.50")

# TRBC wallet credits are rounded to two decimal places.
TRBC_REWARD_DECIMAL_PLACES = 2

# The reward pool is a hard spending limit.
TRBC_REWARD_POOL_BUDGET_ENFORCED = True

# Optional daily/period limits can be added here later.
TRBC_MAX_QUALIFIED_VIEWS_PER_USER_PER_POST_PER_DAY = 1

MIN_TRANSACTION_AMOUNT = Decimal("0.01")

# Minimum amount a creator can withdraw.
MIN_WITHDRAWAL_AMOUNT = Decimal("5000.00")

# Maximum amount allowed in a single withdrawal.
MAX_WITHDRAWAL_AMOUNT = Decimal("500000.00")

WALLET_DECIMAL_PLACES = 2

WALLET_MAX_DIGITS = 18

TRANSACTION_EARNING = "earning"
TRANSACTION_REWARD = "reward"
TRANSACTION_WITHDRAWAL = "withdrawal"
TRANSACTION_REFUND = "refund"
TRANSACTION_ADJUSTMENT = "adjustment"


TRANSACTION_TYPES = (
    TRANSACTION_EARNING,
    TRANSACTION_REWARD,
    TRANSACTION_WITHDRAWAL,
    TRANSACTION_REFUND,
    TRANSACTION_ADJUSTMENT,
)

TRANSACTION_CREDIT = "credit"
TRANSACTION_DEBIT = "debit"


TRANSACTION_DIRECTIONS = (
    TRANSACTION_CREDIT,
    TRANSACTION_DEBIT,
)

TRANSACTION_PENDING = "pending"
TRANSACTION_COMPLETED = "completed"
TRANSACTION_FAILED = "failed"
TRANSACTION_CANCELLED = "cancelled"
TRANSACTION_REVERSED = "reversed"


TRANSACTION_STATUSES = (
    TRANSACTION_PENDING,
    TRANSACTION_COMPLETED,
    TRANSACTION_FAILED,
    TRANSACTION_CANCELLED,
    TRANSACTION_REVERSED,
)

REVENUE_ADS = "ads"
REVENUE_SUBSCRIPTIONS = "subscriptions"
REVENUE_TIPS = "tips"
REVENUE_REWARDS = "rewards"
REVENUE_SPONSORSHIP = "sponsorship"
REVENUE_CONTENT = "content"
REVENUE_OTHER = "other"


REVENUE_SOURCES = (
    REVENUE_ADS,
    REVENUE_SUBSCRIPTIONS,
    REVENUE_TIPS,
    REVENUE_REWARDS,
    REVENUE_SPONSORSHIP,
    REVENUE_CONTENT,
    REVENUE_OTHER,
)

REVENUE_PENDING = "pending"
REVENUE_CONFIRMED = "confirmed"
REVENUE_CANCELLED = "cancelled"
REVENUE_REVERSED = "reversed"


REVENUE_STATUSES = (
    REVENUE_PENDING,
    REVENUE_CONFIRMED,
    REVENUE_CANCELLED,
    REVENUE_REVERSED,
)

WITHDRAWAL_PENDING = "pending"
WITHDRAWAL_PROCESSING = "processing"
WITHDRAWAL_COMPLETED = "completed"
WITHDRAWAL_FAILED = "failed"
WITHDRAWAL_CANCELLED = "cancelled"


WITHDRAWAL_STATUSES = (
    WITHDRAWAL_PENDING,
    WITHDRAWAL_PROCESSING,
    WITHDRAWAL_COMPLETED,
    WITHDRAWAL_FAILED,
    WITHDRAWAL_CANCELLED,
)

PAYOUT_PENDING = "pending"
PAYOUT_PROCESSING = "processing"
PAYOUT_COMPLETED = "completed"
PAYOUT_FAILED = "failed"
PAYOUT_REVERSED = "reversed"


PAYOUT_STATUSES = (
    PAYOUT_PENDING,
    PAYOUT_PROCESSING,
    PAYOUT_COMPLETED,
    PAYOUT_FAILED,
    PAYOUT_REVERSED,
)

REWARD_PENDING = "pending"
REWARD_AVAILABLE = "available"
REWARD_CLAIMED = "claimed"
REWARD_EXPIRED = "expired"
REWARD_CANCELLED = "cancelled"


REWARD_STATUSES = (
    REWARD_PENDING,
    REWARD_AVAILABLE,
    REWARD_CLAIMED,
    REWARD_EXPIRED,
    REWARD_CANCELLED,
)

PERIOD_7D = "7d"
PERIOD_30D = "30d"
PERIOD_90D = "90d"
PERIOD_1Y = "1y"


MONETIZATION_PERIODS = (
    PERIOD_7D,
    PERIOD_30D,
    PERIOD_90D,
    PERIOD_1Y,
)

PERIOD_DAYS = {
    PERIOD_7D: 7,
    PERIOD_30D: 30,
    PERIOD_90D: 90,
    PERIOD_1Y: 365,
}

DEFAULT_PERIOD = PERIOD_30D

DEFAULT_PAGE_SIZE = 20

MAX_PAGE_SIZE = 100

WALLET_REFERENCE_PREFIX = "WAL"

TRANSACTION_REFERENCE_PREFIX = "TXN"

REVENUE_REFERENCE_PREFIX = "REV"

WITHDRAWAL_REFERENCE_PREFIX = "WDR"

PAYOUT_REFERENCE_PREFIX = "PAY"

REWARD_REFERENCE_PREFIX = "RWD"

PAYOUT_PROVIDER_PAYSTACK = "paystack"
PAYOUT_PROVIDER_FLUTTERWAVE = "flutterwave"
PAYOUT_PROVIDER_MANUAL = "manual"


SUPPORTED_PAYOUT_PROVIDERS = (
    PAYOUT_PROVIDER_PAYSTACK,
    PAYOUT_PROVIDER_FLUTTERWAVE,
    PAYOUT_PROVIDER_MANUAL,
)

REQUIRE_VERIFIED_BANK_ACCOUNT = True

REQUIRE_ACCOUNT_OWNER_MATCH = True

DEFAULT_CREATOR_REVENUE_SHARE = Decimal("0.70")


# Platform share.

DEFAULT_PLATFORM_REVENUE_SHARE = Decimal("0.30")

DEFAULT_GOAL_CURRENCY = DEFAULT_CURRENCY

MAX_ACTIVE_GOALS_PER_USER = 5

DATE_FILTER_ALL = "all"
DATE_FILTER_7D = "7d"
DATE_FILTER_30D = "30d"
DATE_FILTER_90D = "90d"
DATE_FILTER_1Y = "1y"

DATE_FILTERS = (
    DATE_FILTER_ALL,
    DATE_FILTER_7D,
    DATE_FILTER_30D,
    DATE_FILTER_90D,
    DATE_FILTER_1Y,
)

DASHBOARD_TRANSACTION_LIMIT = 10

DASHBOARD_PAYOUT_LIMIT = 10

DASHBOARD_TOP_CONTENT_LIMIT = 5

DASHBOARD_REVENUE_SOURCE_LIMIT = 10

DASHBOARD_INSIGHT_LIMIT = 6

REFERENCE_MAX_LENGTH = 100

PROVIDER_REFERENCE_MAX_LENGTH = 150


ERROR_INSUFFICIENT_BALANCE = "insufficient_balance"

ERROR_INVALID_AMOUNT = "invalid_amount"

ERROR_MINIMUM_WITHDRAWAL = "minimum_withdrawal"

ERROR_MAXIMUM_WITHDRAWAL = "maximum_withdrawal"

ERROR_BANK_ACCOUNT_NOT_FOUND = "bank_account_not_found"

ERROR_BANK_ACCOUNT_NOT_VERIFIED = "bank_account_not_verified"

ERROR_BANK_ACCOUNT_INACTIVE = "bank_account_inactive"

ERROR_WALLET_NOT_FOUND = "wallet_not_found"

ERROR_WITHDRAWAL_NOT_FOUND = "withdrawal_not_found"

ERROR_TRANSACTION_NOT_FOUND = "transaction_not_found"

ERROR_ALREADY_PROCESSED = "already_processed"

ERROR_INVALID_STATUS = "invalid_status"


CURRENCY_DECIMAL_PLACES = {
    "NGN": 2,
    "USD": 2,
    "GBP": 2,
    "EUR": 2,
}


CURRENCY_SYMBOLS = {
    "NGN": "₦",
    "USD": "$",
    "GBP": "£",
    "EUR": "€",
}

# Monetization eligibility criteria

MONETIZATION_MIN_ACCOUNT_AGE_DAYS = 30

MONETIZATION_MIN_VIEWS = 10_000

MONETIZATION_VIEW_PERIOD_DAYS = 30

MONETIZATION_MIN_POSTS = 15

MONETIZATION_POST_PERIOD_DAYS = 30

MONETIZATION_MIN_ENGAGEMENT_RATE = Decimal("0.02")

MONETIZATION_MIN_ENGAGEMENTS = 100

MONETIZATION_MIN_REPUTATION_TO_APPLY = 2000
MONETIZATION_MIN_REPUTATION_TO_ACTIVATE = 5000