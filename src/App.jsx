
import { useState } from "react";

import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyOTP from "./pages/VerifyOTP";
import ForgotPIN from "./pages/ForgotPIN";
import Dashboard from "./pages/Dashboard";
import SendMoney from "./pages/SendMoney";
import ReceiveMoney from "./pages/ReceiveMoney";
import TransactionHistory from "./pages/TransactionHistory";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import { useAuth } from "./context/AuthContext";

export default function App() {
  const { user, loading, logout, establishSession } = useAuth();

  const [activePage, setActivePage] = useState("Tableau de bord");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authPage, setAuthPage] = useState("Login");
  const [registration, setRegistration] = useState(null);

  const isDashboard = activePage === "Tableau de bord";

  // COMPLETE REGISTRATION AFTER TELEGRAM OTP VERIFICATION
  const finishRegistration = (response) => {
    try {
      establishSession(response);

      setRegistration(null);
      setActivePage("Tableau de bord");
      setSidebarOpen(false);
      setAuthPage("Login");
    } catch (error) {
      console.error("Registration session error:", error);
    }
  };

  // WAIT FOR SAVED SESSION RESTORATION
  if (loading) {
    return (
      <div className="auth-loading">
        <p>Chargement de votre espace D-MONEY...</p>
      </div>
    );
  }

  // AUTHENTICATION
  if (!user) {
    if (authPage === "Register") {
      return (
        <Register
          onLogin={() => setAuthPage("Login")}
          onContinue={(data) => {
            setRegistration(data);
            setAuthPage("VerifyOTP");
          }}
        />
      );
    }

    if (authPage === "VerifyOTP") {
      if (!registration) {
        setAuthPage("Register");
        return null;
      }

      return (
        <VerifyOTP
          registration={registration}
          onBack={() => setAuthPage("Register")}
          onVerified={finishRegistration}
        />
      );
    }

    if (authPage === "ForgotPIN") {
      return <ForgotPIN onBack={() => setAuthPage("Login")} />;
    }

    return (
      <Login
        onRegister={() => setAuthPage("Register")}
        onForgotPIN={() => setAuthPage("ForgotPIN")}
        onSuccess={() => {
          setActivePage("Tableau de bord");
          setSidebarOpen(false);
        }}
      />
    );
  }

  // NAVIGATION
  const handleNavigation = (page) => {
    if (page === "Déconnexion") {
      logout();

      setAuthPage("Login");
      setActivePage("Tableau de bord");
      setSidebarOpen(false);
      setRegistration(null);

      return;
    }

    setActivePage(page);
    setSidebarOpen(false);
  };

  // PAGE CONTENT
  const renderPage = () => {
    switch (activePage) {
      case "Tableau de bord":
        return <Dashboard setActivePage={handleNavigation} />;

      case "Envoyer de l'argent":
        return (
          <SendMoney
            onBack={() => handleNavigation("Tableau de bord")}
          />
        );

      case "Recevoir de l'argent":
        return (
          <ReceiveMoney
            onBack={() => handleNavigation("Tableau de bord")}
          />
        );

      case "Historique":
      case "Historique des transactions":
        return (
          <TransactionHistory
            onBack={() => handleNavigation("Tableau de bord")}
          />
        );

      default:
        return (
          <div className="coming-soon">
            <h2>{activePage}</h2>

            <p>
              Ce service sera disponible dans une prochaine
              étape du développement.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() => handleNavigation("Tableau de bord")}
            >
              Retour au tableau de bord
            </button>
          </div>
        );
    }
  };

  // MAIN APPLICATION
  return (
    <div
      className={`app-layout ${
        isDashboard ? "dashboard-layout" : "inner-page-layout"
      }`}
    >
      <Sidebar
        activePage={activePage}
        setActivePage={handleNavigation}
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <main className="main-content">
        {!isDashboard && (
          <Header
            activePage={activePage}
            openSidebar={() => setSidebarOpen(true)}
          />
        )}

        <div
          className={
            isDashboard
              ? "page-content dashboard-page-content"
              : "page-content"
          }
        >
          {renderPage()}
        </div>
      </main>
    </div>
  );
}
