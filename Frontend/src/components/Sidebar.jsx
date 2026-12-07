import { NavLink } from "react-router-dom";
import Icon from "./Icon";

const workspaceLinks = [
  { to: "/", label: "Overview", icon: "grid", end: true },
  { to: "/deployments", label: "Deployments", icon: "layers" },
  { to: "/incidents", label: "Incidents", icon: "alert" },
];

function Sidebar({ collapsed, onToggle, mobileOpen, onNavigate, profileMenuOpen, onProfileToggle }) {
  return (
    <>
      {mobileOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={onNavigate} />}
      <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
        <div className="sidebar-brand-row">
          <NavLink to="/" className="brand-lockup" onClick={onNavigate} aria-label="CloudGuard home">
            <span className="brand-mark"><Icon name="shield" size={22} strokeWidth={2.2} /></span>
            {!collapsed && <span className="brand-copy"><strong>CloudGuard</strong><small>Cloud operations</small></span>}
          </NavLink>
          <button className="sidebar-toggle" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <Icon name={collapsed ? "right" : "left"} size={16} />
          </button>
        </div>

        <div className="sidebar-scroll">
          {!collapsed && <p className="nav-eyebrow">WORKSPACE</p>}
          <nav className="nav-group" aria-label="Workspace navigation">
            {workspaceLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} onClick={onNavigate} title={collapsed ? link.label : undefined} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
                <Icon name={link.icon} size={18} />
                {!collapsed && <span>{link.label}</span>}
                {!collapsed && link.to === "/incidents" && <span className="nav-item-trail"><Icon name="arrowRight" size={14} /></span>}
              </NavLink>
            ))}
          </nav>

          {!collapsed && <p className="nav-eyebrow nav-eyebrow-spaced">OBSERVABILITY</p>}
          <nav className="nav-group" aria-label="Monitoring tools">
            <a href="http://localhost:3000" target="_blank" rel="noreferrer" className="nav-item" title={collapsed ? "Grafana" : undefined}>
              <Icon name="chart" size={18} />{!collapsed && <><span>Grafana</span><Icon name="external" size={13} className="nav-external" /></>}
            </a>
            <a href="http://localhost:9090" target="_blank" rel="noreferrer" className="nav-item" title={collapsed ? "Prometheus" : undefined}>
              <Icon name="activity" size={18} />{!collapsed && <><span>Prometheus</span><Icon name="external" size={13} className="nav-external" /></>}
            </a>
          </nav>
        </div>

        <div className="sidebar-footer profile-menu-root">
          <button className="sidebar-profile-trigger" type="button" onClick={onProfileToggle} aria-haspopup="menu" aria-expanded={profileMenuOpen} title="Open workspace profile">
            <span className="profile-avatar">PW</span>
            {!collapsed && <span className="profile-copy"><strong>Workspace Admin</strong><span>Local workspace</span></span>}
            {!collapsed && <span className="profile-menu-dot">•••</span>}
          </button>
          {profileMenuOpen && (
            <div className="profile-dropdown profile-dropdown-sidebar" role="menu" aria-label="Workspace profile menu">
              <div className="profile-dropdown-heading">
                <span className="profile-dropdown-avatar">PW</span>
                <span><strong>Workspace Admin</strong><small>Local workspace administrator</small></span>
              </div>
              <div className="profile-dropdown-divider" />
              <div className="profile-dropdown-detail"><span>Workspace</span><strong>CloudGuard</strong></div>
              <div className="profile-dropdown-detail"><span>Account type</span><strong>Local demo account</strong></div>
              <div className="profile-dropdown-note">This project currently uses a local admin profile. Authentication and account settings are not configured.</div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
