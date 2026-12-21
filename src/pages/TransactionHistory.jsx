
import { useMemo, useState } from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Filter,
  CalendarDays,
  ArrowLeft,
  X,
  Receipt,
} from "lucide-react";

import { useTransactions } from "../context/TransactionContext";
import "../styles/TransactionHistory.css";

const formatMoney = (amount) =>
  new Intl.NumberFormat("fr-FR").format(Math.abs(Number(amount) || 0));

const isIncoming = (transaction) => {
  const type = (transaction.type || "").toLowerCase();

  if (type === "expense" || type === "envoi d'argent" ||
      type === "retrait" || type === "paiement") {
    return false;
  }

  if (
    type === "income" ||
    type === "réception d'argent" ||
    type === "dépôt" ||
    type === "recharge"
  ) {
    return true;
  }

  return Number(transaction.amount) >= 0;
};

const formatDate = (date) => {
  if (!date) return "Date non disponible";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function TransactionHistory({ onBack }) {
  const { transactions } = useTransactions();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("Tous");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const completedTransactions = transactions.filter(
    (transaction) => transaction.status === "Terminé"
  );

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        (transaction.name || "").toLowerCase().includes(searchValue) ||
        (transaction.id || "").toLowerCase().includes(searchValue) ||
        (transaction.phone || "").toLowerCase().includes(searchValue) ||
        (transaction.description || "").toLowerCase().includes(searchValue);

      const incoming = isIncoming(transaction);

      const matchesType =
        typeFilter === "Tous" ||
        (typeFilter === "Entrant" && incoming) ||
        (typeFilter === "Sortant" && !incoming);

      const matchesStatus =
        statusFilter === "Tous" ||
        transaction.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [transactions, search, typeFilter, statusFilter]);

  const totalReceived = completedTransactions
    .filter(isIncoming)
    .reduce(
      (total, transaction) => total + Math.abs(Number(transaction.amount) || 0),
      0
    );

  const totalSent = completedTransactions
    .filter((transaction) => !isIncoming(transaction))
    .reduce(
      (total, transaction) => total + Math.abs(Number(transaction.amount) || 0),
      0
    );

  return (
    <div className="history-page">

      <div className="history-heading">
        <div>
          <button className="history-back" onClick={onBack}>
            <ArrowLeft size={17} />
            Retour au tableau de bord
          </button>

          <h1>Historique des transactions</h1>
          <p>Consultez et recherchez toutes vos opérations.</p>
        </div>
      </div>

      <section className="history-summary">

        <div className="history-summary-card">
          <div className="history-summary-icon received">
            <ArrowDownLeft size={21} />
          </div>

          <div>
            <span>Total des sommes reçues</span>
            <strong>{formatMoney(totalReceived)} DJF</strong>
          </div>
        </div>

        <div className="history-summary-card">
          <div className="history-summary-icon sent">
            <ArrowUpRight size={21} />
          </div>

          <div>
            <span>Total des sommes envoyées</span>
            <strong>{formatMoney(totalSent)} DJF</strong>
          </div>
        </div>

        <div className="history-summary-card">
          <div className="history-summary-icon total">
            <Receipt size={21} />
          </div>

          <div>
            <span>Nombre d'opérations</span>
            <strong>{transactions.length}</strong>
          </div>
        </div>

      </section>

      <section className="history-content">

        <div className="history-toolbar">
          <div className="history-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Rechercher un nom, une référence..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="history-filter">
            <Filter size={17} />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="Tous">Tous les types</option>
              <option value="Entrant">Entrées</option>
              <option value="Sortant">Sorties</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="Tous">Tous les statuts</option>
              <option value="Terminé">Terminé</option>
              <option value="En attente">En attente</option>
              <option value="Échoué">Échoué</option>
              <option value="Annulé">Annulé</option>
            </select>
          </div>
        </div>

        <div className="history-table-wrapper">
          <table className="history-table">

            <thead>
              <tr>
                <th>Destinataire / Expéditeur</th>
                <th>Référence</th>
                <th>Date</th>
                <th>Type</th>
                <th>Statut</th>
                <th>Montant</th>
                <th>Détails</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction) => {
                  const incoming = isIncoming(transaction);
                  const amount = Math.abs(Number(transaction.amount) || 0);

                  return (
                    <tr key={transaction.id}>
                      <td>
                        <div className="history-person">

                          <div className={`history-transaction-icon ${
                            incoming ? "received" : "sent"
                          }`}>
                            {incoming
                              ? <ArrowDownLeft size={18} />
                              : <ArrowUpRight size={18} />}
                          </div>

                          <div>
                            <strong>
                              {transaction.name || "Utilisateur D-Money"}
                            </strong>

                            <span>
                              {transaction.description ||
                                (incoming
                                  ? "Argent reçu"
                                  : "Argent envoyé")}
                            </span>
                          </div>

                        </div>
                      </td>

                      <td className="history-reference">
                        {transaction.id}
                      </td>

                      <td>
                        <div className="history-date">
                          <CalendarDays size={15} />
                          {formatDate(transaction.date)}
                        </div>
                      </td>

                      <td>
                        <span className={`history-type ${
                          incoming ? "incoming" : "outgoing"
                        }`}>
                          {incoming ? "Entrée" : "Sortie"}
                        </span>
                      </td>

                      <td>
                        <span className={`status-badge ${
                          transaction.status === "Terminé"
                            ? "completed"
                            : transaction.status === "Échoué" ||
                              transaction.status === "Annulé"
                              ? "failed"
                              : "pending"
                        }`}>
                          {transaction.status || "En attente"}
                        </span>
                      </td>

                      <td>
                        <strong className={
                          incoming
                            ? "amount-positive"
                            : "history-amount"
                        }>
                          {incoming ? "+" : "-"}
                          {formatMoney(amount)} DJF
                        </strong>
                      </td>

                      <td>
                        <button
                          className="history-details-button"
                          onClick={() =>
                            setSelectedTransaction(transaction)
                          }
                        >
                          Voir
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7">
                    <div className="history-empty">
                      <Receipt size={30} />
                      <strong>Aucune transaction trouvée</strong>
                      <span>
                        Essayez de modifier vos critères de recherche.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        <div className="history-footer">
          Affichage de {filteredTransactions.length} opération(s) sur{" "}
          {transactions.length}.
        </div>

      </section>

      {selectedTransaction && (
        <div
          className="history-modal-overlay"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            className="history-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="history-modal-heading">
              <div>
                <h2>Détails de la transaction</h2>
                <p>Informations relatives à cette opération.</p>
              </div>

              <button
                onClick={() => setSelectedTransaction(null)}
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="history-modal-amount">

              <div className={`history-transaction-icon ${
                isIncoming(selectedTransaction) ? "received" : "sent"
              }`}>
                {isIncoming(selectedTransaction)
                  ? <ArrowDownLeft size={21} />
                  : <ArrowUpRight size={21} />}
              </div>

              <strong>
                {isIncoming(selectedTransaction) ? "+" : "-"}
                {formatMoney(selectedTransaction.amount)} DJF
              </strong>

              <span>
                {selectedTransaction.type ||
                  (isIncoming(selectedTransaction)
                    ? "Argent reçu"
                    : "Argent envoyé")}
              </span>

            </div>

            <div className="history-modal-details">

              <div>
                <span>Nom</span>
                <strong>
                  {selectedTransaction.name || "Non disponible"}
                </strong>
              </div>

              <div>
                <span>Référence</span>
                <strong>{selectedTransaction.id}</strong>
              </div>

              <div>
                <span>Téléphone</span>
                <strong>
                  {selectedTransaction.phone || "Non disponible"}
                </strong>
              </div>

              <div>
                <span>Date</span>
                <strong>{formatDate(selectedTransaction.date)}</strong>
              </div>

              <div>
                <span>Description</span>
                <strong>
                  {selectedTransaction.description || "Non disponible"}
                </strong>
              </div>

              <div>
                <span>Moyen de paiement</span>
                <strong>
                  {selectedTransaction.method || "Portefeuille D-Money"}
                </strong>
              </div>

              <div>
                <span>Statut</span>
                <strong>
                  {selectedTransaction.status || "En attente"}
                </strong>
              </div>

            </div>

            <button
              className="history-close-button"
              onClick={() => setSelectedTransaction(null)}
            >
              Fermer
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
