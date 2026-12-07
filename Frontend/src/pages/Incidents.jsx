import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon";
import StatCard from "../components/StatCard";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const emptyIncident = { title: "", description: "", service_name: "", severity: "medium" };

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function titleCase(value = "") {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function IncidentModal({ incident, loading, error, onClose }) {
  if (!incident && !loading && !error) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card detail-modal" role="dialog" aria-modal="true" aria-labelledby="incident-detail-title">
        <div className="modal-heading"><div><span className="modal-eyebrow">INCIDENT RECORD</span><h2 id="incident-detail-title">Incident details</h2><p>Review the information stored for this incident.</p></div><button className="icon-button modal-close" onClick={onClose} aria-label="Close incident details"><Icon name="close" /></button></div>
        {loading ? <div className="loading-state"><span className="loading-spinner" />Loading incident details…</div> : error ? <div className="inline-alert alert-error"><Icon name="alert" />{error}</div> : incident && <>
          <div className="detail-title-row"><div><span className="detail-id">INCIDENT #{incident.id}</span><h3>{incident.title}</h3></div><span className={`status-badge status-${incident.status}`}><span className="badge-dot" />{titleCase(incident.status)}</span></div>
          <div className="detail-meta-grid"><div><span>Service</span><strong>{incident.service_name}</strong></div><div><span>Severity</span><strong><span className={`severity-text severity-${incident.severity}`}>{titleCase(incident.severity)}</span></strong></div><div><span>Recovery attempts</span><strong>{incident.recovery_attempts ?? 0}</strong></div><div><span>Created</span><strong>{formatDate(incident.created_at)}</strong></div><div><span>Started</span><strong>{formatDate(incident.started_at)}</strong></div><div><span>Resolved</span><strong>{formatDate(incident.resolved_at)}</strong></div></div>
          <div className="detail-description"><span>Description</span><p>{incident.description || "No description was provided."}</p></div>
          <div className="detail-footer"><span>Last updated {formatDate(incident.updated_at)}</span><button className="button button-secondary" onClick={onClose}>Close</button></div>
        </>}
      </section>
    </div>
  );
}

