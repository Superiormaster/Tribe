import hashlib

from rest_framework.exceptions import AuthenticationFailed

from users.models import BoostSession


def get_boost_session_user(request):
    """
    Return the user associated with a valid Boost session.

    The raw token is hashed before querying the database.
    """

    raw_token = request.headers.get(
        "X-Boost-Session",
        "",
    ).strip()

    if not raw_token:
        raise AuthenticationFailed(
            "Boost session authentication is required."
        )

    token_hash = hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()

    session = (
        BoostSession.objects
        .select_related("user")
        .filter(token_hash=token_hash)
        .first()
    )

    if session is None or not session.is_valid():
        raise AuthenticationFailed(
            "Boost session is invalid or expired."
        )

    return session.user