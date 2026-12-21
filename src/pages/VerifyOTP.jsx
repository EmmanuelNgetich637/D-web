
import { useState } from "react";
import { ArrowRight, MessageSquare, ShieldCheck } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";

export default function VerifyOTP({ phone, onVerified, onBack }) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Veuillez saisir les 6 chiffres du code.");
      return;
    }

    if (otp !== "123456") {
      setError("Code incorrect. Veuillez réessayer.");
      return;
    }

    onVerified();
  };

  return (
    <AuthLayout
      title="Vérification du numéro"
      subtitle="Vérifiez votre numéro pour continuer."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="otp-message-icon">
          <MessageSquare size={25} />
        </div>

        <p className="otp-description">
          Un code de vérification simulé a été envoyé au numéro :
        </p>

        <strong className="otp-phone">{phone}</strong>

        <div className="auth-field otp-field">
          <label htmlFor="otp-code">Code de vérification</label>

          <input
            id="otp-code"
            className="otp-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError("");
            }}
            required
          />
        </div>

        <div className="demo-notice">
          <ShieldCheck size={15} />
          <span>Code de démonstration : 123456</span>
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-submit">
          Vérifier le numéro <ArrowRight size={18} />
        </button>

        <p className="auth-switch">
          <button type="button" onClick={onBack}>
            Retour à l'inscription
          </button>
        </p>
      </form>
    </AuthLayout>
  );
}
