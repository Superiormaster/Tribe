"""
Deterministic relevance scoring for Tribe Boost and Superior Ads.

This module:
- Uses existing UserInterest records.
- Compares user interests against post topics and text.
- Supports users with no saved interests.
- Does not enforce audience restrictions.
- Does not query campaign payment or delivery state.
"""

import math
import re


TOKEN_PATTERN = re.compile(r"[a-z0-9+#.-]+")

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been",
    "by", "for", "from", "had", "has", "have", "he",
    "her", "his", "i", "if", "in", "into", "is", "it",
    "its", "me", "my", "of", "on", "or", "our", "she",
    "that", "the", "their", "them", "they", "this", "to",
    "was", "we", "were", "will", "with", "you", "your",
}


def _get(obj, *names, default=None):
    for name in names:
        if isinstance(obj, dict):
            value = obj.get(name)
        else:
            value = getattr(obj, name, None)

        if value is not None:
            return value

    return default


def normalize_topic(value):
    return str(value or "").strip().lower()[:100]


def tokenize(text):
    """
    Produce normalized text tokens.

    This is a lightweight fallback, not semantic understanding.
    """
    if not text:
        return set()

    tokens = TOKEN_PATTERN.findall(str(text).lower())

    return {
        token
        for token in tokens
        if token not in STOP_WORDS and len(token) > 1
    }


def extract_campaign_topics(campaign):
    """
    Extract explicit topics from campaign metadata.

    Supported fields:
        topics
        post_topics
        content_topics

    Also checks normalized metadata and post_data dictionaries.
    """
    sources = [
        _get(campaign, "topics", default=[]),
        _get(campaign, "post_topics", default=[]),
        _get(campaign, "content_topics", default=[]),
    ]

    metadata = _get(campaign, "metadata", default={}) or {}

    if isinstance(metadata, dict):
        sources.extend([
            metadata.get("topics", []),
            metadata.get("post_topics", []),
        ])

        post_data = metadata.get("post_data", {}) or {}

        if isinstance(post_data, dict):
            sources.extend([
                post_data.get("topics", []),
                post_data.get("post_topics", []),
            ])

    result = set()

    for source in sources:
        if isinstance(source, str):
            source = [source]

        if not isinstance(source, (list, tuple, set)):
            continue

        for topic in source:
            normalized = normalize_topic(topic)

            if normalized:
                result.add(normalized)

    return result


def campaign_text(campaign):
    """
    Build searchable text from common normalized campaign fields.
    """
    fields = [
        _get(campaign, "title", default=""),
        _get(campaign, "description", default=""),
        _get(campaign, "content_text", default=""),
        _get(campaign, "caption", default=""),
    ]

    metadata = _get(campaign, "metadata", default={}) or {}

    if isinstance(metadata, dict):
        post_data = metadata.get("post_data", {}) or {}

        if isinstance(post_data, dict):
            fields.extend([
                post_data.get("title", ""),
                post_data.get("caption", ""),
                post_data.get("description", ""),
            ])

    return " ".join(
        str(value)
        for value in fields
        if value
    )


def get_user_interest_map(user):
    """
    Load interest scores from the existing UserInterest model.

    Import is delayed so that importing this module does not
    immediately create a model import cycle.
    """
    from ai_app.models import UserInterest

    return {
        normalize_topic(item.topic): max(0.0, float(item.score))
        for item in UserInterest.objects.filter(
            user_id=user.id
        ).only("topic", "score")
        if normalize_topic(item.topic)
    }


def _transformed_interest_score(score):
    """
    Log-transform the stored score.

    Scores are accumulated activity signals, not probabilities.
    A score of 100 is not treated as ten times as meaningful
    as a score of 10.
    """
    score = max(0.0, float(score))

    if score <= 0:
        return 0.0

    return math.log1p(score) / math.log1p(1000.0)


def score_campaign_relevance(
    user,
    campaign,
    *,
    interest_map=None,
):
    """
    Return a score between 0 and 100.

    Higher scores mean stronger textual/topic overlap.

    This is a relevance score, not a probability of engagement.
    It must not override audience restrictions or delivery limits.
    """
    if interest_map is None:
        interest_map = get_user_interest_map(user)

    normalized_interests = {
        normalize_topic(topic): max(0.0, float(score))
        for topic, score in interest_map.items()
        if normalize_topic(topic)
    }

    topics = extract_campaign_topics(campaign)
    text_tokens = tokenize(campaign_text(campaign))

    if not topics and not text_tokens:
        # No usable content signals: neutral fallback.
        return 10.0

    if not normalized_interests:
        # New users remain eligible. This baseline is deliberately
        # below a strong topic match but is not zero.
        return 20.0

    total_weight = sum(
        _transformed_interest_score(score)
        for score in normalized_interests.values()
    )

    if total_weight <= 0:
        return 20.0

    topic_matches = []
    text_matches = []

    for interest, score in normalized_interests.items():
        transformed_score = _transformed_interest_score(score)

        if interest in topics:
            topic_matches.append(transformed_score)

        # Exact token match only. Avoid treating partial words as
        # semantic matches.
        interest_tokens = tokenize(interest)

        if interest_tokens and interest_tokens.issubset(text_tokens):
            text_matches.append(transformed_score)

    topic_component = (
        sum(topic_matches) / total_weight
        if topic_matches
        else 0.0
    )

    text_component = (
        sum(text_matches) / total_weight
        if text_matches
        else 0.0
    )

    # Explicit topic matches are more reliable than raw text overlap.
    normalized_score = (
        (topic_component * 0.75)
        + (text_component * 0.25)
    )

    return round(
        min(100.0, max(0.0, normalized_score * 100.0)),
        2,
    )


def score_campaigns_for_user(
    user,
    campaigns,
):
    """
    Score multiple campaigns while loading user interests only once.

    Returns:
        [
            {"campaign": campaign, "score": 72.5},
            ...
        ]

    Audience filtering must happen before this function is called.
    """
    interest_map = get_user_interest_map(user)

    scored = []

    for campaign in campaigns:
        score = score_campaign_relevance(
            user,
            campaign,
            interest_map=interest_map,
        )

        scored.append({
            "campaign": campaign,
            "score": score,
        })

    return sorted(
        scored,
        key=lambda item: item["score"],
        reverse=True,
    )