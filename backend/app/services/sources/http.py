"""Shared async HTTP client with per-source rate limiting, retries and provenance."""

from __future__ import annotations

import asyncio
import time
from typing import Any

import httpx

from ...config import get_settings


class SourceError(Exception):
    """Raised when an upstream scientific source cannot be reached or returns invalid data."""

    def __init__(self, source: str, message: str, url: str | None = None, status: int | None = None):
        super().__init__(message)
        self.source = source
        self.message = message
        self.url = url
        self.status = status


def utcnow_iso() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def provenance(source: str, url: str | None, retrieved_at: str | None = None, note: str | None = None) -> dict:
    item: dict[str, Any] = {"source": source, "url": url, "retrieved_at": retrieved_at or utcnow_iso()}
    if note:
        item["note"] = note
    return item


class SourceClient:
    """Small wrapper around ``httpx.AsyncClient`` tuned for public scientific APIs."""

    def __init__(
        self,
        name: str,
        base_url: str,
        *,
        min_interval: float = 0.0,
        timeout: float | None = None,
        max_retries: int = 2,
        backoff_base: float = 1.2,
        headers: dict[str, str] | None = None,
    ) -> None:
        settings = get_settings()
        self.name = name
        self.base_url = base_url.rstrip("/")
        self.min_interval = min_interval
        self.timeout = timeout or settings.request_timeout
        self.max_retries = max_retries
        self.backoff_base = backoff_base
        self._lock = asyncio.Lock()
        self._last_request = 0.0
        merged_headers = {
            "User-Agent": f"GenomeAtlas/{settings.version} (academic genomics knowledge platform)",
            "Accept": "application/json",
        }
        if headers:
            merged_headers.update(headers)
        self._client = httpx.AsyncClient(
            headers=merged_headers,
            timeout=httpx.Timeout(self.timeout, connect=10.0),
            follow_redirects=True,
        )

    def _full_url(self, path_or_url: str) -> str:
        if path_or_url.startswith("http://") or path_or_url.startswith("https://"):
            return path_or_url
        return f"{self.base_url}/{path_or_url.lstrip('/')}"

    async def _pace(self) -> None:
        if self.min_interval <= 0:
            return
        async with self._lock:
            wait = self.min_interval - (time.monotonic() - self._last_request)
            if wait > 0:
                await asyncio.sleep(wait)
            self._last_request = time.monotonic()

    async def get(
        self,
        path_or_url: str,
        *,
        params: dict[str, Any] | None = None,
        timeout: float | None = None,
        expect: str = "json",
    ) -> Any:
        url = self._full_url(path_or_url)
        last_error: str = "unknown error"
        last_status: int | None = None
        attempts = self.max_retries + 1
        for attempt in range(attempts):
            await self._pace()
            try:
                response = await self._client.get(url, params=params, timeout=timeout or self.timeout)
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_error = f"{type(exc).__name__}: {exc}" if str(exc) else type(exc).__name__
                last_status = None
            else:
                if response.status_code in (429, 500, 502, 503, 504):
                    last_error = f"upstream returned HTTP {response.status_code}"
                    last_status = response.status_code
                    retry_after = response.headers.get("retry-after")
                    if retry_after and retry_after.isdigit():
                        await asyncio.sleep(min(float(retry_after), 10.0))
                elif response.status_code >= 400:
                    snippet = response.text[:200].replace("\n", " ")
                    raise SourceError(self.name, f"HTTP {response.status_code}: {snippet}", url, response.status_code)
                else:
                    if expect == "text":
                        return response.text
                    try:
                        return response.json()
                    except ValueError as exc:
                        raise SourceError(self.name, f"Invalid JSON response: {exc}", url, response.status_code) from exc
            if attempt < attempts - 1:
                await asyncio.sleep(self.backoff_base * (2**attempt))
        raise SourceError(self.name, last_error, url, last_status)

    async def aclose(self) -> None:
        await self._client.aclose()
