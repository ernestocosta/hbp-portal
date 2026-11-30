import bcrypt from "bcryptjs";
import { query } from "../config/database.js";

export async function login(req, res) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Usuário e senha obrigatórios" });
    }

    const result = await query(
      `SELECT id, username, password_hash, display_name, active
       FROM admin_users
       WHERE username = $1`,
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const user = result.rows[0];

    if (!user.active) {
      return res.status(403).json({ error: "Usuário inativo" });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
    };

    return res.json({ user: req.session.user });
  } catch (err) {
    console.error("[Auth] Login error:", err.message);
    return res.status(500).json({ error: "Erro no login" });
  }
}

export async function logout(req, res) {
  req.session.destroy(() => {
    res.clearCookie("portal.sid");
    res.json({ message: "Logout efetuado" });
  });
}

export async function currentUser(req, res) {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Não autenticado" });
  }
  return res.json({ user: req.session.user });
}
