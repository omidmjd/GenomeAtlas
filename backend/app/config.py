"""Application configuration (environment driven)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SQLITE_PATH = BACKEND_DIR / "data" / "genomeatlas.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "GenomeAtlas API"
    version: str = "0.1.0"
    assembly: str = "GRCh38"

    # Accepts either ``sqlite:///./data/genomeatlas.db`` (relative paths are
    # resolved against the backend directory) or a PostgreSQL URL such as
    # ``postgresql+psycopg://user:pass@host:5432/genomeatlas``.
    database_url: str = "sqlite:///./data/genomeatlas.db"

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001"

    ncbi_api_key: str = ""
    ncbi_email: str = "genomeatlas@example.org"
    ncbi_tool: str = "GenomeAtlas"

    scheduler_enabled: bool = False
    request_timeout: float = 30.0

    # Cache lifetimes (seconds)
    ttl_search: int = 3600
    ttl_gene: int = 7 * 86400
    ttl_variants: int = 86400
    ttl_diseases: int = 3 * 86400
    ttl_pathways: int = 7 * 86400
    ttl_therapeutics: int = 7 * 86400
    ttl_chromosomes: int = 30 * 86400

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def resolved_database_url(self) -> str:
        url = self.database_url
        if url.startswith("sqlite:///./"):
            relative = url.replace("sqlite:///./", "", 1)
            path = (BACKEND_DIR / relative).resolve()
            path.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{path.as_posix()}"
        if url.startswith("sqlite:////"):
            return url
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()
