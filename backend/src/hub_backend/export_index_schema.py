"""Write the JSON Schema of the index: `uv run python -m hub_backend.export_index_schema`."""

import json
from pathlib import Path

from hub_backend.models.index import UniversityFile

DEFAULT_OUTPUT = Path("../index/schema.json")


def export_index_schema(output: Path = DEFAULT_OUTPUT) -> None:
    """Write the schema that editors use to complete and check a university file."""
    schema = UniversityFile.model_json_schema(by_alias=True)
    text = json.dumps(schema, indent=2, ensure_ascii=False) + "\n"
    output.write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":  # pragma: no cover
    export_index_schema()
