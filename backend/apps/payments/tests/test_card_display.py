"""Saved cards show real details only: the gateway's placeholders read as unknown."""

from django.utils import timezone

from apps.payments.cards import card_json
from apps.payments.models import SavedCard


def card(**fields: object) -> dict[str, object]:
    return card_json(SavedCard(last4="4895", **fields))


def test_placeholders_from_the_gateway_are_not_shown_as_card_details() -> None:
    shown = card(
        network="Unknown", card_type="unknown", issuer="", expiry_month=1, expiry_year=2099
    )
    assert shown["network"] is None
    assert shown["card_type"] is None
    assert shown["issuer"] is None
    assert (shown["expiry_month"], shown["expiry_year"]) == (None, None)


def test_real_details_are_kept() -> None:
    year = timezone.now().year + 3
    shown = card(
        network="Visa", card_type="credit", issuer="HDFC", expiry_month=8, expiry_year=year
    )
    assert (shown["network"], shown["card_type"], shown["issuer"]) == ("Visa", "credit", "HDFC")
    assert (shown["expiry_month"], shown["expiry_year"]) == (8, year)
    assert card(expiry_month=13, expiry_year=year)["expiry_month"] is None  # not a month
