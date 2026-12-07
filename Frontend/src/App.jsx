
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Icon from "./components/Icon";
import Overview from "./pages/Overview";
import Deployments from "./pages/Deployments";
import Incidents from "./pages/Incidents";
import SearchResults from "./pages/SearchResults";

import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const routeLabels = {
  "/": "Overview",
  "/deployments": "Deployments",
  "/incidents": "Incidents",
  "/search": "Search results",
};

function ProfileMenu() {
  return (
    <div
      className="profile-dropdown"
      role="menu"
      aria-label="Workspace profile menu"
    >
      <div className="profile-dropdown-heading">
        <span className="profile-dropdown-avatar">PW</span>

        <span>
          <strong>Workspace Admin</strong>
          <small>Local workspace administrator</small>
        </span>
      </div>

      <div className="profile-dropdown-divider" />

      <div className="profile-dropdown-detail">
        <span>Workspace</span>
        <strong>CloudGuard</strong>
      </div>

      <div className="profile-dropdown-detail">
        <span>Account type</span>
        <strong>Local demo account</strong>
      </div>

      <div className="profile-dropdown-note">
        This project currently uses a local admin profile.
        Authentication and account settings are not configured.
      </div>
    </div>
  );
}

function Workspace() {
  const location = useLocation();
  const navigate = useNavigate();

  const [globalSearch, setGlobalSearch] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // null = both closed
  // "top" = top-right Admin menu
  // "sidebar" = bottom-left workspace menu
  const [activeProfileMenu, setActiveProfileMenu] = useState(null);

  const [apiState, setApiState] = useState("checking");
  const [databaseState, setDatabaseState] = useState("checking");
  const [healthCheckedAt, setHealthCheckedAt] = useState(null);

  const pageName = routeLabels[location.pathname] || "Workspace";

  // Check API and database health
  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const response = await fetch(`${API_URL}/health`);

        if (!response.ok) {
          throw new Error("API unavailable");
        }

        const data = await response.json();

        if (!active) return;

        setApiState(
          data.status === "healthy" ? "online" : "offline"
        );

        setDatabaseState(
          data.database === "connected" ? "online" : "offline"
        );

        setHealthCheckedAt(new Date());
      } catch {
        if (active) {
          setApiState("offline");
          setDatabaseState("offline");
          setHealthCheckedAt(new Date());
        }
      }
    }

    checkHealth();

    const timer = window.setInterval(checkHealth, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Close mobile navigation and profile menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setActiveProfileMenu(null);
  }, [location.pathname]);

  // Close profile menus when clicking outside or pressing Escape
  useEffect(() => {
    if (!activeProfileMenu) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!event.target.closest(".profile-menu-root")) {
        setActiveProfileMenu(null);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setActiveProfileMenu(null);
      }
    };

    document.addEventListener(
      "pointerdown",
      closeOnOutsideClick
    );

    document.addEventListener(
      "keydown",
      closeOnEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        closeOnOutsideClick
      );

      document.removeEventListener(
        "keydown",
        closeOnEscape
      );
    };
  }, [activeProfileMenu]);

  // Toggle only the requested profile menu
  const toggleProfileMenu = (menu) => {
    setActiveProfileMenu((current) =>
      current === menu ? null : menu
    );
  };

  return (
    <div
      className={`app-shell ${
        collapsed ? "app-shell-collapsed" : ""
      }`}
    >
      <Sidebar
        collapsed={collapsed}
        onToggle={() =>
          setCollapsed((value) => !value)
        }
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
        profileMenuOpen={activeProfileMenu === "sidebar"}
        onProfileToggle={() => toggleProfileMenu("sidebar")}
      />

      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu-button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Icon name="menu" />
            </button>

            <button
              className="icon-button desktop-menu-button"
              onClick={() =>
                setCollapsed((value) => !value)
              }
              aria-label={
                collapsed
                  ? "Expand navigation"
                  : "Collapse navigation"
              }
            >
              <Icon name="menu" />
            </button>

            <div className="breadcrumb-line">
              <Link
                to="/"
                className="breadcrumb-workspace"
                aria-label="Go to workspace overview"
              >
                Workspace
              </Link>

              <Icon name="right" size={13} />

              <strong>{pageName}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <div
              className={`system-status ${apiState}`}
              title={
                healthCheckedAt
                  ? `Last checked ${healthCheckedAt.toLocaleTimeString()}`
                  : "Checking API health"
              }
            >
              <span className="status-pulse" />

              <span>
                {apiState === "online"
                  ? "API operational"
                  : apiState === "checking"
                  ? "Checking API"
                  : "API unavailable"}
              </span>
            </div>

            <Link
              to="/incidents"
              className="topbar-alert-link"
              aria-label="Open incident center"
              title="Incident center"
            >
              <Icon name="bell" size={18} />
              <span>Incidents</span>
            </Link>

            <div className="topbar-profile profile-menu-root">
              <button
                className="topbar-profile-trigger"
                type="button"
                aria-haspopup="menu"
                aria-expanded={activeProfileMenu === "top"}
                onClick={() => toggleProfileMenu("top")}
              >
                <span className="topbar-avatar">PW</span>
                <span className="topbar-profile-name">
                  Admin
                </span>
              </button>

              {activeProfileMenu === "top" && (
                <ProfileMenu />
              )}
            </div>
          </div>
        </header>

        <main className="page-main">
          <Routes>
            <Route
              path="/"
              element={
                <Overview
                  apiState={apiState}
                  databaseState={databaseState}
                  healthCheckedAt={healthCheckedAt}
                />
              }
            />

            <Route
              path="/deployments"
              element={<Deployments />}
            />

            <Route
              path="/incidents"
              element={<Incidents />}
            />

            <Route
              path="/search"
              element={<SearchResults />}
            />

            <Route
              path="*"
              element={
                <Overview
                  apiState={apiState}
                  databaseState={databaseState}
                  healthCheckedAt={healthCheckedAt}
                />
              }
            />
          </Routes>
        </main>

        <footer className="workspace-footer">
          <span>CloudGuard</span>
          <span>Cloud operations workspace</span>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Workspace />
    </BrowserRouter>
  );
}
