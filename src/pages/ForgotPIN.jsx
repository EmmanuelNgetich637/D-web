
import { ArrowLeft, ShieldCheck } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";

export default function ForgotPIN({ onBack }) {
  return (
    <AuthLayout
      title="Réinitialiser le code PIN"
      subtitle="La récupération sécurisée de votre code PIN sera bientôt disponible."
    >
      <div className="auth-form">
        <div className="register-section-label">
          <ShieldCheck size={16} />
          <span>Sécurité du compte</span>
        </div>

        <div className="auth-info-note">
          <ShieldCheck size={18} />
          <span>
            Le service de réinitialisation du code PIN est
            actuellement en cours de développement.
          </span>
        </div>

        <p className="otp-description">
          Pour protéger votre compte, nous ajouterons une
          procédure de vérification via Telegram avant de
          permettre la création d'un nouveau code PIN.
        </p>

        <button
          type="button"
          className="auth-submit"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Retour à la connexion
        </button>
      </div>
    </AuthLayout>
  );
}
