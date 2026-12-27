"""Pydantic response models for documentation and validation of core responses."""

from __future__ import annotations

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(examples=["ok"])
    version: str
    database: str = Field(description="Database connectivity status", examples=["ok"])
    assembly: str = Field(examples=["GRCh38"])
    time: str


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    detail: ErrorDetail
