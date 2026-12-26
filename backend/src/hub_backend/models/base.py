"""Base class of every model that crosses the HTTP API."""

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    """Uses snake_case in Python and camelCase in JSON."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        # Answers always contain the fields with a default, and the contract must say so.
        json_schema_serialization_defaults_required=True,
    )
