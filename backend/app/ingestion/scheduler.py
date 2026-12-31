"""Optional background scheduler for automated data updates (APScheduler, asyncio loop)."""

from __future__ import annotations

import asyncio
import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from ..config import get_settings
from ..database import SessionLocal
from ..services.genes import refresh_stale_genes
from ..services.reference_catalog import refresh_hgnc_catalog
from ..utils import log_refresh
from .reference import refresh_chromosome_genes, refresh_chromosomes

logger = logging.getLogger("genomeatlas.scheduler")
_scheduler: AsyncIOScheduler | None = None


async def _daily_stale_refresh() -> None:
    with SessionLocal() as db:
        try:
            result = await refresh_stale_genes(db, limit=50)
            log_refresh(db, "scheduled_stale_genes", "Multiple", "success", str(result), result.get("refreshed"), None)
        except Exception as exc:  # noqa: BLE001
            logger.exception("Scheduled stale gene refresh failed")
            log_refresh(db, "scheduled_stale_genes", "Multiple", "error", str(exc), None, None)


async def _weekly_reference_refresh() -> None:
    with SessionLocal() as db:
        try:
            await refresh_chromosomes(db)
            await refresh_chromosome_genes(db)
            await asyncio.to_thread(refresh_hgnc_catalog)
            log_refresh(db, "scheduled_reference_refresh", "Ensembl + UCSC", "success", "Weekly Ensembl/UCSC reference + HGNC gene catalog refresh completed", None, None)
        except Exception as exc:  # noqa: BLE001
            logger.exception("Scheduled reference refresh failed")
            log_refresh(db, "scheduled_reference_refresh", "Ensembl + UCSC", "error", str(exc), None, None)


def start_scheduler() -> AsyncIOScheduler | None:
    """Start the scheduler when ``SCHEDULER_ENABLED=true``."""
    global _scheduler
    settings = get_settings()
    if not settings.scheduler_enabled:
        return None
    if _scheduler is not None:
        return _scheduler
    scheduler = AsyncIOScheduler(timezone="UTC")
    scheduler.add_job(_daily_stale_refresh, "cron", hour=3, minute=15, id="daily_stale_refresh", replace_existing=True)
    scheduler.add_job(_weekly_reference_refresh, "cron", day_of_week="sun", hour=2, minute=30, id="weekly_reference_refresh", replace_existing=True)
    scheduler.start()
    _scheduler = scheduler
    logger.info("GenomeAtlas data-refresh scheduler started (daily stale cache + weekly reference refresh)")
    return scheduler


def stop_scheduler() -> None:
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
