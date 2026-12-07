
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# ---------------- DEPLOYMENT SCHEMAS ----------------

class DeploymentCreate(BaseModel):
    application_name: str = Field(min_length=1, max_length=100)
    environment: str = Field(min_length=1, max_length=50)
    status: Literal["success", "failed", "in_progress"]


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_name: str
    environment: str
    status: str
    created_at: datetime


# ---------------- INCIDENT SCHEMAS ----------------

class IncidentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5)
    service_name: str = Field(min_length=1, max_length=100)
    severity: Literal["low", "medium", "high", "critical"] = "medium"


class IncidentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=150)
    description: str | None = Field(default=None, min_length=5)
    severity: Literal["low", "medium", "high", "critical"] | None = None
    status: Literal["open", "investigating", "resolved", "closed"] | None = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    service_name: str
    severity: str
    status: str
    started_at: datetime
    resolved_at: datetime | None
    recovery_attempts: int
    created_at: datetime
    updated_at: datetime


# ---------------- INCIDENT EVENT SCHEMAS ----------------

class IncidentEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    event_type: str
    message: str
    old_value: str | None
    new_value: str | None
    actor: str
    created_at: datetime
