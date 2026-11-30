import { query } from "../config/database.js";
import { runSync, getSyncStatus } from "../services/dnsSync.js";

export async function listSystemsPublic(req, res) {
  try {
    const result = await query(
      "SELECT id, name, description, url, icon, category_id, visible, origin, created_at " +
        "FROM systems WHERE visible = TRUE ORDER BY sort_order, created_at"
    );
    return res.json(result.rows);
  } catch (err) {
    console.error("[Systems] Public list error:", err.message);
    return res.status(500).json({ error: "Erro ao listar sistemas" });
  }
}

export async function listSystems(req, res) {
  try {
    const result = await query(
      "SELECT id, name, description, url, icon, category_id, visible, sort_order, created_at, " +
        "origin, auto_hidden, dns_miss_count, dns_checked_at " +
        "FROM systems ORDER BY sort_order, created_at"
    );
    return res.json(result.rows);
  } catch (err) {
    console.error("[Systems] List error:", err.message);
    return res.status(500).json({ error: "Erro ao listar sistemas" });
  }
}

export async function createSystem(req, res) {
  try {
    const { name, description = "", url, icon = "Building2", category_id, visible = true } = req.body;

    if (!name?.trim() || !url?.trim() || !category_id) {
      return res.status(400).json({ error: "Nome, URL e categoria são obrigatórios" });
    }

    const result = await query(
      "INSERT INTO systems (name, description, url, icon, category_id, visible) " +
        "VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
      [name.trim(), description, url.trim(), icon, category_id, !!visible]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("[Systems] Create error:", err.message);
    return res.status(500).json({ error: "Erro ao criar sistema" });
  }
}

export async function updateSystem(req, res) {
  try {
    const { id } = req.params;
    const { name, description, url, icon, category_id, visible } = req.body;

    const result = await query(
      "UPDATE systems SET " +
        "name = COALESCE($1, name), " +
        "description = COALESCE($2, description), " +
        "url = COALESCE($3, url), " +
        "icon = COALESCE($4, icon), " +
        "category_id = COALESCE($5, category_id), " +
        "visible = COALESCE($6, visible), " +
        "auto_hidden = CASE WHEN $6::boolean IS NULL THEN auto_hidden ELSE FALSE END " +
        "WHERE id = $7 RETURNING *",
      [name, description, url, icon, category_id, visible ?? null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Sistema não encontrado" });
    }

    return res.json(result.rows[0]);
  } catch (err) {
    console.error("[Systems] Update error:", err.message);
    return res.status(500).json({ error: "Erro ao atualizar sistema" });
  }
}

export async function deleteSystem(req, res) {
  try {
    const { id } = req.params;
    const result = await query("DELETE FROM systems WHERE id = $1 RETURNING id", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Sistema não encontrado" });
    }

    return res.json({ message: "Sistema excluído" });
  } catch (err) {
    console.error("[Systems] Delete error:", err.message);
    return res.status(500).json({ error: "Erro ao excluir sistema" });
  }
}

/* ── Sincronização automática (DNS + Nginx) ── */
export async function syncStatus(req, res) {
  return res.json(getSyncStatus());
}

export async function syncNow(req, res) {
  try {
    const result = await runSync("manual");
    return res.json(result);
  } catch (err) {
    console.error("[Systems] Sync error:", err.message);
    return res.status(500).json({ error: "Erro ao sincronizar sistemas" });
  }
}
