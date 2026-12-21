
import { useState } from "react";

import { ArrowRight, Phone } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";
import { useAuth } from "../context/AuthContext";

export default function Login({
  onRegister,
  onForgotPIN,
  onSuccess,
}) {
  const { login } = useAuth();

  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{8}$/.test(phone)) {
      setError(
        "Veuillez saisir un numéro de téléphone valide de 8 chiffres."
      );
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setError("Votre code PIN doit contenir exactement 4 chiffres.");
      return;
    }

    setSubmitting(true);

    try {
      await login(`+253${phone}`, pin, remember);

      onSuccess();
    } catch (err) {
      setError(
        err.message ||
          "Connexion impossible. Vérifiez vos identifiants et réessayez."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Bienvenue !"
      subtitle="Saisissez vos identifiants pour accéder à votre portefeuille."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label>Numéro de téléphone</label>

          <div className="phone-input">
            <div className="country-code">
              <span>🇩🇯</span>
              <strong>+253</strong>
            </div>

            <input
              type="tel"
              inputMode="numeric"
              placeholder="Votre numéro de téléphone"
              value={phone}
              maxLength={8}
              onChange={(e) => {
                setPhone(
                  e.target.value.replace(/\D/g, "").slice(0, 8)
                );
                setError("");
              }}
              required
            />

            <Phone size={17} />
          </div>
        </div>

        <AuthInput
          label="Code PIN"
          type="password"
          placeholder="Saisissez votre code PIN à 4 chiffres"
          value={pin}
          maxLength={4}
          onChange={(e) => {
            setPin(
              e.target.value.replace(/\D/g, "").slice(0, 4)
            );
            setError("");
          }}
        />

        <div className="auth-options">
          <label className="remember-option">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Se souvenir de moi
          </label>

          <button
            type="button"
            className="auth-link"
            onClick={onForgotPIN}
          >
            Code PIN oublié ?
          </button>
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button
          type="submit"
          className="auth-submit"
          disabled={submitting}
        >
          {submitting ? "Connexion..." : "Se connecter"}
          {!submitting && <ArrowRight size={18} />}
        </button>

        <p className="auth-switch">
          Vous n'avez pas encore de compte ?
          <button type="button" onClick={onRegister}>
            Créer un compte
          </button>
        </p>

        <p className="auth-info-note">
          Utilisez le numéro et le code PIN associés à votre compte D-MONEY.
        </p>
      </form>
    </AuthLayout>
  );
}
