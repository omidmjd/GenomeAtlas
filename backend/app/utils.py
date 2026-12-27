"""Small shared utilities (time handling, formatting, text helpers)."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def as_aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def iso(dt: datetime | None) -> str | None:
    aware = as_aware(dt)
    return aware.replace(microsecond=0).isoformat().replace("+00:00", "Z") if aware else None


def is_fresh(dt: datetime | None, ttl_seconds: int) -> bool:
    aware = as_aware(dt)
    if aware is None:
        return False
    return aware + timedelta(seconds=ttl_seconds) > utcnow()


def is_stale(dt: datetime | None, ttl_seconds: int) -> bool:
    return not is_fresh(dt, ttl_seconds)


def as_list(value: Any) -> list:
    if value is None:
        return []
    if isinstance(value, list):
        return value
    return [value]


def first_dict(value: Any) -> dict:
    if isinstance(value, dict):
        return value
    if isinstance(value, list):
        for item in value:
            if isinstance(item, dict):
                return item
    return {}


def normalize_name(name: str) -> str:
    """Case/punctuation-insensitive key used to merge disease names across sources."""
    text = unicodedata.normalize("NFKD", name or "").lower()
    text = re.sub(r"[^a-z0-9]+", " ", text).strip()
    return text


def slugify(text: str, max_len: int = 60) -> str:
    text = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode("ascii").lower()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text[:max_len].rstrip("-") or "entity"


def short_hash(text: str, length: int = 8) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:length]


def chunks(items: list, size: int):
    for i in range(0, len(items), size):
        yield items[i : i + size]


def log_refresh(db: Session, job: str, source: str | None, status: str, message: str | None, records: int | None, duration_ms: float | None) -> None:
    from .models import RefreshLog

    db.add(
        RefreshLog(
            job=job,
            source=source,
            status=status,
            message=(message or "")[:2000] or None,
            records=records,
            duration_ms=round(duration_ms, 1) if duration_ms is not None else None,
        )
    )
    db.commit()


def ilike_escape(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def count_like(db: Session, column, term: str) -> int:
    pattern = f"%{ilike_escape(term)}%"
    return db.query(func.count()).select_from(column.class_).filter(column.ilike(pattern, escape="\\")).scalar() or 0
