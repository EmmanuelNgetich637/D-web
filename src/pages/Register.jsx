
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

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("Veuillez saisir votre nom et votre prénom.");
      return;
    }

    if (!/^\d{8}$/.test(form.phone)) {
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

    onContinue({
      ...form,
      phone: `+253 ${form.phone}`,
    });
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
                  e.target.value.replace(/\D/g, "")
                )
              }
              required
            />
          </div>
        </div>

        <div className="register-section-label register-security-label">
          <ShieldCheck size={16} />
          <span>Code de sécurité de démonstration</span>
        </div>

        <AuthInput
          label="Créer un code PIN"
          type="password"
          placeholder="4 chiffres"
          value={form.pin}
          maxLength={4}
          onChange={(e) =>
            updateField("pin", e.target.value.replace(/\D/g, ""))
          }
        />

        <AuthInput
          label="Confirmer le code PIN"
          type="password"
          placeholder="Confirmer votre code PIN"
          value={form.confirmPin}
          maxLength={4}
          onChange={(e) =>
            updateField("confirmPin", e.target.value.replace(/\D/g, ""))
          }
        />

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-submit">
          Continuer <ArrowRight size={18} />
        </button>

        <p className="auth-switch">
          Vous avez déjà un compte ?
          <button type="button" onClick={onLogin}>
            Se connecter
          </button>
        </p>

        <p className="demo-notice">
          Démonstration uniquement. N'utilisez pas un véritable code PIN
          ou des informations confidentielles.
        </p>
      </form>
    </AuthLayout>
  );
}
