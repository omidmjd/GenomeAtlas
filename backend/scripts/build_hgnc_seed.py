"""Build a distributable SQLite seed containing the current HGNC gene catalog."""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, help="Output SQLite database path")
    args = parser.parse_args()

    output = Path(args.output).resolve()
    backend_root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(backend_root))
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        output.unlink()

    # Set the URL before importing the service: the SQLAlchemy engine is created
    # at module import time and must point at the distributable seed database.
    os.environ["DATABASE_URL"] = f"sqlite:///{output.as_posix()}"

    from app.services.reference_catalog import refresh_hgnc_catalog, get_hgnc_catalog_status
    from app.database import engine

    result = refresh_hgnc_catalog()
    status = get_hgnc_catalog_status()
    count = int(status.get("record_count") or 0)
    if count < 10000:
        raise RuntimeError(f"HGNC seed looks incomplete: only {count} records were imported.")
    # Ensure the distributable seed is self-contained (no required -wal/-shm sidecars).
    with engine.connect() as connection:
        connection.exec_driver_sql("PRAGMA wal_checkpoint(TRUNCATE)")
        connection.exec_driver_sql("PRAGMA journal_mode=DELETE")
    engine.dispose()

    print({
        "output": str(output),
        "records": count,
        "retrieved_at": result.get("retrieved_at"),
        "source": result.get("source_url"),
    })


if __name__ == "__main__":
    main()
