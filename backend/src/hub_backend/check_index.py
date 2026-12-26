"""Check every file of the index: `uv run python -m hub_backend.check_index`."""

import sys
from pathlib import Path

from hub_backend.core.settings import Settings
from hub_backend.repositories.index_files import InvalidIndexError, load_index


def check_index(folder: Path | None = None) -> int:
    """Print the result and return the exit code: 0 if the index is valid, 1 otherwise.

    Without a folder it checks the one the server would read.
    """
    try:
        universities = load_index(folder or Settings().index_folder)
    except InvalidIndexError as error:
        print(error, file=sys.stderr)
        return 1
    print(f"Valid universities: {len(universities)}")
    return 0


if __name__ == "__main__":  # pragma: no cover
    sys.exit(check_index())
