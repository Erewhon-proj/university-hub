"""Errors shared by the layers of the backend."""


class SourceError(Exception):
    """An external site did not give usable data: it is down, or its page has changed."""


class NotCollectedError(Exception):
    """The data asked for exists at its source, but the backend has not collected it yet."""
