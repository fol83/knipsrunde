# Zugang von außen (Tailscale Funnel), wird nur gestartet, wenn du ihn einschaltest
FROM tailscale/tailscale:stable AS tailscale

FROM node:24-trixie-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates ffmpeg libheif-examples libheif-plugin-libde265 fontconfig fonts-inter \
 && (command -v heif-dec || command -v heif-convert) \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server ./server
COPY public ./public
COPY LICENSE ./
COPY --from=tailscale /usr/local/bin/tailscale /usr/local/bin/tailscaled /usr/local/bin/
RUN chmod -R a+rX /app

ENV NODE_ENV=production DATA_DIR=/data PORT=8080 PUID=1000 PGID=1000
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s --start-period=30s CMD ["node", "-e", "fetch('http://127.0.0.1:8080/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]

# Angaben für GitHub und Home Assistant
ARG VERSION=dev
LABEL org.opencontainers.image.title="Knipsrunde" \
      org.opencontainers.image.licenses="AGPL-3.0-only" \
      org.opencontainers.image.source="https://github.com/fol83/knipsrunde" \
      org.opencontainers.image.version="${VERSION}" \
      io.hass.type="app" \
      io.hass.version="${VERSION}" \
      io.hass.arch="aarch64|amd64"

# Startet als root, gibt den Datenordner frei und legt die Rechte dann ab (PUID/PGID)
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
