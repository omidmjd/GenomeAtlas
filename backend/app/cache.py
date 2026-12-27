"""Write-through cache helpers backed by the ``api_cache`` table."""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy.orm import Session

from .models import ApiCache


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def cache_get(db: Session, key: str) -> tuple[Any, datetime, str | None] | None:
    """Return ``(payload, fetched_at, url)`` if a non-expired entry exists."""
    row = db.get(ApiCache, key)
    if row is None:
        return None
    expires = _aware(row.expires_at)
    if expires is not None and expires <= _utcnow():
        return None
    return row.payload, _aware(row.fetched_at) or _utcnow(), row.url


def cache_set(
    db: Session,
    key: str,
    payload: Any,
    ttl_seconds: int,
    source: str,
    url: str | None = None,
) -> datetime:
    now = _utcnow()
    row = db.get(ApiCache, key)
    # Round-trip through JSON so we always store plain serialisable structures.
    plain = json.loads(json.dumps(payload, default=str))
    if row is None:
        row = ApiCache(key=key, source=source, payload=plain, fetched_at=now, expires_at=now + timedelta(seconds=ttl_seconds), url=url)
        db.add(row)
    else:
        row.payload = plain
        row.fetched_at = now
        row.expires_at = now + timedelta(seconds=ttl_seconds)
        row.source = source
        row.url = url
    db.commit()
    return now


def cache_invalidate_prefix(db: Session, prefix: str) -> int:
    rows = db.query(ApiCache).filter(ApiCache.key.like(f"{prefix}%")).all()
    for row in rows:
        db.delete(row)
    db.commit()
    return len(rows)


def iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    aware = _aware(dt)
    return aware.isoformat().replace("+00:00", "Z") if aware else None