function CreateIncidentModal({ value, setValue, creating, error, onClose, onSubmit }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !creating) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-incident-title">
        <div className="modal-heading"><div><span className="modal-eyebrow">INCIDENT MANAGEMENT</span><h2 id="create-incident-title">Create incident</h2><p>Add a new service issue to the incident register.</p></div><button className="icon-button modal-close" onClick={onClose} disabled={creating} aria-label="Close create incident form"><Icon name="close" /></button></div>
        <form className="modal-form" onSubmit={onSubmit}>
          <label className="form-field"><span>Incident title <b>*</b></span><input autoFocus minLength={3} maxLength={150} required placeholder="e.g. Payment service unavailable" value={value.title} onChange={(event) => setValue((current) => ({ ...current, title: event.target.value }))} /></label>
          <label className="form-field"><span>Service name <b>*</b></span><input maxLength={100} required placeholder="e.g. payment-service" value={value.service_name} onChange={(event) => setValue((current) => ({ ...current, service_name: event.target.value }))} /></label>
          <label className="form-field"><span>Description <b>*</b></span><textarea minLength={5} required rows={4} placeholder="Describe the impact and what happened…" value={value.description} onChange={(event) => setValue((current) => ({ ...current, description: event.target.value }))} /></label>
          <label className="form-field"><span>Severity</span><select value={value.severity} onChange={(event) => setValue((current) => ({ ...current, severity: event.target.value }))}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
          {error && <div className="inline-alert alert-error"><Icon name="alert" size={16} />{error}</div>}
          <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={creating}>Cancel</button><button type="submit" className="button button-primary" disabled={creating}><Icon name="plus" size={16} />{creating ? "Creating…" : "Create incident"}</button></div>
        </form>
      </section>
    </div>
  );
}

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [newIncident, setNewIncident] = useState(emptyIncident);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/incidents?limit=100`);
      if (!response.ok) throw new Error("Failed to fetch incidents.");
      const data = await response.json();
      setIncidents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to connect to the API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);

  async function createIncident(event) {
    event.preventDefault();
    setCreating(true);
    setCreateError("");
    try {
      const response = await fetch(`${API_URL}/incidents`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newIncident) });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || "Failed to create incident.");
      }
      setShowCreateModal(false);
      setNewIncident(emptyIncident);
      await fetchIncidents();
    } catch (err) {
      setCreateError(err.message || "Something went wrong while creating the incident.");
    } finally {
      setCreating(false);
    }
  }

  async function updateIncidentStatus(incidentId, newStatus) {
    setUpdatingId(incidentId);
    setError("");
    try {
      const response = await fetch(`${API_URL}/incidents/${incidentId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || "Failed to update incident status.");
      }
      await fetchIncidents();
    } catch (err) {
      setError(err.message || "Unable to update incident.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function resolveIncident(incidentId) {
    if (!window.confirm("Resolve this incident?")) return;
    setUpdatingId(incidentId);
    setError("");
    try {
      const response = await fetch(`${API_URL}/incidents/${incidentId}/resolve`, { method: "POST" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || "Failed to resolve incident.");
      }
      await fetchIncidents();
      if (selectedIncident?.id === incidentId) await openIncidentDetails(incidentId);
    } catch (err) {
      setError(err.message || "Unable to resolve incident.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function openIncidentDetails(incidentId) {
    setSelectedIncident(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const response = await fetch(`${API_URL}/incidents/${incidentId}`);
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || "Could not load incident details.");
      }
      setSelectedIncident(await response.json());
    } catch (err) {
      setDetailError(err.message || "Unable to load incident details.");
    } finally {
      setDetailLoading(false);
    }
  }

  const filteredIncidents = useMemo(() => incidents.filter((incident) => {
    const searchText = search.toLowerCase();
    const matchesSearch = (incident.title || "").toLowerCase().includes(searchText) || (incident.service_name || "").toLowerCase().includes(searchText);
    const matchesStatus = statusFilter === "all" || incident.status === statusFilter;
    const matchesSeverity = severityFilter === "all" || incident.severity === severityFilter;
    return matchesSearch && matchesStatus && matchesSeverity;
  }), [incidents, search, statusFilter, severityFilter]);

  const total = incidents.length;
  const open = incidents.filter((item) => item.status === "open").length;
  const investigating = incidents.filter((item) => item.status === "investigating").length;
  const critical = incidents.filter((item) => item.severity === "critical" && !["resolved", "closed"].includes(item.status)).length;
  const resolved = incidents.filter((item) => item.status === "resolved").length;
  const hasFilters = search || statusFilter !== "all" || severityFilter !== "all";
  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setSeverityFilter("all"); };

  return (
    <div className="page-container">
      <section className="page-heading-row">
        <div><div className="eyebrow">RELIABILITY & RESPONSE</div><h1>Incidents</h1><p className="page-description">Track service issues, investigate alerts, and record resolutions.</p></div>
        <div className="heading-actions"><button className="button button-secondary" onClick={fetchIncidents} disabled={loading}><Icon name="refresh" size={16} />Refresh</button><button className="button button-primary" onClick={() => { setCreateError(""); setShowCreateModal(true); }}><Icon name="plus" size={16} />Create incident</button></div>
      </section>

      {error && <div className="inline-alert alert-error"><Icon name="alert" size={17} /><span>{error}</span><button className="text-button" onClick={fetchIncidents}>Retry</button></div>}

      <section className="stats-grid incidents-stats">
        <StatCard label="Total incidents" value={total} note="Latest records loaded" icon="alert" tone="blue" loading={loading} />
        <StatCard label="Open" value={open} note="Awaiting investigation" icon="clock" tone="amber" loading={loading} />
        <StatCard label="Investigating" value={investigating} note="Currently being handled" icon="activity" tone="purple" loading={loading} />
        <StatCard label="Critical" value={critical} note="Unresolved critical issues" icon="zap" tone="red" loading={loading} />
      </section>

      <section className="panel table-panel">
        <div className="panel-heading table-panel-heading"><div><h2>Incident register</h2><p>{resolved} resolved records in the current result set.</p></div><span className="record-count">{filteredIncidents.length} <span>of {incidents.length} loaded</span></span></div>
        <div className="filter-toolbar">
          <label className="search-field"><Icon name="search" size={17} /><input type="search" placeholder="Search by incident or service…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <label className="select-field"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label>
          <label className="select-field"><span>Severity</span><select value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}><option value="all">All severities</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
          {hasFilters && <button className="button button-quiet clear-filters" onClick={clearFilters}>Clear filters</button>}
        </div>

        {loading ? <div className="loading-state"><span className="loading-spinner" />Loading incident records…</div> : error ? <div className="empty-state-block"><span className="empty-state-icon error"><Icon name="alert" size={22} /></span><h3>Incident records unavailable</h3><p>{error}</p><button className="button button-primary" onClick={fetchIncidents}>Try again</button></div> : filteredIncidents.length === 0 ? <div className="empty-state-block"><span className="empty-state-icon"><Icon name="alert" size={22} /></span><h3>{incidents.length ? "No matching incidents" : "No incidents recorded"}</h3><p>{incidents.length ? "Change your search or filter settings." : "New incidents created through this workspace will appear here."}</p>{hasFilters && <button className="button button-secondary" onClick={clearFilters}>Clear filters</button>}</div> : (
          <div className="table-scroll"><table className="data-table incidents-table"><thead><tr><th>Incident</th><th>Service</th><th>Severity</th><th>Status</th><th>Recovery attempts</th><th>Created</th><th>Actions</th></tr></thead><tbody>{filteredIncidents.map((incident) => {
            const currentStatus = (incident.status || "").toLowerCase();
            const isUpdating = updatingId === incident.id;
            return <tr key={incident.id}>
              <td><button className="incident-title-button" onClick={() => openIncidentDetails(incident.id)}><strong>{incident.title}</strong><small>#{incident.id} · View details</small></button></td>
              <td className="service-name-cell">{incident.service_name}</td>
              <td><span className={`severity-pill severity-${incident.severity}`}><span className="badge-dot" />{titleCase(incident.severity)}</span></td>
              <td><span className={`status-badge status-${currentStatus}`}><span className="badge-dot" />{titleCase(currentStatus)}</span></td>
              <td className="numeric-cell">{incident.recovery_attempts ?? 0}</td>
              <td className="date-cell">{formatDate(incident.created_at)}</td>
              <td><div className="row-actions">
                {currentStatus === "open" && <button className="button button-soft-blue button-small" disabled={isUpdating} onClick={() => updateIncidentStatus(incident.id, "investigating")}>{isUpdating ? "Updating…" : "Investigate"}</button>}
                {!["resolved", "closed"].includes(currentStatus) && <button className="button button-soft-green button-small" disabled={isUpdating} onClick={() => resolveIncident(incident.id)}>{isUpdating ? "Updating…" : "Resolve"}</button>}
                {currentStatus === "resolved" && <span className="completed-label"><Icon name="checkCircle" size={14} />Resolved</span>}
                {currentStatus === "closed" && <span className="completed-label">Closed</span>}
              </div></td>
            </tr>;
          })}</tbody></table></div>
        )}
      </section>
      <p className="data-limit-note"><Icon name="info" size={14} /> The API returns up to 100 incidents per request. Recovery attempts show the stored counter, not a separate event history.</p>

      {showCreateModal && <CreateIncidentModal value={newIncident} setValue={setNewIncident} creating={creating} error={createError} onClose={() => { if (!creating) setShowCreateModal(false); }} onSubmit={createIncident} />}
      {(selectedIncident || detailLoading || detailError) && <IncidentModal incident={selectedIncident} loading={detailLoading} error={detailError} onClose={() => { setSelectedIncident(null); setDetailError(""); }} />}
    </div>
  );
}
