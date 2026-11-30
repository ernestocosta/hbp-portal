/**
 * Client HTTP do Portal Corporativo HBP.
 * Consome a API REST do backend Node.js + Postgres.
 */

const BASE_URL = ""; // mesmo origin — nginx faz proxy /api → backend

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface SystemEntry {
  id: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  category_id: string;
  visible: boolean;
  origin?: string;
  created_at?: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const config: RequestInit = {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(`${BASE_URL}/api${path}`, config);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Erro ${response.status}`);
  }

  return response.json();
}

export const api = {
  auth: {
    login: (username: string, password: string) =>
      request<{ user: { id: string; username: string; displayName: string } }>(
        "/auth/login",
        { method: "POST", body: JSON.stringify({ username, password }) }
      ),

    logout: () =>
      request<{ message: string }>("/auth/logout", { method: "POST" }),

    me: () =>
      request<{ user: { id: string; username: string; displayName: string } }>(
        "/auth/me"
      ),
  },

  public: {
    categories: () => request<Category[]>("/public/categories"),
    systems: () => request<SystemEntry[]>("/public/systems"),
  },

  categories: {
    list: () => request<Category[]>("/admin/categories"),
    create: (data: Partial<Category>) =>
      request<Category>("/admin/categories", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<Category>) =>
      request<Category>(`/admin/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/admin/categories/${id}`, {
        method: "DELETE",
      }),
  },

  systems: {
    list: () => request<SystemEntry[]>("/admin/systems"),
    create: (data: Partial<SystemEntry>) =>
      request<SystemEntry>("/admin/systems", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<SystemEntry>) =>
      request<SystemEntry>(`/admin/systems/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/admin/systems/${id}`, {
        method: "DELETE",
      }),
  },
};
