
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

import {
  ArrowDownLeft,
  Copy,
  Check,
  Wallet,
  Smartphone,
  User,
  ShieldCheck,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { wallet } from "../data/mockData";
import { useTransactions } from "../context/TransactionContext";
import "../styles/Receive.css";

const formatMoney = (amount) =>
  new Intl.NumberFormat("fr-FR").format(amount || 0);

const generateReference = () =>
  `REQ${Date.now().toString().slice(-9)}`;

export default function ReceiveMoney() {
  const { addTransaction } = useTransactions();

  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");

  const [requests, setRequests] = useState([]);

  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [processingId, setProcessingId] = useState(null);

  const accountNumber = wallet.accountNumber;

  // QR payload for the D-Money demo wallet
  const qrValue = JSON.stringify({
    provider: "D-MONEY",
    accountNumber,
    currency: "DJF",
    purpose: "RECEIVE_PAYMENT",
  });

  const copyToClipboard = async (value, field) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(field);

      setTimeout(() => {
        setCopied("");
      }, 2000);
    } catch {
      setError("Impossible de copier les informations.");
    }
  };

  // Create a payment request without changing wallet balance
  const handleCreateRequest = (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const requestedAmount = Number(amount);

    if (!requestedAmount || requestedAmount <= 0) {
      setError("Veuillez saisir un montant valide.");
      return;
    }

    if (!/^\+?[0-9\s-]{8,15}$/.test(phone.trim())) {
      setError("Veuillez saisir un numéro de téléphone valide.");
      return;
    }

    const request = {
      id: generateReference(),
      amount: requestedAmount,
      phone: phone.trim(),
      description: description.trim() || "Demande de paiement",
      status: "En attente",
      date: new Date().toLocaleDateString("fr-FR"),
      time: new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setRequests((previous) => [request, ...previous]);

    setAmount("");
    setPhone("");
    setDescription("");

    setSuccess("Votre demande de paiement a été créée avec succès.");
  };

  // Simulate successful payment
  const handleConfirmPayment = (request) => {
    if (request.status !== "En attente") return;

    setProcessingId(request.id);
    setError("");
    setSuccess("");

    try {
      addTransaction({
        id: `TXN${Date.now().toString().slice(-9)}`,
        name: request.phone,
        description: request.description,
        phone: request.phone,
        amount: request.amount,
        type: "Réception d'argent",
        status: "Terminé",
        date: new Date().toLocaleDateString("fr-FR"),
        time: new Date().toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        method: "Demande de paiement D-Money",
      });

      setRequests((previous) =>
        previous.map((item) =>
          item.id === request.id
            ? { ...item, status: "Terminé" }
            : item
        )
      );

      setSuccess(
        `Paiement de ${formatMoney(request.amount)} DJF confirmé avec succès.`
      );
    } catch {
      setError("Une erreur est survenue lors du paiement.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = (requestId) => {
    setRequests((previous) =>
      previous.map((request) =>
        request.id === requestId &&
        request.status === "En attente"
          ? { ...request, status: "Annulé" }
          : request
      )
    );
  };

  return (
    <div className="receive-page">

      {/* Page Header */}
      <section className="receive-heading">
        <div>
          <div className="receive-title-icon">
            <ArrowDownLeft size={22} />
          </div>

          <h2>Recevoir de l'argent</h2>

          <p>
            Recevez facilement de l'argent sur votre portefeuille D-Money.
          </p>
        </div>
      </section>

      {/* Account Information */}
      <section className="receive-overview">

        <div className="receive-account-card">

          <div className="receive-account-top">
            <div className="receive-wallet-icon">
              <Wallet size={23} />
            </div>

            <span className="receive-account-status">
              <i />
              Compte actif
            </span>
          </div>

          <span className="receive-account-label">
            Votre compte D-Money
          </span>

          <h3>{accountNumber}</h3>

          <div className="receive-account-bottom">
            <div>
              <span>Devise</span>
              <strong>DJF - Franc Djiboutien</strong>
            </div>

            <button
              type="button"
              className="receive-copy-button"
              onClick={() =>
                copyToClipboard(accountNumber, "account")
              }
            >
              {copied === "account" ? (
                <Check size={16} />
              ) : (
                <Copy size={16} />
              )}

              {copied === "account" ? "Copié" : "Copier"}
            </button>
          </div>

        </div>

        {/* QR Code */}
        <div className="receive-qr-card">

          <div className="receive-qr-heading">
            <div>
              <h3>Mon QR Code</h3>
              <p>
                Faites scanner ce code pour partager vos coordonnées.
              </p>
            </div>

            <QrCodeIcon />
          </div>

          <div className="receive-qr-container">
            <QRCodeSVG
              value={qrValue}
              size={190}
              level="H"
              includeMargin
              bgColor="#ffffff"
              fgColor="#123b32"
            />
          </div>

          <strong className="receive-qr-account">
            {accountNumber}
          </strong>

          <button
            type="button"
            className="receive-download-button"
            onClick={() => {
              const svg = document.querySelector(
                ".receive-qr-container svg"
              );

              if (!svg) return;

              const svgData = new XMLSerializer().serializeToString(svg);

              const blob = new Blob([svgData], {
                type: "image/svg+xml;charset=utf-8",
              });

              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");

              link.href = url;
              link.download = "d-money-qr-code.svg";
              link.click();

              URL.revokeObjectURL(url);
            }}
          >
            <Copy size={16} />
            Télécharger mon QR Code
          </button>

        </div>

      </section>

      {/* Account Details */}
      <section className="receive-details-card">

        <div className="receive-section-heading">
          <div>
            <h3>Mes coordonnées de réception</h3>
            <p>
              Partagez ces informations avec la personne qui souhaite vous envoyer de l'argent.
            </p>
          </div>

          <ShieldCheck size={23} />
        </div>

        <div className="receive-detail-row">
          <div className="receive-detail-icon">
            <Wallet size={19} />
          </div>

          <div>
            <span>Nom du service</span>
            <strong>D-MONEY</strong>
          </div>

          <button
            type="button"
            onClick={() =>
              copyToClipboard("D-MONEY", "service")
            }
            aria-label="Copier le nom du service"
          >
            {copied === "service" ? (
              <Check size={17} />
            ) : (
              <Copy size={17} />
            )}
          </button>
        </div>

        <div className="receive-detail-row">
          <div className="receive-detail-icon">
            <Smartphone size={19} />
          </div>

          <div>
            <span>Numéro de compte</span>
            <strong>{accountNumber}</strong>
          </div>

          <button
            type="button"
            onClick={() =>
              copyToClipboard(accountNumber, "details")
            }
            aria-label="Copier le numéro de compte"
          >
            {copied === "details" ? (
              <Check size={17} />
            ) : (
              <Copy size={17} />
            )}
          </button>
        </div>

        <div className="receive-detail-row">
          <div className="receive-detail-icon">
            <User size={19} />
          </div>

          <div>
            <span>Devise du compte</span>
            <strong>DJF</strong>
          </div>
        </div>

      </section>

      {/* Payment Request */}
      <section className="receive-request-card">

        <div className="receive-section-heading">
          <div>
            <h3>Demander un paiement</h3>
            <p>
              Envoyez une demande de paiement simulée à un autre utilisateur.
            </p>
          </div>

          <div className="receive-request-icon">
            <Send size={22} />
          </div>
        </div>

        {error && (
          <div className="receive-alert error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="receive-alert success">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <form
          className="receive-request-form"
          onSubmit={handleCreateRequest}
        >

          <div className="receive-form-group">
            <label htmlFor="receive-amount">
              Montant demandé (DJF)
            </label>

            <input
              id="receive-amount"
              type="number"
              min="1"
              step="1"
              placeholder="Ex. 5000"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              required
            />
          </div>

          <div className="receive-form-group">
            <label htmlFor="receive-phone">
              Numéro de téléphone de l'expéditeur
            </label>

            <input
              id="receive-phone"
              type="tel"
              placeholder="Ex. +253 77 123 456"
              value={phone}
              onChange={(event) =>
                setPhone(event.target.value)
              }
              required
            />
          </div>

          <div className="receive-form-group">
            <label htmlFor="receive-description">
              Description (facultatif)
            </label>

            <input
              id="receive-description"
              type="text"
              placeholder="Ex. Paiement d'une facture"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
            />
          </div>

          <button
            type="submit"
            className="receive-submit-button"
          >
            <Send size={17} />
            Créer une demande de paiement
          </button>

          <p className="receive-demo-note">
            <ShieldCheck size={15} />
            Mode démo : aucune notification réelle n'est envoyée.
          </p>

        </form>

      </section>

      {/* Payment Requests History */}
      <section className="receive-history-section">

        <div className="receive-section-heading">
          <div>
            <h3>Mes demandes de paiement</h3>
            <p>
              Suivez les paiements que vous avez demandés.
            </p>
          </div>

          <span className="receive-request-count">
            {requests.length}
          </span>
        </div>

        {requests.length === 0 ? (

          <div className="receive-empty-state">
            <div>
              <Clock size={27} />
            </div>

            <h4>Aucune demande de paiement</h4>

            <p>
              Vos demandes de paiement apparaîtront ici.
            </p>
          </div>

        ) : (

          <div className="receive-request-list">

            {requests.map((request) => (

              <div
                className="receive-request-item"
                key={request.id}
              >

                <div className="receive-request-item-icon">
                  <ArrowDownLeft size={20} />
                </div>

                <div className="receive-request-item-info">

                  <strong>{request.phone}</strong>

                  <span>{request.description}</span>

                  <small>
                    {request.date} · {request.time}
                  </small>

                  <small>
                    Référence : {request.id}
                  </small>

                </div>

                <div className="receive-request-item-action">

                  <strong>
                    +{formatMoney(request.amount)} DJF
                  </strong>

                  <span
                    className={`receive-request-status ${
                      request.status === "Terminé"
                        ? "completed"
                        : request.status === "Annulé"
                          ? "cancelled"
                          : "pending"
                    }`}
                  >
                    {request.status}
                  </span>

                  {request.status === "En attente" && (

                    <div className="receive-request-buttons">

                      <button
                        type="button"
                        className="receive-confirm-button"
                        disabled={processingId === request.id}
                        onClick={() =>
                          handleConfirmPayment(request)
                        }
                      >
                        <Check size={14} />
                        Confirmer
                      </button>

                      <button
                        type="button"
                        className="receive-cancel-button"
                        onClick={() =>
                          handleCancelRequest(request.id)
                        }
                      >
                        Annuler
                      </button>

                    </div>

                  )}

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

      {/* Demo Notice */}
      <div className="receive-security-note">
        <ShieldCheck size={20} />

        <div>
          <strong>Paiements sécurisés</strong>
          <p>
            Cette fonctionnalité fonctionne en mode démonstration.
            Les demandes ne déclenchent aucun transfert réel.
          </p>
        </div>
      </div>

    </div>
  );
}

// Small QR heading icon
function QrCodeIcon() {
  return (
    <div className="receive-qr-icon">
      <Wallet size={20} />
    </div>
  );
}
