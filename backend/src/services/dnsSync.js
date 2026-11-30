/**
 * Sincronização automática do catálogo com os sistemas publicados no servidor.
 *
 * Como funciona:
 *  1. Lê as configurações do Nginx do servidor (montadas em /etc/nginx, somente leitura)
 *     e coleta todo server_name terminado no domínio institucional (ex.: *.exemplo.local).
 *  2. Para cada nome, confere se existe DNS (registro criado no AD).
 *     - Tem DNS e não está no portal  -> cadastra automaticamente.
 *  3. Para cada sistema do portal com endereço *.exemplo.local, confere o DNS.
 *     - DNS sumiu (NXDOMAIN) em 2 verificações seguidas -> oculta do portal.
 *     - DNS voltou e o sistema tinha sido ocultado pela sincronização -> mostra de novo.
 *
 * Sistemas ocultados manualmente pelo admin nunca são reexibidos pela sincronização.
 */
import fs from "node:fs/promises";
import path from "node:path";
import dns from "node:dns";
import { query } from "../config/database.js";

const DOMAIN = (process.env.SYNC_DOMAIN || "exemplo.local").toLowerCase();
const NGINX_DIR = process.env.SYNC_NGINX_DIR || "/etc/nginx/sites-enabled";
const INTERVAL_MIN = parseInt(process.env.SYNC_INTERVAL_MINUTES || "10", 10);
const MISS_LIMIT = parseInt(process.env.SYNC_MISS_LIMIT || "2", 10);
const AUTO_CATEGORY = process.env.SYNC_CATEGORY || "Novos sistemas";
const IGNORE = new Set(
  (process.env.SYNC_IGNORE || "portal." + DOMAIN)
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);

const resolver = new dns.promises.Resolver({ timeout: 3000, tries: 2 });
if (process.env.SYNC_DNS_SERVERS) {
  resolver.setServers(process.env.SYNC_DNS_SERVERS.split(",").map((s) => s.trim()));
}

let running = false;
let lastRun = null;

/* ── Migração das colunas usadas pela sincronização ── */
export async function ensureSyncSchema() {
  await query(
    "ALTER TABLE systems " +
      "ADD COLUMN IF NOT EXISTS origin VARCHAR(20) NOT NULL DEFAULT 'manual', " +
      "ADD COLUMN IF NOT EXISTS auto_hidden BOOLEAN NOT NULL DEFAULT FALSE, " +
      "ADD COLUMN IF NOT EXISTS dns_miss_count INTEGER NOT NULL DEFAULT 0, " +
      "ADD COLUMN IF NOT EXISTS dns_checked_at TIMESTAMPTZ"
  );
}

