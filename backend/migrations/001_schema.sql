-- ============================================================
-- Portal Corporativo HBP — Schema Principal
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Função genérica de updated_at ──────────────────────────
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─── Usuários administrativos ────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username       VARCHAR(80)  NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    display_name   VARCHAR(120) NOT NULL DEFAULT '',
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_admin_users_updated
    BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ─── Categorias dos sistemas ─────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         VARCHAR(120) NOT NULL,
    color        VARCHAR(20)  NOT NULL DEFAULT '#0ea674',
    sort_order   INTEGER      NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_categories_updated
    BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ─── Sistemas institucionais ─────────────────────────────────
CREATE TABLE IF NOT EXISTS systems (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(200) NOT NULL,
    description   TEXT         NOT NULL DEFAULT '',
    url           VARCHAR(500) NOT NULL,
    icon          VARCHAR(80)  NOT NULL DEFAULT 'Building2',
    category_id   UUID REFERENCES categories(id) ON DELETE SET NULL,
    visible       BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_systems_visible  ON systems (visible);
CREATE INDEX IF NOT EXISTS idx_systems_category ON systems (category_id);

CREATE TRIGGER trg_systems_updated
    BEFORE UPDATE ON systems
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ─── Categorias iniciais ─────────────────────────────────────
INSERT INTO categories (name, color, sort_order) VALUES
    ('Assistencial',     '#0ea674', 1),
    ('Administrativo',   '#0e7490', 2),
    ('Recursos Humanos', '#7c3aed', 3),
    ('Tecnologia',       '#dc2626', 4),
    ('Financeiro',       '#d97706', 5)
ON CONFLICT DO NOTHING;

-- ─── Usuário admin inicial (senha: <definida-no-primeiro-acesso> ─────────────────
-- Hash bcrypt da senha "#hbp2@26"
INSERT INTO admin_users (username, password_hash, display_name) VALUES
    ('dti', '$2a$10$xQ.aAj6yY3pKjvjY7TQ8WeY2DJsCgZIw9hN5b8Kkz4hCm0/qFwQDi', 'DTI Administrador')
ON CONFLICT (username) DO NOTHING;
