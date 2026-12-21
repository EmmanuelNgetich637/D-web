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

import { useAuth } from "./AuthContext";

const TransactionContext = createContext(null);

const TRANSACTIONS_KEY = "dmoney_transactions_v1";
const BALANCE_KEY = "dmoney_balance_v1";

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

const normalizeText = (value = "") =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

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

const completedStatuses = [
  "termine",
  "completed",
  "complete",
  "reussi",
  "success",
];

export function TransactionProvider({ children }) {
  const { user } = useAuth();

  // Each authenticated account gets its own local storage namespace.
  const accountKey = user?.id
    ? encodeURIComponent(String(user.id))
    : "guest";

  const transactionsStorageKey =
    `${TRANSACTIONS_KEY}:${accountKey}`;

  const balanceStorageKey =
    `${BALANCE_KEY}:${accountKey}`;

  const [transactions, setTransactions] = useState(initialTransactions);
  const [balance, setBalance] = useState(wallet.balance);
  const [loadedAccountKey, setLoadedAccountKey] = useState(null);

  // Load the selected account's wallet whenever the account changes.
  useEffect(() => {
    const fallbackTransactions =
      accountKey === "guest" ? initialTransactions : [];

    const fallbackBalance =
      accountKey === "guest" ? wallet.balance : 0;

    const savedTransactions = readStorage(
      transactionsStorageKey,
      fallbackTransactions
    );

    const savedBalance = readStorage(
      balanceStorageKey,
      fallbackBalance
    );

    setTransactions(
      Array.isArray(savedTransactions)
        ? savedTransactions
        : fallbackTransactions
    );

    setBalance(
      Number.isFinite(Number(savedBalance))
        ? Number(savedBalance)
        : fallbackBalance
    );

    setLoadedAccountKey(accountKey);
  }, [
    accountKey,
    transactionsStorageKey,
    balanceStorageKey,
  ]);

  // Do not save old account data under a newly selected account.
  useEffect(() => {
    if (loadedAccountKey !== accountKey) return;

    try {
      localStorage.setItem(
        transactionsStorageKey,
        JSON.stringify(transactions)
      );
    } catch (error) {
      console.error(
        "Impossible de sauvegarder les transactions:",
        error
      );
    }
  }, [
    accountKey,
    loadedAccountKey,
    transactionsStorageKey,
    transactions,
  ]);

  useEffect(() => {
    if (loadedAccountKey !== accountKey) return;

    try {
      localStorage.setItem(
        balanceStorageKey,
        JSON.stringify(balance)
      );
    } catch (error) {
      console.error(
        "Impossible de sauvegarder le solde:",
        error
      );
    }
  }, [
    accountKey,
    loadedAccountKey,
    balanceStorageKey,
    balance,
  ]);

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

    setTransactions((previous) => [
      newTransaction,
      ...previous,
    ]);

    if (
      !completedStatuses.includes(status) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return newTransaction;
    }

    if (incomingTypes.includes(type)) {
      setBalance((previous) => previous + amount);
    }

    if (outgoingTypes.includes(type)) {
      setBalance((previous) => previous - amount);
    }

    return newTransaction;
  }, []);

  // Avoid briefly displaying the previous account's data during a switch.
  const accountIsLoaded = loadedAccountKey === accountKey;

  return (
    <TransactionContext.Provider
      value={{
        transactions: accountIsLoaded
          ? transactions
          : accountKey === "guest"
            ? initialTransactions
            : [],
        balance: accountIsLoaded
          ? balance
          : accountKey === "guest"
            ? wallet.balance
            : 0,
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
