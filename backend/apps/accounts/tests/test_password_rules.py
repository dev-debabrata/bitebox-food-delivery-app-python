"""New passwords: length, a letter and a number, and not a well-known password."""

import pytest
from rest_framework import serializers

from apps.accounts.serializers import NewPasswordField


@pytest.mark.parametrize(
    ("password", "message"),
    [
        ("Short1", "Password must be at least 8 characters"),
        ("12345678", "Password must contain a letter"),
        ("NoDigitsHere", "Password must contain a number"),
        ("Password1", "This password is too common."),
        ("Welcome1", "This password is too common."),
    ],
)
def test_weak_passwords_are_refused(password: str, message: str) -> None:
    with pytest.raises(serializers.ValidationError) as refused:
        NewPasswordField().run_validation(password)
    assert refused.value.detail == [message]


def test_a_reasonable_password_is_accepted() -> None:
    assert NewPasswordField().run_validation("Fern-lane-42") == "Fern-lane-42"
