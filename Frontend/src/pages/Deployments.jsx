import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon";
import StatCard from "../components/StatCard";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function titleCase(value = "") {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function Deployments() {
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [environmentFilter, setEnvironmentFilter] = useState("all");

  const fetchDeployments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/deployments?limit=100`);
      if (!response.ok) throw new Error("Failed to fetch deployments.");
      const data = await response.json();
      setDeployments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load deployments. Check that the API is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDeployments(); }, [fetchDeployments]);

  const successful = deployments.filter((item) => item.status === "success").length;
  const failed = deployments.filter((item) => item.status === "failed").length;
  const inProgress = deployments.filter((item) => item.status === "in_progress").length;
  const environments = [...new Set(deployments.map((item) => item.environment).filter(Boolean))].sort();

  const filteredDeployments = useMemo(() => deployments.filter((item) => {
    const matchesSearch = (item.application_name || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    const matchesEnvironment = environmentFilter === "all" || item.environment === environmentFilter;
    return matchesSearch && matchesStatus && matchesEnvironment;
  }), [deployments, search, statusFilter, environmentFilter]);

  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setEnvironmentFilter("all"); };
  const hasFilters = search || statusFilter !== "all" || environmentFilter !== "all";

  return (
    <div className="page-container">
      <section className="page-heading-row">
        <div><div className="eyebrow">DELIVERY & RELEASES</div><h1>Deployments</h1><p className="page-description">Review recorded application deployments across your environments.</p></div>
        <button className="button button-secondary" onClick={fetchDeployments} disabled={loading}><Icon name="refresh" size={16} />{loading ? "Refreshing" : "Refresh records"}</button>
      </section>

      <section className="stats-grid deployments-stats">
        <StatCard label="Total deployments" value={deployments.length} note="Latest records loaded" icon="layers" tone="blue" loading={loading} />
        <StatCard label="Successful" value={successful} note="Completed successfully" icon="checkCircle" tone="green" loading={loading} />
        <StatCard label="Failed" value={failed} note="Recorded as failed" icon="alert" tone="red" loading={loading} />
        <StatCard label="In progress" value={inProgress} note="Awaiting completion" icon="clock" tone="amber" loading={loading} />
      </section>

      <section className="panel table-panel">
        <div className="panel-heading table-panel-heading"><div><h2>Deployment records</h2><p>Filter by application, status, or environment.</p></div><span className="record-count">{filteredDeployments.length} <span>of {deployments.length} loaded</span></span></div>
        <div className="filter-toolbar">
          <label className="search-field"><Icon name="search" size={17} /><input type="search" placeholder="Search applications…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <label className="select-field"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="success">Success</option><option value="failed">Failed</option><option value="in_progress">In progress</option></select></label>
          <label className="select-field"><span>Environment</span><select value={environmentFilter} onChange={(event) => setEnvironmentFilter(event.target.value)}><option value="all">All environments</option>{environments.map((environment) => <option key={environment} value={environment}>{titleCase(environment)}</option>)}</select></label>
          {hasFilters && <button className="button button-quiet clear-filters" onClick={clearFilters}>Clear filters</button>}
        </div>

        {error ? <div className="empty-state-block"><span className="empty-state-icon error"><Icon name="alert" size={22} /></span><h3>Deployments could not be loaded</h3><p>{error}</p><button className="button button-primary" onClick={fetchDeployments}>Try again</button></div> : loading ? <div className="loading-state"><span className="loading-spinner" />Loading deployment records…</div> : filteredDeployments.length === 0 ? <div className="empty-state-block"><span className="empty-state-icon"><Icon name="layers" size={22} /></span><h3>{deployments.length ? "No matching deployments" : "No deployments recorded"}</h3><p>{deployments.length ? "Try changing the search or filter values." : "Deployment records created through the API will appear here."}</p>{hasFilters && <button className="button button-secondary" onClick={clearFilters}>Clear filters</button>}</div> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>Deployment</th><th>Environment</th><th>Status</th><th>Created</th></tr></thead><tbody>{filteredDeployments.map((item) => <tr key={item.id}><td><div className="table-primary-cell"><span className="table-record-icon"><Icon name="layers" size={16} /></span><span><strong>{item.application_name}</strong><small>Deployment #{item.id}</small></span></div></td><td><span className="environment-label">{titleCase(item.environment)}</span></td><td><span className={`status-badge status-${String(item.status).replaceAll("_", "-")}`}><span className="badge-dot" />{titleCase(item.status)}</span></td><td className="date-cell">{formatDate(item.created_at)}</td></tr>)}</tbody></table></div>
        )}
      </section>
      <p className="data-limit-note"><Icon name="info" size={14} /> The API returns up to 100 deployment records per request. Filters on this page apply to the records currently loaded.</p>
    </div>
  );
}
