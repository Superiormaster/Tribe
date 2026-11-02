import logging
from decimal import Decimal, InvalidOperation

from django.core.management.base import BaseCommand, CommandError

from wallets.services.flutterwave_payouts import (
  FlutterwavePayoutError,
  get_flutterwave_transfer_fee,
)

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = (
      "Test Flutterwave transfer-fee quotations without "
      "creating a payout or submitting a transfer."
    )
    
    def add_arguments(self, parser):
        parser.add_argument(
            "--amount",
            type=str,
            default="5000",
            help="Transfer amount to use for the fee quotation.",
        )
    
        parser.add_argument(
            "--currency",
            type=str,
            default="NGN",
            help="Payout currency, such as NGN.",
        )
    
    def handle(self, *args, **options):
        try:
            amount = Decimal(options["amount"])
        except (InvalidOperation, TypeError, ValueError) as exc:
            raise CommandError("Invalid amount.") from exc
    
        currency = options["currency"].strip().upper()
    
        if not amount.is_finite() or amount <= 0:
            raise CommandError(
                "Amount must be a positive number."
            )
    
        self.stdout.write(
            self.style.WARNING(
                "Requesting a Flutterwave fee quotation only."
            )
        )
    
        self.stdout.write(f"Amount: {amount}")
        self.stdout.write(f"Currency: {currency}")
    
        try:
            quote = get_flutterwave_transfer_fee(
                amount=amount,
                currency=currency,
            )
        except FlutterwavePayoutError as exc:
            logger.warning(
                "Flutterwave fee quotation failed: %s",
                exc,
                exc_info=True,
            )
            raise CommandError(
                f"Fee quotation failed: {exc}"
            ) from exc
    
        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "Flutterwave returned a fee quotation."
            )
        )
    
        self.stdout.write(
            f"Returned fee: {quote['fee']}"
        )
        self.stdout.write(
            f"Fee currency: {quote['currency']}"
        )
    
        self.stdout.write("Raw provider response:")
    
        self.stdout.write(
            str(quote["raw"])
        )
    
        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                "No payout was created by this command. "
                "It did not call the transfer-submission function."
            )
        )