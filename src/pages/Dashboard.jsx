
import {
  ScanLine,
  QrCode,
  ArrowDownToLine,
  ArrowUpFromLine,
  Phone,
  ReceiptText,
  ArrowLeftRight,
  Landmark,
  History,
  Gift,
  Coins,
  Ellipsis,
  Search,
  Bell,
  Eye,
  EyeOff,
  ChevronRight,
  Home,
  Heart,
  UserRound,
  ArrowDownLeft,
  ArrowUpRight,
  Store,
} from "lucide-react";

import { useState } from "react";
import { wallet } from "../data/mockData";
import { useTransactions } from "../context/TransactionContext";
import "../styles/Dashboard.css";

const formatMoney = (amount) =>
  new Intl.NumberFormat("fr-FR").format(
    Math.abs(Number(amount) || 0)
  );

const normalizeText = (value = "") =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const isIncoming = (transaction) => {
  const type = normalizeText(transaction.type);

  const incomingTypes = [
    "income",
    "reception d'argent",
    "depot",
    "recharge",
  ];

  const outgoingTypes = [
    "expense",
    "envoi d'argent",
    "retrait",
    "paiement",
  ];

  if (incomingTypes.includes(type)) return true;
  if (outgoingTypes.includes(type)) return false;

  return Number(transaction.amount) >= 0;
};

const isCompleted = (transaction) => {
  const status = normalizeText(transaction.status);

  return (
    !status ||
    [
      "termine",
      "completed",
      "complete",
      "reussi",
      "success",
    ].includes(status)
  );
};

