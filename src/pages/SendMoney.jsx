
import { useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Receipt,
  ShieldCheck,
  User,
  Wallet,
} from "lucide-react";

import { useTransactions } from "../context/TransactionContext";
import "../styles/Transfer.css";

const contacts = [
  { name: "Ahmed Hassan", phone: "77123456" },
  { name: "Fatima Ali", phone: "77876543" },
  { name: "Mohamed Omar", phone: "77234567" },
];

const FRAIS_ESTIMES = 50;

const formatMoney = (value) =>
  Math.round(value).toLocaleString("fr-FR");

export default function SendMoney({ onBack }) {
  const { balance, addTransaction } = useTransactions();

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [transactionDate, setTransactionDate] = useState(null);

  const montant = Number(amount);
  const total = montant + FRAIS_ESTIMES;

  const selectContact = (contact) => {
    setRecipientName(contact.name);
    setPhone(contact.phone);
    setError("");
  };

  const validateTransfer = () => {
    setError("");

    if (!recipientName.trim()) {
      setError("Veuillez saisir le nom du bénéficiaire.");
      return;
    }

    if (!/^\d{8}$/.test(phone)) {
      setError("Le numéro doit contenir exactement 8 chiffres.");
      return;
    }

    if (!Number.isSafeInteger(montant) || montant < 100) {
      setError("Le montant minimum est de 100 DJF.");
      return;
    }

    if (total > balance) {
      setError("Votre solde est insuffisant pour effectuer cette opération.");
      return;
    }

    setStep("confirmation");
  };

  const confirmTransfer = () => {
    if (total > balance) {
      setError("Solde insuffisant.");
      setStep("form");
      return;
    }

    const reference = `DM-${Date.now().toString().slice(-8)}`;
    const date = new Date();

    addTransaction({
      id: reference,
      name: recipientName.trim(),
      description: `Transfert envoyé au ${phone}`,
      phone,
      amount: total,
      type: "Envoi d'argent",
      status: "Terminé",
      date: date.toISOString(),
    });

    setReceiptNumber(reference);
    setTransactionDate(date);
    setStep("success");
  };

  const resetForm = () => {
    setRecipientName("");
    setPhone("");
    setAmount("");
    setError("");
    setStep("form");
    setReceiptNumber("");
    setTransactionDate(null);
  };

  return (
    <div className="transfer-page">
      <div className="transfer-heading">
        <div>
          <button
            type="button"
            className="transfer-back"
            onClick={onBack}
          >
            <ArrowLeft size={18} />
            Retour au tableau de bord
          </button>

          <h1>Envoyer de l'argent</h1>
          <p>Effectuez un transfert vers un autre compte D-Money.</p>
        </div>

        <div className="transfer-balance">
          <Wallet size={20} />
          <div>
            <span>Solde disponible</span>
            <strong>{formatMoney(balance)} DJF</strong>
          </div>
        </div>
      </div>

      {step === "form" && (
        <div className="transfer-grid">
          <section className="transfer-card">
            <div className="transfer-card-heading">
              <div className="transfer-icon">
                <User size={21} />
              </div>
              <div>
                <h2>Informations du bénéficiaire</h2>
                <p>Renseignez les coordonnées du destinataire.</p>
              </div>
            </div>

            <label htmlFor="recipientName">
              Nom du bénéficiaire
            </label>

            <input
              id="recipientName"
              type="text"
              placeholder="Ex. Ahmed Hassan"
              value={recipientName}
              onChange={(e) => {
                setRecipientName(e.target.value);
                setError("");
              }}
            />

            <label htmlFor="recipientPhone">
              Numéro de téléphone
            </label>

            <div className="transfer-phone-input">
              <span>+253</span>
              <input
                id="recipientPhone"
                type="tel"
                inputMode="numeric"
                maxLength={8}
                placeholder="77 123 456"
                value={phone}
                onChange={(e) => {
                  setPhone(
                    e.target.value.replace(/\D/g, "").slice(0, 8)
                  );
                  setError("");
                }}
              />
            </div>

            <div className="recent-contacts">
              <h3>Bénéficiaires récents</h3>

              {contacts.map((contact) => (
                <button
                  type="button"
                  className="contact-option"
                  key={contact.phone}
                  onClick={() => selectContact(contact)}
                >
                  <div className="contact-avatar">
                    {contact.name.charAt(0)}
                  </div>

                  <div className="contact-details">
                    <strong>{contact.name}</strong>
                    <span>+253 {contact.phone}</span>
                  </div>

                  <ArrowRight size={17} />
                </button>
              ))}
            </div>
          </section>

          <section className="transfer-card">
            <div className="transfer-card-heading">
              <div className="transfer-icon">
                <CreditCard size={21} />
              </div>
              <div>
                <h2>Détails du transfert</h2>
                <p>Indiquez le montant à envoyer.</p>
              </div>
            </div>

            <label htmlFor="transferAmount">
              Montant à envoyer
            </label>

            <div className="transfer-amount-input">
              <input
                id="transferAmount"
                type="number"
                inputMode="numeric"
                min="100"
                step="1"
                placeholder="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError("");
                }}
              />
              <span>DJF</span>
            </div>

            <div className="amount-suggestions">
              {[500, 1000, 2000, 5000].map((value) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => {
                    setAmount(String(value));
                    setError("");
                  }}
                >
                  {formatMoney(value)}
                </button>
              ))}
            </div>

            <div className="transfer-summary">
              <div>
                <span>Montant du transfert</span>
                <strong>
                  {montant > 0 ? formatMoney(montant) : "0"} DJF
                </strong>
              </div>

              <div>
                <span>Frais de service estimés</span>
                <strong>{formatMoney(FRAIS_ESTIMES)} DJF</strong>
              </div>

              <div className="transfer-total">
                <span>Montant total à débiter</span>
                <strong>
                  {montant > 0 ? formatMoney(total) : "0"} DJF
                </strong>
              </div>
            </div>

            {error && (
              <div className="transfer-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="button"
              className="transfer-primary-button"
              onClick={validateTransfer}
            >
              Continuer
              <ArrowRight size={18} />
            </button>

            <div className="transfer-security-note">
              <ShieldCheck size={17} />
              <span>
                Simulation pédagogique : aucun argent réel ne sera transféré.
              </span>
            </div>
          </section>
        </div>
      )}

      {step === "confirmation" && (
        <section className="transfer-result-card">
          <div className="result-icon">
            <Receipt size={28} />
          </div>

          <h2>Confirmer le transfert</h2>
          <p>Vérifiez les informations avant de continuer.</p>

          <div className="confirmation-recipient">
            <div className="contact-avatar">
              {recipientName.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{recipientName}</strong>
              <span>+253 {phone}</span>
            </div>
          </div>

          <div className="confirmation-details">
            <div>
              <span>Montant envoyé</span>
              <strong>{formatMoney(montant)} DJF</strong>
            </div>

            <div>
              <span>Frais de service estimés</span>
              <strong>{formatMoney(FRAIS_ESTIMES)} DJF</strong>
            </div>

            <div className="transfer-total">
              <span>Total à débiter</span>
              <strong>{formatMoney(total)} DJF</strong>
            </div>

            <div>
              <span>Solde après opération</span>
              <strong>{formatMoney(balance - total)} DJF</strong>
            </div>
          </div>

          <div className="confirmation-warning">
            <ShieldCheck size={18} />
            Cette opération est une simulation. Aucun transfert réel ne sera effectué.
          </div>

          {error && (
            <div className="transfer-error" role="alert">
              {error}
            </div>
          )}

          <div className="confirmation-actions">
            <button
              type="button"
              className="transfer-secondary-button"
              onClick={() => {
                setError("");
                setStep("form");
              }}
            >
              <ArrowLeft size={17} />
              Modifier
            </button>

            <button
              type="button"
              className="transfer-primary-button"
              onClick={confirmTransfer}
            >
              Confirmer le transfert
              <ArrowRight size={17} />
            </button>
          </div>
        </section>
      )}

      {step === "success" && (
        <section className="transfer-result-card transfer-success">
          <div className="success-icon">
            <CheckCircle2 size={42} />
          </div>

          <h2>Demande enregistrée !</h2>
          <p>
            L'opération a été enregistrée dans votre historique. Aucun transfert réel de fonds n'a été effectué.
          </p>

          <div className="receipt-box">
            <div className="receipt-brand">
              <Wallet size={22} />
              <strong>D-Money</strong>
            </div>

            <div className="receipt-status">
              <CheckCircle2 size={17} />
              Opération simulée
            </div>

            <div className="receipt-amount">
              <span>Montant total débité</span>
              <strong>{formatMoney(total)} DJF</strong>
            </div>

            <div className="receipt-line">
              <span>Bénéficiaire</span>
              <strong>{recipientName}</strong>
            </div>

            <div className="receipt-line">
              <span>Téléphone</span>
              <strong>+253 {phone}</strong>
            </div>

            <div className="receipt-line">
              <span>Montant envoyé</span>
              <strong>{formatMoney(montant)} DJF</strong>
            </div>

            <div className="receipt-line">
              <span>Frais de service estimés</span>
              <strong>{formatMoney(FRAIS_ESTIMES)} DJF</strong>
            </div>

            <div className="receipt-line">
              <span>Référence</span>
              <strong>{receiptNumber}</strong>
            </div>

            <div className="receipt-line">
              <span>Date</span>
              <strong>
                {transactionDate?.toLocaleString("fr-FR")}
              </strong>
            </div>
          </div>

          <button
            type="button"
            className="transfer-primary-button"
            onClick={resetForm}
          >
            Effectuer un autre transfert
          </button>

          <button
            type="button"
            className="transfer-text-button"
            onClick={onBack}
          >
            Retour au tableau de bord
          </button>
        </section>
      )}
    </div>
  );
}
