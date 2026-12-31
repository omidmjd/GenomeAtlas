"""Frozen desktop entry point for the GenomeAtlas FastAPI service."""
from __future__ import annotations
import argparse
import uvicorn

def main() -> None:
    parser = argparse.ArgumentParser(description="GenomeAtlas local API")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    uvicorn.run("app.main:app", host=args.host, port=args.port, log_level="info", workers=1)

if __name__ == "__main__":
    main()
