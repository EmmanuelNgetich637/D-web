const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000" : "")
).replace(/\/+$/, "");

export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("L'URL du serveur API n'est pas configurée.");
  }

  const {
    token,
    headers = {},
    ...fetchOptions
  } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Réponse invalide du serveur.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || "Une erreur est survenue. Veuillez réessayer."
    );
  }

  return data;
}

export { API_BASE_URL };
