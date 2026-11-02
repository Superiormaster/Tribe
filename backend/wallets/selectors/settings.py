from wallets.models import MonetizationSettings


def get_or_create_monetization_settings(user):
    """
    Return the user's monetization settings.

    If the user does not have settings yet, create them
    using the model defaults.
    """

    monetization_settings, _ = (
        MonetizationSettings.objects.get_or_create(
            user=user,
        )
    )

    return monetization_settings