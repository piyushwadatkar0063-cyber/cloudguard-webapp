import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function formatDate(value) {
  return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export default function SearchResults() {
  const [params] = useSearchParams();
  const query = params.get("q") || "";
  const [deployments, setDeployments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [deploymentResponse, incidentResponse] = await Promise.all([fetch(`${API_URL}/deployments?limit=100`), fetch(`${API_URL}/incidents?limit=100`)]);
        if (!deploymentResponse.ok || !incidentResponse.ok) throw new Error("Search could not load records from the API.");
        const [deploymentData, incidentData] = await Promise.all([deploymentResponse.json(), incidentResponse.json()]);
        if (active) {
          setDeployments(Array.isArray(deploymentData) ? deploymentData : []);
          setIncidents(Array.isArray(incidentData) ? incidentData : []);
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to search records.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const deploymentResults = useMemo(() => deployments.filter((item) => [item.application_name, item.environment, item.status, String(item.id)].some((value) => String(value || "").toLowerCase().includes(normalizedQuery))), [deployments, normalizedQuery]);
  const incidentResults = useMemo(() => incidents.filter((item) => [item.title, item.description, item.service_name, item.severity, item.status, String(item.id)].some((value) => String(value || "").toLowerCase().includes(normalizedQuery))), [incidents, normalizedQuery]);

  return (
    <div className="page-container">
      <section className="page-heading-row"><div><div className="eyebrow">WORKSPACE SEARCH</div><h1>Search results</h1><p className="page-description">Results for <strong className="search-query-text">“{query}”</strong></p></div></section>
      {!normalizedQuery && <div className="inline-alert"><Icon name="info" size={16} />Enter a search term in the workspace search field above.</div>}
      {error && <div className="inline-alert alert-error"><Icon name="alert" />{error}</div>}
      {loading ? <div className="panel loading-state"><span className="loading-spinner" />Searching loaded records…</div> : normalizedQuery && !error && <div className="search-results-grid">
        <section className="panel search-results-panel"><div className="panel-heading"><div><h2>Deployments</h2><p>{deploymentResults.length} matching records</p></div><Link to="/deployments" className="panel-link">Open module <Icon name="arrowRight" size={14} /></Link></div>{deploymentResults.length ? deploymentResults.map((item) => <div className="search-result-row" key={item.id}><span className="table-record-icon"><Icon name="layers" size={16} /></span><div className="search-result-copy"><strong>{item.application_name}</strong><span>{item.environment} · {item.status} · {formatDate(item.created_at)}</span></div><span className={`status-badge status-${String(item.status).replaceAll("_", "-")}`}>{String(item.status).replaceAll("_", " ")}</span></div>) : <p className="search-empty">No matching deployments.</p>}</section>
        <section className="panel search-results-panel"><div className="panel-heading"><div><h2>Incidents</h2><p>{incidentResults.length} matching records</p></div><Link to="/incidents" className="panel-link">Open module <Icon name="arrowRight" size={14} /></Link></div>{incidentResults.length ? incidentResults.map((item) => <div className="search-result-row" key={item.id}><span className="search-result-alert"><Icon name="alert" size={16} /></span><div className="search-result-copy"><strong>{item.title}</strong><span>{item.service_name} · {item.severity} · {formatDate(item.created_at)}</span></div><span className={`status-badge status-${item.status}`}>{item.status}</span></div>) : <p className="search-empty">No matching incidents.</p>}</section>
      </div>}
      <p className="data-limit-note"><Icon name="info" size={14} />Search includes up to 100 records from each API module.</p>
    </div>
  );
}
