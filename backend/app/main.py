"""FastAPI application entry point."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import __version__
from .api.v1 import router as v1_router
from .config import get_settings
from .database import init_db
from .ingestion.scheduler import start_scheduler, stop_scheduler
from .services.errors import BadRequestError, NotFoundError, UpstreamUnavailableError
from .services.reference_catalog import merge_hgnc_seed
from .services.sources.http import SourceError

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s - %(message)s")
logger = logging.getLogger("genomeatlas")


def _error(status_code: int, code: str, message: str, **extra) -> JSONResponse:
    detail = {"code": code, "message": message}
    detail.update({k: v for k, v in extra.items() if v is not None})
    return JSONResponse(status_code=status_code, content={"detail": detail})


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    seed_path = os.getenv("HGNC_SEED_DATABASE_PATH")
    if seed_path:
        seed_status = merge_hgnc_seed(seed_path)
        logger.info("Offline HGNC catalog ready: %s records", seed_status["record_count"])
    scheduler = start_scheduler()
    if scheduler is not None:
        app.state.scheduler = scheduler
    logger.info("GenomeAtlas API v%s ready", __version__)
    try:
        yield
    finally:
        stop_scheduler()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="GenomeAtlas API",
        version=__version__,
        description=(
            "Interactive human genomics knowledge platform API. Integrates MyGene.info, Ensembl, UniProtKB, "
            "NCBI ClinVar, Reactome, ChEMBL and UCSC hg38 reference data with local caching and provenance. "
            "For research and education only — not a medical device and not for individual diagnosis."
        ),
        lifespan=lifespan,
        contact={"name": "GenomeAtlas"},
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def add_version_header(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-GenomeAtlas-Version"] = __version__
        return response

    @app.exception_handler(NotFoundError)
    async def not_found_handler(_request: Request, exc: NotFoundError):
        return _error(404, "not_found", exc.message, entity=exc.entity, identifier=exc.identifier)

    @app.exception_handler(BadRequestError)
    async def bad_request_handler(_request: Request, exc: BadRequestError):
        return _error(400, "bad_request", exc.message)

    @app.exception_handler(UpstreamUnavailableError)
    async def upstream_handler(_request: Request, exc: UpstreamUnavailableError):
        return _error(503, "upstream_unavailable", exc.message, source=exc.source)

    @app.exception_handler(SourceError)
    async def source_error_handler(_request: Request, exc: SourceError):
        return _error(503, "upstream_error", exc.message, source=exc.source)

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_request: Request, exc: RequestValidationError):
        errors = exc.errors()
        first = errors[0] if errors else {}
        location = ".".join(str(p) for p in first.get("loc", []) if p != "query")
        message = f"{location}: {first.get('msg', 'Invalid request')}" if location else first.get("msg", "Invalid request")
        return _error(422, "validation_error", message)

    @app.exception_handler(Exception)
    async def unhandled_handler(_request: Request, exc: Exception):
        logger.exception("Unhandled error: %s", exc)
        return _error(500, "internal_error", "An unexpected server error occurred. Please try again.")

    app.include_router(v1_router)

    @app.get("/", include_in_schema=False)
    async def root():
        return {
            "name": "GenomeAtlas API",
            "version": __version__,
            "docs": "/docs",
            "health": "/api/v1/health",
        }

    return app


app = create_app()
