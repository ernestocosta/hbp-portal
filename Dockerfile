# ── Stage 1: build ──────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Receber variáveis de build-time passadas pelo docker-compose
ARG VITE_INTRANET_URL
ARG VITE_PORTAL_URL

# Tornar disponíveis como env vars para o processo de build do Vite
ENV VITE_INTRANET_URL=${VITE_INTRANET_URL}
ENV VITE_PORTAL_URL=${VITE_PORTAL_URL}

# Instalar dependências (camada cacheada separadamente)
COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps

# Copiar fontes e compilar
COPY . .
RUN npm run build

# ── Stage 2: serve ──────────────────────────────────────────────────────────
FROM nginx:stable-alpine AS runner

RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
