"""Errors shared by the layers of the backend."""


class SourceError(Exception):
    """An external site did not give usable data: it is down, or its page has changed."""
