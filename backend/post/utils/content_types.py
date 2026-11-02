CONTENT_TYPE_MAP = {
    "text": "post",
    "image": "post",
    "short_video": "reel",
    "long_video": "video",

    # Already-normalized values
    "post": "post",
    "reel": "reel",
    "video": "video",
}


def normalize_content_type(content_type):
    """
    Convert a Post content_type or reporting category into
    the canonical content type used by revenue and analytics.
    """
    if not content_type:
        raise ValueError("Content type is required.")

    normalized = CONTENT_TYPE_MAP.get(
        str(content_type).strip().lower()
    )

    if normalized is None:
        raise ValueError(
            f"Unsupported content type: {content_type}"
        )

    return normalized