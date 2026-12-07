import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import StatCard from "../components/StatCard";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function Overview({ apiState, databaseState, healthCheckedAt }) {
  const [deployments, setDeployments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [deploymentResponse, incidentResponse] = await Promise.all([
        fetch(`${API_URL}/deployments?limit=100`),
        fetch(`${API_URL}/incidents?limit=100`),
      ]);
      if (!deploymentResponse.ok) throw new Error("Could not load deployment records.");
      if (!incidentResponse.ok) throw new Error("Could not load incident records.");
      const [deploymentData, incidentData] = await Promise.all([deploymentResponse.json(), incidentResponse.json()]);
      setDeployments(Array.isArray(deploymentData) ? deploymentData : []);
      setIncidents(Array.isArray(incidentData) ? incidentData : []);
    } catch (err) {
      setError(err.message || "Unable to load the workspace overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOverview(); }, [loadOverview]);

  const deploymentCounts = useMemo(() => ({
    success: deployments.filter((item) => item.status === "success").length,
    failed: deployments.filter((item) => item.status === "failed").length,
    inProgress: deployments.filter((item) => item.status === "in_progress").length,
  }), [deployments]);

  const incidentCounts = useMemo(() => ({
    open: incidents.filter((item) => item.status === "open").length,
    investigating: incidents.filter((item) => item.status === "investigating").length,
    critical: incidents.filter((item) => item.severity === "critical" && !["resolved", "closed"].includes(item.status)).length,
  }), [incidents]);

  const activity = useMemo(() => [
    ...deployments.map((item) => ({ id: `deployment-${item.id}`, type: "deployment", title: item.application_name, detail: `${item.environment} · ${String(item.status).replaceAll("_", " ")}`, date: item.created_at, status: item.status })),
    ...incidents.map((item) => ({ id: `incident-${item.id}`, type: "incident", title: item.title, detail: `${item.service_name} · ${item.severity} severity`, date: item.created_at, status: item.status })),
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 6), [deployments, incidents]);

  const deploymentTotal = deploymentCounts.success + deploymentCounts.failed + deploymentCounts.inProgress;
  const deploymentPercent = (value) => deploymentTotal ? Math.round((value / deploymentTotal) * 100) : 0;

  return (
    <div className="page-container">
      <section className="page-heading-row">
        <div><div className="eyebrow">CLOUD OPERATIONS</div><h1>Overview</h1><p className="page-description">A live snapshot of your deployment activity and incident health.</p></div>
        <button className="button button-secondary" onClick={loadOverview} disabled={loading}><Icon name="refresh" size={16} />{loading ? "Refreshing" : "Refresh data"}</button>
      </section>

      <section className="welcome-banner">
        <div className="welcome-copy"><span className="welcome-kicker"><Icon name="shield" size={14} /> CLOUDGUARD WORKSPACE</span><h2>Stay ahead of service interruptions.</h2><p>Monitor recorded deployments, track incidents, and keep an eye on your monitoring stack from one place.</p></div>
        <div className="welcome-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-core"><Icon name="shield" size={42} strokeWidth={1.5} /></div><span className="orbit-dot dot-one" /><span className="orbit-dot dot-two" /><span className="orbit-dot dot-three" /></div>
      </section>

      {error && <div className="inline-alert alert-error"><Icon name="alert" size={17} /><span>{error}</span><button className="text-button" onClick={loadOverview}>Try again</button></div>}

      <div className="section-title-row"><div><h2>Workspace snapshot</h2><p>Counts are calculated from the latest records returned by the API (up to 100 per module).</p></div><span className="data-chip"><span className="data-chip-dot" /> API data</span></div>
      <section className="stats-grid">
        <StatCard label="Deployments" value={deployments.length} note="Latest records loaded" icon="layers" tone="blue" loading={loading} />
        <StatCard label="Successful deployments" value={deploymentCounts.success} note="Recorded as successful" icon="checkCircle" tone="green" loading={loading} />
        <StatCard label="Open incidents" value={incidentCounts.open} note="Awaiting investigation" icon="alert" tone="amber" loading={loading} />
        <StatCard label="Critical incidents" value={incidentCounts.critical} note="Unresolved critical severity" icon="zap" tone="red" loading={loading} />
      </section>

      <div className="overview-grid">
        <section className="panel deployment-health-panel">
          <div className="panel-heading"><div><h2>Deployment outcomes</h2><p>Distribution across loaded deployment records</p></div><Link to="/deployments" className="panel-link">View deployments <Icon name="arrowRight" size={15} /></Link></div>
          {loading ? <div className="skeleton-line" /> : deploymentTotal === 0 ? <div className="panel-empty">No deployment records have been returned yet.</div> : <>
            <div className="outcome-total"><strong>{deploymentTotal}</strong><span>recorded deployments</span></div>
            <div className="stacked-meter" role="img" aria-label={`${deploymentCounts.success} successful, ${deploymentCounts.failed} failed, ${deploymentCounts.inProgress} in progress`}>{deploymentCounts.success > 0 && <span className="meter-success" style={{ width: `${deploymentPercent(deploymentCounts.success)}%` }} />}{deploymentCounts.failed > 0 && <span className="meter-failed" style={{ width: `${deploymentPercent(deploymentCounts.failed)}%` }} />}{deploymentCounts.inProgress > 0 && <span className="meter-progress" style={{ width: `${deploymentPercent(deploymentCounts.inProgress)}%` }} />}</div>
            <div className="legend-grid"><div><span className="legend-dot success-dot" />Successful <strong>{deploymentCounts.success}</strong></div><div><span className="legend-dot failed-dot" />Failed <strong>{deploymentCounts.failed}</strong></div><div><span className="legend-dot progress-dot" />In progress <strong>{deploymentCounts.inProgress}</strong></div></div>
          </>}
        </section>

        <section className="panel monitoring-panel">
          <div className="panel-heading"><div><h2>Monitoring services</h2><p>Connection status from the API health endpoint</p></div><span className="panel-heading-icon"><Icon name="activity" size={17} /></span></div>
          <div className="service-status-row"><span className="service-icon"><Icon name="server" /></span><div className="service-copy"><strong>CloudGuard API</strong><span>FastAPI service</span></div><span className={`service-state state-${apiState}`}>{apiState === "online" ? "Operational" : apiState === "checking" ? "Checking" : "Unavailable"}</span></div>
          <div className="service-status-row"><span className="service-icon"><Icon name="database" /></span><div className="service-copy"><strong>PostgreSQL</strong><span>Database connection</span></div><span className={`service-state state-${databaseState}`}>{databaseState === "online" ? "Connected" : databaseState === "checking" ? "Checking" : "Unavailable"}</span></div>
          <div className="monitoring-links"><a href="http://localhost:3000" target="_blank" rel="noreferrer">Open Grafana <Icon name="external" size={14} /></a><a href="http://localhost:9090" target="_blank" rel="noreferrer">Open Prometheus <Icon name="external" size={14} /></a></div>
          <p className="health-check-time">{healthCheckedAt ? `Last health check ${healthCheckedAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}` : "Waiting for health check"}</p>
        </section>
      </div>

      <section className="panel activity-panel">
        <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest deployment and incident records</p></div><Link to="/incidents" className="panel-link">Incident center <Icon name="arrowRight" size={15} /></Link></div>
        {loading ? <div className="activity-loading">Loading recent records…</div> : activity.length === 0 ? <div className="panel-empty">No activity is available yet. New records will appear here.</div> : <div className="activity-list">{activity.map((item) => <div className="activity-row" key={item.id}><span className={`activity-icon ${item.type}`}><Icon name={item.type === "incident" ? "alert" : "layers"} size={16} /></span><div className="activity-copy"><strong>{item.title}</strong><span>{item.detail}</span></div><span className="activity-time">{formatDate(item.date)}</span><span className={`activity-status ${String(item.status).replaceAll("_", "-")}`}>{String(item.status).replaceAll("_", " ")}</span></div>)}</div>}
      </section>

      <div className="overview-bottom-note"><Icon name="info" size={15} /><span>CloudGuard currently displays records stored in its local database. Live AWS inventory, cloud cost ingestion, and deployment execution are not connected in this build.</span></div>
    </div>
  );
}

export default Overview;
