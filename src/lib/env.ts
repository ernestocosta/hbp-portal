/**
 * Configuração de ambiente — Portal Corporativo HBP.
 *
 * Variáveis injetadas pelo Vite no build:
 *   VITE_INTRANET_URL  — URL base da intranet   (ex: http://SEU_SERVIDOR:8082)
 *   VITE_PORTAL_URL    — URL base do portal     (ex: http://SEU_SERVIDOR:8080)
 *
 * O ambiente corrente é detectado comparando window.location.origin
 * com os valores dessas variáveis. Se não configuradas, usa heurísticas de porta.
 */

export const INTRANET_URL = import.meta.env.VITE_INTRANET_URL ?? "";
export const PORTAL_URL   = import.meta.env.VITE_PORTAL_URL   ?? "";

/**
 * Retorna true se a URL/origem atual corresponde ao Portal.
 * Qualquer outra coisa é considerada Intranet.
 */
export function isPortal(): boolean {
  if (typeof window === "undefined") return false;
  const origin = window.location.origin;

  // Se VITE_PORTAL_URL estiver definida, compara diretamente
  if (PORTAL_URL) {
    try {
      const portalOrigin = new URL(PORTAL_URL).origin;
      if (origin === portalOrigin) return true;
    } catch {
      // URL inválida — ignora e cai no fallback
    }
  }

  // Fallback: porta 8080 = portal, qualquer outra = intranet
  return window.location.port === "8080";
}

export function isIntranet(): boolean {
  return !isPortal();
}

/** URL para onde o botão de alternância deve navegar */
export function getSwitchUrl(): string {
  if (isPortal()) {
    // Estou no Portal → link para Intranet
    return INTRANET_URL || "#";
  } else {
    // Estou na Intranet → link para Portal
    return PORTAL_URL || "#";
  }
}

/** Rótulo do botão de alternância */
export function getSwitchLabel(): string {
  return isPortal() ? "Ir para Intranet" : "Ir para Portal";
}
