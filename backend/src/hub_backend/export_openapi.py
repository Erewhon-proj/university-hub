"""Write the API contract to a file: `uv run python -m hub_backend.export_openapi`."""

import json
from pathlib import Path

from hub_backend.core.settings import Settings
from hub_backend.main import create_app

DEFAULT_OUTPUT = Path("openapi.json")


def export_openapi(output: Path = DEFAULT_OUTPUT) -> None:
    """Write the OpenAPI document with a stable format, so that diffs show only real changes."""
    # Default values instead of the environment: the contract must not depend on the machine.
    schema = create_app(Settings.model_construct()).openapi()
    text = json.dumps(schema, indent=2, ensure_ascii=False) + "\n"
    output.write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":  # pragma: no cover
    export_openapi()
