import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";

import { login, logout, currentUser } from "../controllers/authController.js";

import {
  listCategoriesPublic,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

import {
  listSystemsPublic,
  listSystems,
  createSystem,
  updateSystem,
  deleteSystem,
  syncStatus,
  syncNow,
} from "../controllers/systemController.js";

const router = Router();

// ── Auth ──
router.post("/auth/login", login);
router.post("/auth/logout", logout);
router.get("/auth/me", currentUser);

// ── Públicos ──
router.get("/public/categories", listCategoriesPublic);
router.get("/public/systems", listSystemsPublic);

// ── Admin: categorias ──
router.get("/admin/categories", requireAuth, listCategories);
router.post("/admin/categories", requireAuth, createCategory);
router.put("/admin/categories/:id", requireAuth, updateCategory);
router.delete("/admin/categories/:id", requireAuth, deleteCategory);

// ── Admin: sistemas ──
router.get("/admin/systems", requireAuth, listSystems);
router.post("/admin/systems", requireAuth, createSystem);
router.put("/admin/systems/:id", requireAuth, updateSystem);
router.delete("/admin/systems/:id", requireAuth, deleteSystem);

// ── Admin: sincronização automática (DNS + Nginx) ──
router.get("/admin/sync", requireAuth, syncStatus);
router.post("/admin/sync", requireAuth, syncNow);

export default router;
