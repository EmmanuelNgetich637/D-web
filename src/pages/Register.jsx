
import { useState } from "react";
import { ArrowRight, UserRound, ShieldCheck } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";

export default function Register({ onLogin, onContinue }) {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    pin: "",
    confirmPin: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const phone = form.phone.trim();

    if (!firstName || !lastName) {
      setError("Veuillez saisir votre prénom et votre nom.");
      return;
    }

    if (!/^\d{8}$/.test(phone)) {
      setError("Veuillez saisir un numéro de téléphone valide de 8 chiffres.");
      return;
    }

    if (!/^\d{4}$/.test(form.pin)) {
      setError("Le code PIN doit contenir exactement 4 chiffres.");
      return;
    }

    if (form.pin !== form.confirmPin) {
      setError("Les deux codes PIN ne correspondent pas.");
      return;
    }

    setSubmitting(true);

    try {
      onContinue({
        firstName,
        lastName,
        phone: `+253${phone}`,
        pin: form.pin,
      });
    } catch {
      setError("Impossible de continuer. Veuillez réessayer.");
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Complétez les informations pour découvrir notre expérience de portefeuille numérique."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="register-section-label">
          <UserRound size={16} />
          <span>Informations personnelles</span>
        </div>

        <div className="auth-two-columns">
          <AuthInput
            label="Prénom"
            placeholder="Votre prénom"
            value={form.firstName}
            onChange={(e) =>
              updateField("firstName", e.target.value)
            }
          />

          <AuthInput
            label="Nom"
            placeholder="Votre nom"
            value={form.lastName}
            onChange={(e) =>
              updateField("lastName", e.target.value)
            }
          />
        </div>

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
              value={form.phone}
              maxLength={8}
              onChange={(e) =>
                updateField(
                  "phone",
                  e.target.value.replace(/\D/g, "").slice(0, 8)
                )
              }
              required
            />
          </div>
        </div>

        <div className="register-section-label register-security-label">
          <ShieldCheck size={16} />
          <span>Sécurité du compte</span>
        </div>

        <AuthInput
          label="Créer un code PIN"
          type="password"
          placeholder="4 chiffres"
          value={form.pin}
          maxLength={4}
          onChange={(e) =>
            updateField(
              "pin",
              e.target.value.replace(/\D/g, "").slice(0, 4)
            )
          }
        />

        <AuthInput
          label="Confirmer le code PIN"
          type="password"
          placeholder="Confirmer votre code PIN"
          value={form.confirmPin}
          maxLength={4}
          onChange={(e) =>
            updateField(
              "confirmPin",
              e.target.value.replace(/\D/g, "").slice(0, 4)
            )
          }
        />

        {error && <p className="auth-error">{error}</p>}

        <button
          type="submit"
          className="auth-submit"
          disabled={submitting}
        >
          {submitting ? "Veuillez patienter..." : "Continuer"}
          {!submitting && <ArrowRight size={18} />}
        </button>

        <p className="auth-switch">
          Vous avez déjà un compte ?
          <button type="button" onClick={onLogin}>
            Se connecter
          </button>
        </p>

        <p className="demo-notice">
          Application en cours de développement. Protégez votre code PIN
          et ne le partagez avec personne.
        </p>
      </form>
    </AuthLayout>
  );
}
