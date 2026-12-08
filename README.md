# CloudGuard – Cloud Deployment Health and Cost Monitoring Platform

CloudGuard is a full-stack cloud monitoring platform designed to manage deployment records, monitor application health, track incidents, and visualize system metrics through an integrated monitoring dashboard.

The project demonstrates how modern DevOps tools and technologies can be combined to build, containerize, monitor, and test a cloud-oriented application.

## Features

- **Overview Dashboard:** Provides a centralized view of deployment and incident information.
- **Deployment Management:** Maintains and displays deployment records.
- **Incident Management:** Tracks incidents, their status, and related event information.
- **Health Monitoring:** Provides backend health checks and database connectivity status.
- **Metrics Monitoring:** Exposes application metrics using Prometheus.
- **Visualization:** Uses Grafana dashboards to visualize monitoring data.
- **Alerting:** Configures Grafana email notifications for monitoring alerts.
- **Database Management:** Stores deployment, incident, and incident event records in PostgreSQL.
- **Containerization:** Runs application services using Docker and Docker Compose.
- **Automated Testing:** Uses Pytest for backend testing.
- **CI/CD and Security:** Uses GitHub Actions for automated checks, Docker image building, and Trivy vulnerability scanning.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL 16, SQLAlchemy |
| Containerization | Docker, Docker Compose |
| Monitoring | Prometheus |
| Visualization | Grafana |
| Testing | Pytest, HTTPX |
| CI/CD | GitHub Actions |
| Security Scanning | Trivy |
| Version Control | Git, GitHub |

## System Architecture

CloudGuard follows a frontend-backend architecture with a centralized database and monitoring services.

1. The React frontend provides the user interface.
2. The FastAPI backend handles application operations and health checks.
3. PostgreSQL stores application records.
4. Prometheus collects application metrics.
5. Grafana visualizes monitoring metrics and supports alert notifications.
6. Docker Compose manages the application services.
7. GitHub Actions automates testing and build-related checks.

## Project Structure

```text
CloudGuard-WebApp/
│
├── Backend/
│   ├── database.py
│   ├── init_db.py
│   ├── main.py
│   ├── models.py
│   ├── schemas.py
│   ├── test_main.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── prometheus/
│   └── prometheus.yml
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Prerequisites

Install the following before running the project:

- Python 3.12 or later
- Node.js and npm
- Docker Desktop
- Git

Docker Desktop must be running before starting the containerized services.

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/piyushwadatkar0063-cyber/cloudguard-webapp.git
cd cloudguard-webapp
```

### 2. Configure environment variables

Create your local environment file from the example:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure your own values:

```env
POST
