"""Domain-level exceptions mapped to HTTP responses in the API layer."""

from __future__ import annotations


class NotFoundError(Exception):
    def __init__(self, message: str, *, entity: str | None = None, identifier: str | None = None):
        super().__init__(message)
        self.message = message
        self.entity = entity
        self.identifier = identifier


class UpstreamUnavailableError(Exception):
    """Raised when a required upstream source is down and no cached fallback exists."""

    def __init__(self, source: str, message: str):
        super().__init__(message)
        self.source = source
        self.message = message


class BadRequestError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message
