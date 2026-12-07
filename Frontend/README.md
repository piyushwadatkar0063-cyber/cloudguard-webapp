# CloudGuard Frontend

React + Vite interface for the CloudGuard cloud operations workspace.

## Included screens
- Overview: API-backed deployment and incident snapshot, API/database health, recent activity, and links to the configured monitoring tools.
- Deployments: searchable and filterable deployment records.
- Incidents: create, inspect, investigate, and resolve incidents.

## Local development

```powershell
node "C:\Users\Piyush\AppData\Local\Programs\nodejs\node_modules\npm\bin\npm-cli.js" install
node "C:\Users\Piyush\AppData\Local\Programs\nodejs\node_modules\npm\bin\npm-cli.js" run dev
```

The interface expects the API at `http://localhost:8000` by default. Set `VITE_API_URL` in a local, uncommitted `.env` file to use a different API address.

## Production build

```powershell
node "C:\Users\Piyush\AppData\Local\Programs\nodejs\node_modules\npm\bin\npm-cli.js" run build
```

No additional frontend dependencies are required by the redesigned interface.
