
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-layout">
      <header className="auth-brand-panel">
        <div className="auth-brand">
          <div className="auth-brand-icon">D</div>
          <span>D-MONEY</span>
        </div>

        <span className="auth-brand-tagline">
          Votre portefeuille numérique
        </span>
      </header>

      <main className="auth-form-panel">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <div className="auth-brand-icon">D</div>
            <strong>D-MONEY</strong>
          </div>

          <div className="auth-heading">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          {children}

          <div className="auth-security-note">
            <ShieldCheck size={15} />
            <span>Interface de démonstration uniquement</span>
          </div>
        </div>
      </main>

      <footer className="auth-brand-footer">
        D-MONEY · Version éducative de démonstration
      </footer>
    </div>
  );
}
