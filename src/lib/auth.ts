/**
 * Autenticação administrativa do Portal Corporativo HBP.
 * Agora baseada em sessão de servidor (cookie httpOnly) — não mais localStorage.
 */
import { api } from "./api";

let cachedAuth: boolean | null = null;

export async function login(user: string, pass: string): Promise<boolean> {
  try {
    await api.auth.login(user, pass);
    cachedAuth = true;
    window.dispatchEvent(new CustomEvent("hbp:auth-changed"));
    return true;
  } catch {
    return false;
  }
}

export async function logout(): Promise<void> {
  try {
    await api.auth.logout();
  } catch {
    // ignorar
  }
  cachedAuth = false;
  window.dispatchEvent(new CustomEvent("hbp:auth-changed"));
}

/**
 * Verifica autenticação consultando a API.
 * Retorna o estado em cache se já foi verificado; caso contrário consulta /auth/me.
 */
export async function checkAuth(): Promise<boolean> {
  try {
    await api.auth.me();
    cachedAuth = true;
    return true;
  } catch {
    cachedAuth = false;
    return false;
  }
}

/** Estado síncrono — usar apenas após checkAuth. */
export function isAuthenticated(): boolean {
  return cachedAuth === true;
}
