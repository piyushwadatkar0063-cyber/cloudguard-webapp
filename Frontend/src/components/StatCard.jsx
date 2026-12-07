import Icon from "./Icon";

export default function StatCard({ label, value, note, icon, tone = "blue", loading = false }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon stat-icon-${tone}`}><Icon name={icon} size={18} /></span>
      </div>
      <div className="stat-value">{loading ? "—" : value}</div>
      <div className="stat-note">{note}</div>
    </article>
  );
}
