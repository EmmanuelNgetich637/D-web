
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  transactions as initialTransactions,
  wallet,
} from "../data/mockData";

const TransactionContext = createContext(null);

// Local storage keys
const TRANSACTIONS_KEY = "dmoney_transactions_v1";
const BALANCE_KEY = "dmoney_balance_v1";

// Safely read saved data
const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);

    return saved !== null
      ? JSON.parse(saved)
      : fallback;
  } catch {
    return fallback;
  }
};

// Normalize French and English labels
const normalizeText = (value = "") =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// Transaction types
const incomingTypes = [
  "reception d'argent",
  "depot",
  "recharge",
  "income",
];

const outgoingTypes = [
  "envoi d'argent",
  "retrait",
  "paiement",
  "expense",
];

// Successful transaction statuses
const completedStatuses = [
  "termine",
  "completed",
  "complete",
  "reussi",
  "success",
];

export function TransactionProvider({ children }) {
  // Restore transactions from localStorage
  const [transactions, setTransactions] = useState(() => {
    const saved = readStorage(
      TRANSACTIONS_KEY,
      initialTransactions
    );

    return Array.isArray(saved)
      ? saved
      : initialTransactions;
  });

  // Restore wallet balance from localStorage
  const [balance, setBalance] = useState(() => {
    const saved = readStorage(
      BALANCE_KEY,
      wallet.balance
    );

    return Number.isFinite(Number(saved))
      ? Number(saved)
      : wallet.balance;
  });

  // Persist transactions whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(
        TRANSACTIONS_KEY,
        JSON.stringify(transactions)
      );
    } catch (error) {
      console.error(
        "Impossible de sauvegarder les transactions:",
        error
      );
    }
  }, [transactions]);

  // Persist balance whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(
        BALANCE_KEY,
        JSON.stringify(balance)
      );
    } catch (error) {
      console.error(
        "Impossible de sauvegarder le solde:",
        error
      );
    }
  }, [balance]);

  // Add a transaction
  const addTransaction = useCallback((transaction) => {
    const newTransaction = {
      ...transaction,
      id:
        transaction.id ||
        `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date:
        transaction.date ||
        new Date().toISOString(),
      status:
        transaction.status ||
        "Terminé",
      amount: Math.abs(Number(transaction.amount) || 0),
    };

    const type = normalizeText(newTransaction.type);
    const status = normalizeText(newTransaction.status);
    const amount = newTransaction.amount;

    // Save the transaction
    setTransactions((previous) => [
      newTransaction,
      ...previous,
    ]);

    // Only completed transactions affect the wallet
    if (
      !completedStatuses.includes(status) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return newTransaction;
    }

    // Incoming money increases the balance
    if (incomingTypes.includes(type)) {
      setBalance((previous) => previous + amount);
    }

    // Outgoing money decreases the balance
    if (outgoingTypes.includes(type)) {
      setBalance((previous) => previous - amount);
    }

    return newTransaction;
  }, []);

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        balance,
        addTransaction,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const context = useContext(TransactionContext);

  if (!context) {
    throw new Error(
      "useTransactions doit être utilisé dans TransactionProvider."
    );
  }

  return context;
}
