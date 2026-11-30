import { query } from "../config/database.js";

export async function listCategoriesPublic(req, res) {
  try {
    const result = await query(
      `SELECT id, name, color
       FROM categories
       ORDER BY sort_order, created_at`
    );
    return res.json(result.rows);
  } catch (err) {
    console.error("[Categories] Public list error:", err.message);
    return res.status(500).json({ error: "Erro ao listar categorias" });
  }
}

export async function listCategories(req, res) {
  try {
    const result = await query(
      `SELECT id, name, color, sort_order, created_at
       FROM categories
       ORDER BY sort_order, created_at`
    );
    return res.json(result.rows);
  } catch (err) {
    console.error("[Categories] List error:", err.message);
    return res.status(500).json({ error: "Erro ao listar categorias" });
  }
}

export async function createCategory(req, res) {
  try {
    const { name, color = "#0ea674" } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ error: "Nome obrigatório" });
    }

    const result = await query(
      `INSERT INTO categories (name, color)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), color]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("[Categories] Create error:", err.message);
    return res.status(500).json({ error: "Erro ao criar categoria" });
  }
}

export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    const result = await query(
      `UPDATE categories
       SET name  = COALESCE($1, name),
           color = COALESCE($2, color)
       WHERE id = $3
       RETURNING *`,
      [name, color, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Categoria não encontrada" });
    }

    return res.json(result.rows[0]);
  } catch (err) {
    console.error("[Categories] Update error:", err.message);
    return res.status(500).json({ error: "Erro ao atualizar categoria" });
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;

    // Verifica se há sistemas usando essa categoria
    const inUse = await query(
      `SELECT COUNT(*)::int AS count FROM systems WHERE category_id = $1`,
      [id]
    );

    if (inUse.rows[0].count > 0) {
      return res.status(400).json({
        error: "Existem sistemas vinculados a esta categoria",
      });
    }

    const result = await query(
      `DELETE FROM categories WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Categoria não encontrada" });
    }

    return res.json({ message: "Categoria excluída" });
  } catch (err) {
    console.error("[Categories] Delete error:", err.message);
    return res.status(500).json({ error: "Erro ao excluir categoria" });
  }
}
