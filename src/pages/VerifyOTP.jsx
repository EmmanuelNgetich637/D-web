import { useCallback, useEffect, useState } from "react";

import {
  ArrowRight,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import { apiRequest } from "../lib/api";

export default function VerifyOTP({
  registration,
  onVerified,
  onBack,
}) {
  const [otp, setOtp] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [linkToken, setLinkToken] = useState("");
  const [linked, setLinked] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [checkingLink, setCheckingLink] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const requestOTP = useCallback(async (token) => {
    try {
      setError("");
      setOtpSent(false);

      await apiRequest("/api/auth/register/request-otp", {
        method: "POST",
        body: JSON.stringify({
          firstName: registration.firstName,
          lastName: registration.lastName,
          phone: registration.phone,
          pin: registration.pin,
          telegramLinkToken: token,
        }),
      });

      setOtpSent(true);
    } catch (err) {
      setError(err.message || "Impossible d'envoyer le code OTP.");
    }
  }, [registration]);

  // CREATE TELEGRAM LINK AND CHECK CONNECTION STATUS
  useEffect(() => {
    let active = true;
    let intervalId;
    let checking = false;
    let otpRequestStarted = false;

    async function startTelegramLink() {
      try {
        setCheckingLink(true);
        setError("");
        setLinked(false);
        setOtpSent(false);
        setTelegramLink("");
        setLinkToken("");

        const response = await apiRequest("/api/telegram/link", {
          method: "POST",
          body: JSON.stringify({
            phone: registration.phone,
          }),
        });

        if (!active) return;

        setTelegramLink(response.link);
        setLinkToken(response.token);
        setCheckingLink(false);

        const checkStatus = async () => {
          if (!active || checking || otpRequestStarted) return;

          checking = true;

          try {
            const status = await apiRequest(
              "/api/telegram/link/status",
              {
                method: "POST",
                body: JSON.stringify({
                  token: response.token,
                }),
              }
            );

            if (!active) return;

            if (status.linked && !otpRequestStarted) {
              otpRequestStarted = true;
              clearInterval(intervalId);

              setLinked(true);
              setCheckingLink(false);

              await requestOTP(response.token);
            } else if (status.expired) {
              clearInterval(intervalId);
              setCheckingLink(false);

              setError(
                "Le lien Telegram a expiré. Veuillez en générer un nouveau."
              );
            }
          } catch (err) {
            if (active) {
              setError(
                err.message ||
                  "Impossible de vérifier la connexion Telegram."
              );
            }
          } finally {
            checking = false;
          }
        };

        intervalId = setInterval(checkStatus, 3000);
        await checkStatus();
      } catch (err) {
        if (active) {
          setCheckingLink(false);
          setError(
            err.message || "Impossible de créer le lien Telegram."
          );
        }
      }
    }

    startTelegramLink();

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [registration, retryKey, requestOTP]);

  // VERIFY THE REAL TELEGRAM OTP
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Veuillez saisir les 6 chiffres du code.");
      return;
    }

    if (!otpSent) {
      setError("Veuillez d'abord recevoir votre code sur Telegram.");
      return;
    }

    setVerifying(true);

    try {
      const response = await apiRequest(
        "/api/auth/register/verify-otp",
        {
          method: "POST",
          body: JSON.stringify({
            phone: registration.phone,
            otp,
          }),
        }
      );

      onVerified(response);
    } catch (err) {
      setError(err.message || "Code incorrect. Veuillez réessayer.");
    } finally {
      setVerifying(false);
    }
  };

  const handleRetry = () => {
    setOtp("");
    setError("");
    setRetryKey((prev) => prev + 1);
  };

  const handleResendOTP = async () => {
    if (!linkToken || !linked) return;

    setOtp("");
    await requestOTP(linkToken);
  };

  return (
    <AuthLayout
      title="Vérification du numéro"
      subtitle="Connectez votre compte Telegram pour recevoir votre code de vérification."
    >
      <div className="auth-form">
        <div className="otp-message-icon">
          <MessageSquare size={25} />
        </div>

        <p className="otp-description">
          Numéro de téléphone associé à votre inscription :
        </p>

        <strong className="otp-phone">
          {registration.phone}
        </strong>

        <div className="register-section-label">
          <ShieldCheck size={16} />
          <span>Connexion sécurisée avec Telegram</span>
        </div>

        {!linked && (
          <>
            <p className="otp-description">
              Ouvrez le bot D-MONEY sur Telegram et appuyez sur
              START pour associer votre compte.
            </p>

            {telegramLink && (
              <a
                href={telegramLink}
                target="_blank"
                rel="noopener noreferrer"
                className="auth-submit"
                style={{
                  textDecoration: "none",
                  justifyContent: "center",
                }}
              >
                Ouvrir Telegram
                <ExternalLink size={18} />
              </a>
            )}

            {checkingLink && (
              <p className="auth-info-note">
                En attente de la connexion à votre compte Telegram...
              </p>
            )}
          </>
        )}

        {linked && (
          <div className="auth-info-note">
            <ShieldCheck size={16} />
            <span>
              Telegram connecté. Vérifiez vos messages pour
              récupérer votre code OTP.
            </span>
          </div>
        )}

        {otpSent && (
          <form onSubmit={handleSubmit}>
            <p className="otp-description">
              Un code de vérification à 6 chiffres a été envoyé
              à votre compte Telegram.
            </p>

            <div className="auth-field otp-field">
              <label htmlFor="otp-code">
                Code de vérification
              </label>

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
                  setOtp(
                    e.target.value.replace(/\D/g, "").slice(0, 6)
                  );
                  setError("");
                }}
                required
              />
            </div>

            <button
              type="submit"
              className="auth-submit"
              disabled={verifying}
            >
              {verifying ? "Vérification..." : "Vérifier le numéro"}
              {!verifying && <ArrowRight size={18} />}
            </button>

            <p className="auth-switch">
              Vous n'avez pas reçu le code ?
              <button
                type="button"
                onClick={handleResendOTP}
              >
                Renvoyer le code
              </button>
            </p>
          </form>
        )}

        {error && <p className="auth-error">{error}</p>}

        {!telegramLink && !checkingLink && (
          <button
            type="button"
            className="auth-submit"
            onClick={handleRetry}
          >
            Réessayer
            <RefreshCw size={17} />
          </button>
        )}

        {telegramLink && !linked && !checkingLink && (
          <button
            type="button"
            className="auth-switch"
            onClick={handleRetry}
          >
            Générer un nouveau lien Telegram
          </button>
        )}

        <p className="auth-switch">
          <button type="button" onClick={onBack}>
            Retour à l'inscription
          </button>
        </p>

        <p className="auth-info-note">
          Ne partagez jamais votre code de vérification ou votre
          code PIN avec une autre personne.
        </p>
      </div>
    </AuthLayout>
  );
}
