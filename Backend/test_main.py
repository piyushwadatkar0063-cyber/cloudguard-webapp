
import pytest
from fastapi.testclient import TestClient

from main import app


@pytest.fixture(scope="module")
def client():
    # Entering the context manager runs FastAPI's startup lifespan.
    with TestClient(app) as test_client:
        yield test_client


def test_root_endpoint(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["project"] == "CloudGuard"


def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
    assert response.json()["database"] == "connected"


def test_create_deployment(client):
    response = client.post(
        "/deployments",
        json={
            "application_name": "test-payment-service",
            "environment": "testing",
            "status": "success",
        },
    )

    assert response.status_code == 201

    data = response.json()
    assert data["application_name"] == "test-payment-service"
    assert data["environment"] == "testing"
    assert data["status"] == "success"
    assert "id" in data


def test_list_deployments(client):
    response = client.get("/deployments")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_filter_deployments_by_status(client):
    response = client.get("/deployments?status=success")

    assert response.status_code == 200
    assert all(
        deployment["status"] == "success"
        for deployment in response.json()
    )


def test_deployment_pagination(client):
    response = client.get("/deployments?limit=1&offset=0")

    assert response.status_code == 200
    assert len(response.json()) <= 1


def test_deployment_not_found(client):
    response = client.get("/deployments/999999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Deployment not found"


def test_invalid_deployment_status(client):
    response = client.post(
        "/deployments",
        json={
            "application_name": "invalid-status-service",
            "environment": "testing",
            "status": "unknown",
        },
    )

    assert response.status_code == 422


# ---------------- INCIDENT MANAGEMENT TESTS ----------------

def test_create_incident(client):
    response = client.post(
        "/incidents",
        json={
            "title": "Payment Service Failure",
            "description": "Payment service is not responding",
            "service_name": "payment-service",
            "severity": "high",
        },
    )

    assert response.status_code == 201

    data = response.json()
    assert data["title"] == "Payment Service Failure"
    assert data["service_name"] == "payment-service"
    assert data["severity"] == "high"
    assert data["status"] == "open"
    assert data["recovery_attempts"] == 0
    assert "id" in data


def test_list_incidents(client):
    response = client.get("/incidents")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_filter_incidents_by_severity(client):
    client.post(
        "/incidents",
        json={
            "title": "Critical API Failure",
            "description": "API is unavailable",
            "service_name": "api-service",
            "severity": "critical",
        },
    )

    response = client.get("/incidents?severity=critical")

    assert response.status_code == 200
    assert all(
        incident["severity"] == "critical"
        for incident in response.json()
    )


def test_get_incident(client):
    create_response = client.post(
        "/incidents",
        json={
            "title": "Database Connection Issue",
            "description": "Database connection is unstable",
            "service_name": "database",
            "severity": "medium",
        },
    )

    incident_id = create_response.json()["id"]

    response = client.get(f"/incidents/{incident_id}")

    assert response.status_code == 200
    assert response.json()["id"] == incident_id


def test_update_incident(client):
    create_response = client.post(
        "/incidents",
        json={
            "title": "Initial Incident",
            "description": "Initial incident description",
            "service_name": "auth-service",
            "severity": "low",
        },
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}",
        json={
            "severity": "high",
            "status": "investigating",
        },
    )

    assert response.status_code == 200
    assert response.json()["severity"] == "high"
    assert response.json()["status"] == "investigating"


def test_resolve_incident(client):
    create_response = client.post(
        "/incidents",
        json={
            "title": "Server Downtime",
            "description": "Application server became unavailable",
            "service_name": "web-server",
            "severity": "critical",
        },
    )

    incident_id = create_response.json()["id"]

    response = client.post(
        f"/incidents/{incident_id}/resolve"
    )

    assert response.status_code == 200
    assert response.json()["status"] == "resolved"
    assert response.json()["resolved_at"] is not None


def test_record_recovery_attempt(client):
    create_response = client.post(
        "/incidents",
        json={
            "title": "Service Recovery Test",
            "description": "Testing recovery attempt tracking",
            "service_name": "test-service",
            "severity": "medium",
        },
    )

    incident_id = create_response.json()["id"]

    response = client.post(
        f"/incidents/{incident_id}/recovery-attempts"
    )

    assert response.status_code == 200
    assert response.json()["recovery_attempts"] == 1


def test_incident_not_found(client):
    response = client.get("/incidents/999999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Incident not found"


def test_invalid_incident_severity(client):
    response = client.post(
        "/incidents",
        json={
            "title": "Invalid Severity Test",
            "description": "Testing invalid severity",
            "service_name": "test-service",
            "severity": "extreme",
        },
    )

    assert response.status_code == 422