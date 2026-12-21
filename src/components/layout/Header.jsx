
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

export default function Header({ activePage, openSidebar }) {
  const { user } = useAuth();

  const displayName =
    user?.name ||
    user?.fullName ||
    "Utilisateur";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <header className="topbar">

      <div className="topbar-left">

        <button
          type="button"
          className="mobile-menu"
          onClick={openSidebar}
          aria-label="Ouvrir le menu"
        >
          <Menu size={22} />
        </button>

        <div className="topbar-page-info">
          <h1>{activePage}</h1>
          <p>Bienvenue dans votre espace D-Money.</p>
        </div>

      </div>

      <div className="topbar-actions">

        <label className="search-box">
          <Search size={17} />

          <input
            type="search"
            placeholder="Rechercher..."
            aria-label="Rechercher"
          />

        </label>

        <button
          type="button"
          className="notification-button"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        <button
          type="button"
          className="user-menu"
          aria-label={`Compte de ${displayName}`}
        >

          <div className="avatar">
            {initials || "U"}
          </div>

          <div className="user-info">
            <strong>{displayName}</strong>
            <span>Compte personnel</span>
          </div>

          <ChevronDown size={16} />

        </button>

      </div>

    </header>
  );
}
