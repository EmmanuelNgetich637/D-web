
import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";

export default function ForgotPIN({ onBack }) {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!/^\d{8}$/.test(phone)) {
      setSuccess(false);
      setMessage("Veuillez saisir un numéro valide de 8 chiffres.");
      return;
    }

    setSuccess(true);
    setMessage(
      "Demande de démonstration enregistrée. Aucun SMS réel n'a été envoyé."
    );
  };

  return (
    <AuthLayout
      title="Réinitialiser le code PIN"
      subtitle="Saisissez votre numéro de téléphone enregistré pour continuer."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="register-section-label">
          <ShieldCheck size={16} />
          <span>Vérification du compte</span>
        </div>

        <div className="auth-field">
          <label htmlFor="reset-phone">Numéro de téléphone</label>

          <div className="phone-input">
            <div className="country-code">
              <span>🇩🇯</span>
              <strong>+253</strong>
            </div>

            <input
              id="reset-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="Votre numéro de téléphone"
              value={phone}
              maxLength={8}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 8));
                setMessage("");
                setSuccess(false);
              }}
              required
            />
          </div>
        </div>

        {message && (
          <p className={success ? "auth-success" : "auth-error"}>
            {message}
          </p>
        )}

        <button type="submit" className="auth-submit">
          Continuer <ArrowRight size={18} />
        </button>

        <p className="auth-switch">
          <button type="button" onClick={onBack}>
            Retour à la connexion
          </button>
        </p>

        <p className="demo-notice">
          Cette fonctionnalité est simulée. Aucun code PIN ne sera réellement
          réinitialisé.
        </p>
      </form>
    </AuthLayout>
  );
}
