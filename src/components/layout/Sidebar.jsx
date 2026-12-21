
import {
  LayoutDashboard,
  Send,
  Download,
  Smartphone,
  Receipt,
  QrCode,
  History,
  Users,
  UserRound,
  Settings,
  Headphones,
  LogOut,
  Wallet,
  X,
} from "lucide-react";

const navigation = [
  {
    title: "MENU PRINCIPAL",
    items: [
      { label: "Tableau de bord", icon: LayoutDashboard },
      { label: "Envoyer de l'argent", icon: Send },
      { label: "Recevoir de l'argent", icon: Download },
    ],
  },
  {
    title: "SERVICES",
    items: [
      { label: "Crédit téléphonique", icon: Smartphone },
      { label: "Paiement de factures", icon: Receipt },
      { label: "Scanner et payer", icon: QrCode },
      { label: "Historique des transactions", icon: History },
    ],
  },
  {
    title: "MON COMPTE",
    items: [
      { label: "Agents", icon: Users },
      { label: "Mon profil", icon: UserRound },
      { label: "Paramètres", icon: Settings },
    ],
  },
];

export default function Sidebar({
  activePage,
  setActivePage,
  isOpen,
  closeSidebar,
}) {
  const navigate = (page) => {
    setActivePage(page);
    closeSidebar();
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={closeSidebar}
          aria-label="Fermer le menu"
        />
      )}

      <aside
        className={`sidebar ${isOpen ? "sidebar-open" : ""}`}
        aria-label="Navigation principale"
      >
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Wallet size={23} strokeWidth={2.2} />
          </div>

          <div className="brand-text">
            <h2>D-Money</h2>
            <span>Portefeuille numérique</span>
          </div>

          <button
            type="button"
            className="sidebar-close"
            onClick={closeSidebar}
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-content">
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <p className="nav-heading">{group.title}</p>

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.label;

                return (
                  <button
                    type="button"
                    key={item.label}
                    className={`nav-item ${active ? "active" : ""}`}
                    onClick={() => navigate(item.label)}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <Headphones size={20} />
            </div>

            <strong>Besoin d'aide ?</strong>

            <p>
              Notre équipe d'assistance est à votre disposition.
            </p>

            <button
              type="button"
              onClick={() => navigate("Assistance")}
            >
              Contacter l'assistance
            </button>
          </div>

          <button
            type="button"
            className="nav-item logout-item"
            onClick={() => navigate("Déconnexion")}
          >
            <LogOut size={19} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
    </>
  );
}
