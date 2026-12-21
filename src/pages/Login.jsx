import { useState } from "react";
import { ArrowRight, Phone, ShieldCheck } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";
import { useAuth } from "../context/AuthContext";

export default function Login({ onRegister, onForgotPIN, onSuccess }) {
  const { login, verifyTestOTP } = useAuth();

  const [step, setStep] = useState("credentials");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handlePhoneChange = (value) => {
    setPhone(value.replace(/\D/g, "").slice(0, 8));
    setError("");
  };

  const handlePinChange = (value) => {
    setPin(value.replace(/\D/g, "").slice(0, 4));
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{8}$/.test(phone)) {
      setError("Veuillez saisir un numéro de téléphone valide de 8 chiffres.");
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setError("Votre code PIN doit contenir exactement 4 chiffres.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await login(`+253${phone}`, pin, remember);

      if (response.requiresVerification) {
        setChallengeToken(response.challengeToken);
        setGeneratedOtp(response.otp);
        setOtp("");
        setStep("verification");
        return;
      }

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

  const handleVerification = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Le code de vérification doit contenir 6 chiffres.");
      return;
    }

    setSubmitting(true);

    try {
      await verifyTestOTP(
        challengeToken,
        phone,
        pin,
        otp,
        remember
      );

      onSuccess();
    } catch (err) {
      setError(
        err.message ||
          "Vérification impossible. Vérifiez le code et réessayez."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const returnToLogin = () => {
    setStep("credentials");
    setOtp("");
    setChallengeToken("");
    setGeneratedOtp("");
    setError("");
  };

  return (
    <AuthLayout
      title={
        step === "verification"
          ? "Vérification de votre numéro"
          : "Bienvenue !"
      }
      subtitle={
        step === "verification"
          ? "Confirmez votre numéro pour continuer."
          : "Saisissez vos identifiants pour accéder à votre portefeuille."
      }
    >
      {step === "credentials" ? (
        <form className="auth-form" onSubmit={handleLogin}>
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
                onChange={(e) => handlePhoneChange(e.target.value)}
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
            onChange={(e) => handlePinChange(e.target.value)}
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
            Utilisez votre numéro de téléphone et votre code PIN pour accéder
            à votre portefeuille.
          </p>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleVerification}>
          <div className="otp-message-icon">
            <ShieldCheck size={28} />
          </div>

          <p className="otp-description">
            Un code de vérification a été généré pour le numéro :
          </p>

          <p className="otp-phone">+253 {phone}</p>

          <div className="auth-success">
            Code de vérification : <strong>{generatedOtp}</strong>
          </div>

          <AuthInput
            label="Code de vérification"
            type="text"
            placeholder="Saisissez les 6 chiffres"
            value={otp}
            maxLength={6}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError("");
            }}
          />

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={submitting}
          >
            {submitting ? "Vérification..." : "Vérifier et continuer"}
            {!submitting && <ArrowRight size={18} />}
          </button>

          <button
            type="button"
            className="auth-link"
            disabled={submitting}
            onClick={returnToLogin}
          >
            Modifier le numéro ou le PIN
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
