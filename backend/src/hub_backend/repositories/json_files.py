"""Strict reading of the JSON files written by hand, and the description of their errors."""

import json
from pathlib import Path

from pydantic import ValidationError


def read_json(file: Path) -> object:
    """Parse a JSON file. Raises ValueError for broken JSON or a key repeated in an object."""
    return json.loads(file.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)


def unique_keys(pairs: list[tuple[str, object]]) -> dict[str, object]:
    """Build a JSON object, refusing a repeated key instead of keeping only its last value."""
    result: dict[str, object] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"'{key}' is repeated in the same object")
        result[key] = value
    return result


def describe(file: Path, error: ValidationError) -> list[str]:
    """Turn each Pydantic error into `<file>: <field>: <message>`."""
    problems: list[str] = []
    for detail in error.errors():
        # Rules about a whole object have no field.
        field = ".".join(str(part) for part in detail["loc"])
        message = detail["msg"].removeprefix("Value error, ")
        problems.append(": ".join(part for part in (file.name, field, message) if part))
    return problems
