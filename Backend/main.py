
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal

from prometheus_fastapi_instrumentator import Instrumentator
from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Deployment, Incident, IncidentEvent
from schemas import (
    DeploymentCreate,
    DeploymentResponse,
    IncidentCreate,
    IncidentEventResponse,
    IncidentResponse,
    IncidentUpdate,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create any database tables that do not already exist.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="CloudGuard API",
    description="Cloud deployment health and cost monitoring platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Instrumentator().instrument(app).expose(app)


# ---------------- AUDIT LOG HELPER ----------------

def add_incident_event(
    db: Session,
    incident_id: int,
    event_type: str,
    message: str,
    old_value: str | None = None,
    new_value: str | None = None,
):
    event = IncidentEvent(
        incident_id=incident_id,
        event_type=event_type,
        message=message,
        old_value=old_value,
        new_value=new_value,
        actor="system",
    )

    db.add(event)

    return event


# ---------------- GENERAL ENDPOINTS ----------------

@app.get("/")
def root():
    return {
        "project": "CloudGuard",
        "message": "CloudGuard API is running",
        "version": "1.0.0",
    }


@app.get("/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "healthy",
            "database": "connected",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed",
        )


# ---------------- DEPLOYMENT ENDPOINTS ----------------

@app.post(
    "/deployments",
    response_model=DeploymentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_deployment(
    deployment_data: DeploymentCreate,
    db: Session = Depends(get_db),
):
    deployment = Deployment(**deployment_data.model_dump())

    db.add(deployment)
    db.commit()
    db.refresh(deployment)

    return deployment


@app.get("/deployments", response_model=list[DeploymentResponse])
def list_deployments(
    environment: str | None = Query(default=None, max_length=50),
    status_filter: Literal["success", "failed", "in_progress"] | None = Query(
        default=None,
        alias="status",
    ),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(Deployment)

    if environment:
        query = query.filter(Deployment.environment == environment)

    if status_filter:
        query = query.filter(Deployment.status == status_filter)

    return (
        query.order_by(Deployment.created_at.desc(), Deployment.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@app.get(
    "/deployments/{deployment_id}",
    response_model=DeploymentResponse,
)
def get_deployment(
    deployment_id: int,
    db: Session = Depends(get_db),
):
    deployment = db.get(Deployment, deployment_id)

    if deployment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deployment not found",
        )

    return deployment


# ---------------- INCIDENT MANAGEMENT ENDPOINTS ----------------

@app.post(
    "/incidents",
    response_model=IncidentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_incident(
    incident_data: IncidentCreate,
    db: Session = Depends(get_db),
):
    incident = Incident(**incident_data.model_dump())

    db.add(incident)
    db.flush()

    add_incident_event(
        db=db,
        incident_id=incident.id,
        event_type="incident_created",
        message=f"Incident '{incident.title}' was created",
        new_value=incident.status,
    )

    db.commit()
    db.refresh(incident)

    return incident


@app.get("/incidents", response_model=list[IncidentResponse])
def list_incidents(
    incident_status: Literal[
        "open", "investigating", "resolved", "closed"
    ] | None = Query(default=None, alias="status"),
    severity: Literal["low", "medium", "high", "critical"] | None = None,
    service_name: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(Incident)

    if incident_status:
        query = query.filter(Incident.status == incident_status)

    if severity:
        query = query.filter(Incident.severity == severity)

    if service_name:
        query = query.filter(Incident.service_name == service_name)

    return (
        query.order_by(Incident.created_at.desc(), Incident.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@app.get(
    "/incidents/{incident_id}",
    response_model=IncidentResponse,
)
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found",
        )

    return incident


# ---------------- INCIDENT TIMELINE ENDPOINT ----------------

@app.get(
    "/incidents/{incident_id}/events",
    response_model=list[IncidentEventResponse],
)
def get_incident_events(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found",
        )

    return (
        db.query(IncidentEvent)
        .filter(IncidentEvent.incident_id == incident_id)
        .order_by(IncidentEvent.created_at.asc(), IncidentEvent.id.asc())
        .all()
    )


# ---------------- UPDATE INCIDENT ----------------

@app.patch(
    "/incidents/{incident_id}",
    response_model=IncidentResponse,
)
def update_incident(
    incident_id: int,
    incident_data: IncidentUpdate,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found",
        )

    updates = incident_data.model_dump(
        exclude_unset=True,
        exclude_none=True,
    )

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid fields provided for update",
        )

    new_status = updates.get("status")

    if new_status == "resolved":
        if incident.status != "resolved":
            incident.resolved_at = datetime.now(timezone.utc)

    elif new_status in ("open", "investigating"):
        incident.resolved_at = None

    for field, value in updates.items():
        old_value = getattr(incident, field)

        if old_value == value:
            continue

        setattr(incident, field, value)

        if field == "status":
            if value == "resolved":
                event_type = "incident_resolved"
                message = f"Incident '{incident.title}' was resolved"
            else:
                event_type = "status_changed"
                message = (
                    f"Incident status changed from "
                    f"'{old_value}' to '{value}'"
                )

        else:
            event_type = "field_updated"
            message = f"Incident {field} was updated"

        add_incident_event(
            db=db,
            incident_id=incident.id,
            event_type=event_type,
            message=message,
            old_value=str(old_value),
            new_value=str(value),
        )

    db.commit()
    db.refresh(incident)

    return incident


# ---------------- RESOLVE INCIDENT ----------------

@app.post(
    "/incidents/{incident_id}/resolve",
    response_model=IncidentResponse,
)
def resolve_incident(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found",
        )

    if incident.status == "closed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Closed incidents cannot be resolved again",
        )

    if incident.status != "resolved":
        old_status = incident.status

        incident.status = "resolved"
        incident.resolved_at = datetime.now(timezone.utc)

        add_incident_event(
            db=db,
            incident_id=incident.id,
            event_type="incident_resolved",
            message=f"Incident '{incident.title}' was resolved",
            old_value=old_status,
            new_value="resolved",
        )

        db.commit()
        db.refresh(incident)

    return incident


# ---------------- RECOVERY ATTEMPTS ----------------

@app.post(
    "/incidents/{incident_id}/recovery-attempts",
    response_model=IncidentResponse,
)
def record_recovery_attempt(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found",
        )

    if incident.status in ("resolved", "closed"):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot record recovery attempts for a resolved or closed incident",
        )

    old_attempts = incident.recovery_attempts
    incident.recovery_attempts += 1

    add_incident_event(
        db=db,
        incident_id=incident.id,
        event_type="recovery_attempted",
        message=(
            f"Recovery attempt #{incident.recovery_attempts} "
            f"was recorded for '{incident.title}'"
        ),
        old_value=str(old_attempts),
        new_value=str(incident.recovery_attempts),
    )

    db.commit()
    db.refresh(incident)

    return incident
