# Portal Corporativo

Página de entrada única para os colaboradores encontrarem e acessarem os sistemas internos do hospital, com catálogo administrável e sincronização automática com os sistemas publicados.

> Sistema em produção no Hospital Beneficente Portuguesa do Pará (HBP). Código publicado como portfólio, com autorização da instituição. Domínio, credenciais e endereços internos foram removidos; os valores de configuração são exemplos.

## O problema

Com cada vez mais sistemas internos (oncologia, farmácia, escala, patrimônio, indicadores...), cada um com seu endereço, os colaboradores dependiam de favoritos no navegador ou de perguntar para a TI qual era o link. A cada sistema novo, alguém precisava lembrar de divulgar o endereço.

## O que o sistema faz

- **Portal público** com os sistemas organizados por categoria, busca e acesso em um clique.
- **Área administrativa** (com login) para cadastrar, editar, ocultar e ordenar sistemas e categorias.
- **Sincronização automática com o servidor:** a cada 10 minutos o backend lê as configurações do Nginx, encontra todos os sistemas publicados no domínio institucional e confere o DNS de cada um.
  - Sistema com DNS que ainda não está no portal **entra sozinho** na categoria "Novos sistemas".
  - Sistema cujo DNS sumiu em duas verificações seguidas **é ocultado**; se o DNS voltar, ele reaparece.
  - O que o administrador ocultou manualmente nunca é reexibido pela sincronização.
- Painel de status da sincronização e botão para rodar na hora.

## Arquitetura

```mermaid
flowchart LR
    U[Colaborador] --> F[Nginx<br/>frontend React]
    F -- /api --> B[API Node/Express]
    B --> P[(PostgreSQL<br/>sistemas e categorias)]
    B -- lê, somente leitura --> N[Configurações do Nginx<br/>do servidor]
    B -- consulta --> D[DNS interno]
```

## Stack

| Camada | Tecnologia |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, TanStack Router, Tailwind CSS |
| Backend | Node.js, Express, `pg`, sessão com cookie |
| Banco | PostgreSQL |
| Infra | Docker Compose, CI/CD no GitLab (push na `main` faz o deploy) |

## Decisões técnicas

- **O servidor é a fonte da verdade.** Em vez de depender de alguém lembrar de cadastrar cada sistema novo, o portal descobre os sistemas pelas configurações do Nginx e só os mostra quando o DNS existe de fato.
- **Tolerância a falha de DNS.** Um sistema só é ocultado depois de duas verificações seguidas sem DNS, para não sumir do portal por uma instabilidade momentânea.
- **Compatibilidade com navegadores antigos.** Parte das estações usa um navegador baseado em uma versão antiga do Chromium. O projeto foi migrado do Tailwind v4 (que depende de `oklch()`, `color-mix()` e `@layer` nativo) para o Tailwind v3 com PostCSS e Autoprefixer, com as cores convertidas para HSL.
- **Configurações do Nginx montadas só para leitura** no container do backend.

## Como rodar

Pré-requisitos: Docker e Docker Compose.

```bash
cp .env.example .env
docker compose up -d --build
```

Acesse http://localhost:8086.

## Variáveis de ambiente principais

| Variável | Descrição |
| --- | --- |
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Banco do portal |
| `SESSION_SECRET` | Assinatura da sessão administrativa |
| `SYNC_DOMAIN` | Domínio institucional usado na descoberta |
| `SYNC_NGINX_DIR` | Pasta das configurações do Nginx |
| `SYNC_INTERVAL_MINUTES`, `SYNC_MISS_LIMIT` | Frequência e tolerância da sincronização |
| `SYNC_DNS_SERVERS` | Servidores DNS consultados |

## Estrutura

```
src/                 frontend (portal público e área administrativa)
backend/
  src/
    controllers/     autenticação, categorias, sistemas
    services/        sincronização com Nginx e DNS
    routes/          API
  migrations/        schema do banco
```

## Autor

**Ernesto Brito Costa** — Desenvolvedor Full Stack no HBP
[LinkedIn](https://www.linkedin.com/in/ernestobritocosta) · [Portfólio](https://ernestocosta.com)