const formatDate = (value) => {
  if (!value) return "Date indisponible";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

// Primary services shown directly below the account balance.
const primaryServices = [
  {
    label: "Scan & Pay",
    icon: ScanLine,
    page: "Scanner et payer",
  },
  {
    label: "Receive",
    icon: QrCode,
    page: "Recevoir de l'argent",
  },
  {
    label: "Cash In",
    icon: ArrowDownToLine,
    page: "Dépôt d'argent",
  },
  {
    label: "Cash Out",
    icon: ArrowUpFromLine,
    page: "Retrait d'argent",
  },
];

// Services displayed in the white grid.
const secondaryServices = [
  {
    label: "Recharge / Package",
    icon: Phone,
    page: "Crédit téléphonique",
  },
  {
    label: "Bills",
    icon: ReceiptText,
    page: "Paiement de factures",
  },
  {
    label: "Transfer",
    icon: ArrowLeftRight,
    page: "Envoyer de l'argent",
  },
  {
    label: "Banks",
    icon: Landmark,
    page: "Banques",
  },
  {
    label: "History",
    icon: History,
    page: "Historique des transactions",
  },
  {
    label: "Amana",
    icon: Gift,
    page: "Amana",
  },
  {
    label: "Loyalty points",
    icon: Coins,
    page: "Points de fidélité",
  },
  {
    label: "All",
    icon: Ellipsis,
    page: "Tous les services",
  },
];

export default function Dashboard({ setActivePage }) {
  const [balanceVisible, setBalanceVisible] = useState(true);

  const { transactions = [], balance } = useTransactions();

  const navigate = (page) => {
    if (typeof setActivePage === "function") {
      setActivePage(page);
    }
  };

  const recentTransactions = [...transactions]
    .sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();

      if (Number.isNaN(dateA)) return 1;
      if (Number.isNaN(dateB)) return -1;

      return dateB - dateA;
    })
    .slice(0, 4);

  const toggleBalance = () => {
    setBalanceVisible((previous) => !previous);
  };

  return (
    <main className="dm-home">

      {/* Yellow account header */}
      <section className="dm-hero">

        <div className="dm-topbar">

          <div className="dm-brand">
            <span className="dm-brand-mark">D</span>
            <span className="dm-brand-name">D-MONEY</span>
          </div>

          <button
            type="button"
            className="dm-search"
            onClick={() => navigate("Tous les services")}
          >
            <Search size={19} />
            <span>Keyword search</span>
          </button>

          <button
            type="button"
            className="dm-notification"
            aria-label="Notifications"
            onClick={() => navigate("Notifications")}
          >
            <Bell size={21} />
            <span className="dm-notification-dot" />
          </button>

        </div>

        <div className="dm-account">

          <div className="dm-account-label">
            Main Account (DJF)
          </div>

          <div className="dm-balance-row">

            <strong className="dm-balance">
              {balanceVisible
                ? formatMoney(balance)
                : "••••••••"}
            </strong>

            <button
              type="button"
              className="dm-eye-button"
              onClick={toggleBalance}
              aria-label={
                balanceVisible
                  ? "Masquer le solde"
                  : "Afficher le solde"
              }
            >
              {balanceVisible ? (
                <Eye size={23} />
              ) : (
                <EyeOff size={23} />
              )}
            </button>

          </div>

          <div className="dm-account-number">
            {wallet.accountNumber || "Compte principal"}
          </div>

        </div>

        {/* Main four actions */}
        <div className="dm-primary-services">

          {primaryServices.map((service) => {
            const Icon = service.icon;

            return (
              <button
                type="button"
                className="dm-primary-service"
                key={service.label}
                onClick={() => navigate(service.page)}
              >
                <span className="dm-primary-icon">
                  <Icon size={29} strokeWidth={1.9} />
                </span>

                <span>{service.label}</span>
              </button>
            );
          })}

        </div>

      </section>

      {/* Main white services panel */}
      <section className="dm-services-panel">

        <div className="dm-secondary-grid">

          {secondaryServices.map((service) => {
            const Icon = service.icon;

            return (
              <button
                type="button"
                className="dm-secondary-service"
                key={service.label}
                onClick={() => navigate(service.page)}
              >
                <span className="dm-secondary-icon">
                  <Icon size={27} strokeWidth={1.9} />
                </span>

                <span className="dm-secondary-label">
                  {service.label}
                </span>
              </button>
            );
          })}

        </div>

      </section>

      {/* Promotional banner */}
      <section className="dm-promo">

        <div className="dm-promo-content">
          <span className="dm-promo-small">
            D-MONEY
          </span>

          <h2>
            Rechargez
            <br />
            <strong>Vous</strong>
          </h2>

          <p>
            Profitez de vos services mobiles
            directement depuis votre application.
          </p>

          <button
            type="button"
            onClick={() => navigate("Crédit téléphonique")}
          >
            Recharger maintenant
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="dm-promo-decoration">
          <Phone size={57} strokeWidth={1.3} />
          <span>100%</span>
        </div>

      </section>

      {/* Recent transactions */}
      <section className="dm-recent">

        <div className="dm-section-heading">
          <h2>Recent Transactions</h2>

          <button
            type="button"
            onClick={() =>
              navigate("Historique des transactions")
            }
          >
            View all
          </button>
        </div>

        <div className="dm-transaction-list">

          {recentTransactions.length > 0 ? (
            recentTransactions.map((transaction) => {
              const received = isIncoming(transaction);
              const completed = isCompleted(transaction);

              return (
                <button
                  type="button"
                  className="dm-transaction"
                  key={transaction.id}
                  onClick={() =>
                    navigate("Historique des transactions")
                  }
                >
                  <span
                    className={`dm-transaction-icon ${
                      received ? "incoming" : "outgoing"
                    }`}
                  >
                    {transaction.type === "Paiement marchand" ? (
                      <Store size={21} />
                    ) : received ? (
                      <ArrowDownLeft size={21} />
                    ) : (
                      <ArrowUpRight size={21} />
                    )}
                  </span>

                  <span className="dm-transaction-details">
                    <strong>
                      {transaction.name || transaction.type || "Transaction"}
                    </strong>

                    <small>
                      {transaction.description ||
                        formatDate(transaction.date)}
                    </small>
                  </span>

                  <span className="dm-transaction-amount">
                    <strong className={received ? "received" : ""}>
                      {received ? "+" : "-"}
                      {balanceVisible
                        ? formatMoney(transaction.amount)
                        : "••••"}
                      {" "}DJF
                    </strong>

                    <small className={completed ? "success" : "waiting"}>
                      {transaction.status || "Terminé"}
                    </small>
                  </span>

                </button>
              );
            })
          ) : (
            <div className="dm-empty-transactions">
              <History size={27} />
              <p>No recent transactions</p>
            </div>
          )}

        </div>

      </section>

      {/* Bottom navigation inspired by the official app */}
      <nav className="dm-bottom-nav">

        <button
          type="button"
          className="active"
          onClick={() => navigate("Tableau de bord")}
        >
          <Home size={23} />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("Services")}
        >
          <Heart size={23} />
          <span>Life</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("Mon profil")}
        >
          <UserRound size={23} />
          <span>My</span>
        </button>

      </nav>

    </main>
  );
}