/* ── Leitura do Nginx ── */
function stripComments(text) {
  return text
    .split("\n")
    .map((l) => l.replace(/#.*$/, ""))
    .join("\n");
}

function serverBlocks(text) {
  const blocks = [];
  const re = /\bserver\s*\{/g;
  let m;
  while ((m = re.exec(text))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    while (i < text.length && depth > 0) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
      i++;
    }
    blocks.push(text.slice(start, i - 1));
    re.lastIndex = i;
  }
  return blocks;
}

function parseSite(text, file) {
  const out = [];
  for (const block of serverBlocks(stripComments(text))) {
    const names = [];
    const nameRe = /\bserver_name\s+([^;]+);/g;
    let m;
    while ((m = nameRe.exec(block))) names.push(...m[1].trim().split(/\s+/));
    const proxy = /\bproxy_pass\s+https?:\/\/[^:;\/\s]+:(\d+)/.exec(block);
    const port = proxy ? parseInt(proxy[1], 10) : null;
    for (const raw of names) {
      const host = raw.toLowerCase().replace(/\.$/, "");
      if (!host.endsWith("." + DOMAIN)) continue;
      if (host.includes("*") || host.startsWith("~")) continue;
      if (host.startsWith("www.")) continue;
      if (IGNORE.has(host)) continue;
      out.push({ host, port, file });
      break; // um sistema por bloco server (ignora apelidos do mesmo site)
    }
  }
  return out;
}

async function readNginxHosts() {
  let entries;
  try {
    entries = await fs.readdir(NGINX_DIR);
  } catch (err) {
    throw new Error("Não foi possível ler " + NGINX_DIR + ": " + err.message);
  }
  const map = new Map();
  for (const name of entries) {
    if (name.startsWith(".")) continue;
    const full = path.join(NGINX_DIR, name);
    try {
      const text = await fs.readFile(full, "utf8");
      for (const site of parseSite(text, name)) {
        if (!map.has(site.host)) map.set(site.host, site);
      }
    } catch (err) {
      console.warn("[Sync] Ignorando " + full + ": " + err.message);
    }
  }
  return [...map.values()];
}

/* ── DNS ── */
async function checkDns(host) {
  try {
    await resolver.resolve4(host);
    return "ok";
  } catch (err) {
    if (err.code === "ENOTFOUND" || err.code === "ENODATA") return "missing";
    return "error";
  }
}

/* ── Utilidades ── */
function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function portOf(url) {
  try {
    const u = new URL(url);
    return u.port ? parseInt(u.port, 10) : u.protocol === "https:" ? 443 : 80;
  } catch {
    return null;
  }
}

function isIpOrLocal(host) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host === "localhost" || host === "hbplab";
}

function prettyName(host) {
  const sub = host.slice(0, -(DOMAIN.length + 1));
  return sub
    .split(/[-_.]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function autoCategoryId() {
  const found = await query("SELECT id FROM categories WHERE LOWER(name) = LOWER($1) LIMIT 1", [AUTO_CATEGORY]);
  if (found.rows.length) return found.rows[0].id;
  const created = await query(
    "INSERT INTO categories (name, color, sort_order) VALUES ($1, $2, $3) RETURNING id",
    [AUTO_CATEGORY, "#64748b", 999]
  );
  return created.rows[0].id;
}

/* ── Execução ── */
export async function runSync(trigger = "agendada") {
  if (running) return { skipped: true, reason: "Sincronização já em andamento" };
  running = true;
  const started = new Date();
  const result = {
    trigger,
    startedAt: started.toISOString(),
    finishedAt: null,
    added: [],
    hidden: [],
    restored: [],
    skippedByIp: [],
    withoutDns: [],
    errors: [],
  };

  try {
    const { rows: systems } = await query("SELECT id, name, url, visible, auto_hidden, dns_miss_count FROM systems");
    const knownHosts = new Set(systems.map((s) => hostOf(s.url)));
    const ipPorts = new Set(
      systems.filter((s) => isIpOrLocal(hostOf(s.url))).map((s) => portOf(s.url))
    );

    // 1) Remoções / restaurações com base no DNS
    const domainSystems = systems.filter((s) => hostOf(s.url).endsWith("." + DOMAIN));
    const checks = await Promise.all(domainSystems.map((s) => checkDns(hostOf(s.url))));
    const failures = checks.filter((c) => c !== "ok").length;
    const dnsLooksDown = domainSystems.length >= 3 && failures === domainSystems.length;
    if (dnsLooksDown) {
      result.errors.push("Nenhum endereço resolveu no DNS; remoções suspensas nesta rodada.");
    }

    for (let i = 0; i < domainSystems.length; i++) {
      const s = domainSystems[i];
      const status = checks[i];
      if (status === "ok") {
        if (s.auto_hidden) {
          await query(
            "UPDATE systems SET visible = TRUE, auto_hidden = FALSE, dns_miss_count = 0, dns_checked_at = NOW() WHERE id = $1",
            [s.id]
          );
          result.restored.push(s.name);
        } else if (s.dns_miss_count > 0) {
          await query("UPDATE systems SET dns_miss_count = 0, dns_checked_at = NOW() WHERE id = $1", [s.id]);
        } else {
          await query("UPDATE systems SET dns_checked_at = NOW() WHERE id = $1", [s.id]);
        }
      } else if (status === "missing" && !dnsLooksDown) {
        const misses = s.dns_miss_count + 1;
        if (misses >= MISS_LIMIT && s.visible) {
          await query(
            "UPDATE systems SET visible = FALSE, auto_hidden = TRUE, dns_miss_count = $2, dns_checked_at = NOW() WHERE id = $1",
            [s.id, misses]
          );
          result.hidden.push(s.name);
        } else {
          await query("UPDATE systems SET dns_miss_count = $2, dns_checked_at = NOW() WHERE id = $1", [s.id, misses]);
        }
      }
    }

    // 2) Novos sistemas publicados no Nginx com DNS
    const sites = await readNginxHosts();
    let categoryId = null;
    for (const site of sites) {
      if (knownHosts.has(site.host)) continue;
      if (site.port && ipPorts.has(site.port)) {
        result.skippedByIp.push(site.host);
        continue;
      }
      const status = await checkDns(site.host);
      if (status !== "ok") {
        result.withoutDns.push(site.host);
        continue;
      }
      if (!categoryId) categoryId = await autoCategoryId();
      await query(
        "INSERT INTO systems (name, description, url, icon, category_id, visible, origin, dns_checked_at) " +
          "VALUES ($1, $2, $3, $4, $5, TRUE, 'auto', NOW())",
        [prettyName(site.host), "Sistema adicionado automaticamente. Edite a descrição no painel.", "http://" + site.host, "Globe", categoryId]
      );
      knownHosts.add(site.host);
      result.added.push(site.host);
    }
  } catch (err) {
    result.errors.push(err.message);
    console.error("[Sync] Erro:", err.message);
  } finally {
    result.finishedAt = new Date().toISOString();
    lastRun = result;
    running = false;
  }

  const changes = result.added.length + result.hidden.length + result.restored.length;
  if (changes || result.errors.length) {
    console.log(
      "[Sync] adicionados=" + result.added.length +
        " ocultados=" + result.hidden.length +
        " restaurados=" + result.restored.length +
        (result.errors.length ? " erros=" + result.errors.join(" | ") : "")
    );
  }
  return result;
}

export function getSyncStatus() {
  return {
    running,
    domain: DOMAIN,
    nginxDir: NGINX_DIR,
    intervalMinutes: INTERVAL_MIN,
    lastRun,
  };
}

export function startSyncScheduler() {
  if (process.env.SYNC_ENABLED === "false") {
    console.log("[Sync] Desativada (SYNC_ENABLED=false)");
    return;
  }
  setTimeout(() => runSync("inicialização"), 30 * 1000);
  setInterval(() => runSync("agendada"), Math.max(1, INTERVAL_MIN) * 60 * 1000);
  console.log("[Sync] Agendada a cada " + INTERVAL_MIN + " min para *." + DOMAIN);
}
