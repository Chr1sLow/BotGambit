# The engine runner. It has its own image because it needs Wine, and because the project folder
# (with .env in it) must never be mounted where uploaded programs run.

FROM node:22-trixie-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends wine wine64 procps libgomp1 \
  && rm -rf /var/lib/apt/lists/*
# One user per slot. The ids are repeated in runner/src/sandbox.ts.
RUN useradd -u 2001 -M engine-white && useradd -u 2002 -M engine-black && useradd -u 2003 -M engine-check
ENV WINE_FILES=/usr/lib/x86_64-linux-gnu/wine/x86_64-windows
# Without this, Stockfish 18 and later crash under Wine. The script explains.
COPY runner/build/patchWine.ts /opt/patchWine.ts
RUN node --disable-warning=ExperimentalWarning /opt/patchWine.ts "$WINE_FILES/kernel32.dll"
# Set up Windows once. Each launch links to this copy instead of spending 10 seconds making its own.
# Its files are mostly copies of Wine's, so replace those with links. That saves about 750 MB.
RUN export WINEPREFIX=/opt/wine-template WINEDEBUG=-all WINEDLLOVERRIDES=mscoree,mshtml= XDG_RUNTIME_DIR=/tmp \
  && mkdir -p "$WINEPREFIX" && wineboot -i && wineserver -w \
  && for file in "$WINEPREFIX"/drive_c/windows/system32/*; do \
       original="$WINE_FILES/$(basename "$file")"; \
       if cmp -s "$file" "$original"; then ln -sf "$original" "$file"; fi; \
     done \
  && chmod -R a+rX,go-w "$WINEPREFIX" && rm -rf /tmp/* /tmp/.wine-* && du -sh "$WINEPREFIX"
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY client/package.json client/
COPY server/package.json server/
COPY shared/package.json shared/
COPY runner/package.json runner/

# Used by `npm run test:sandbox`: checks the isolation inside the real image.
FROM base AS test
RUN npm ci -w shared -w runner --include-workspace-root --no-audit --no-fund
COPY shared/src shared/src
COPY runner/vitest.config.ts runner/
COPY runner/src runner/src
WORKDIR /app/runner
CMD ["npx", "vitest", "run", "src/sandbox.test.ts", "--configLoader", "native"]

FROM base AS runner
RUN npm ci -w shared -w runner --omit=dev --no-audit --no-fund
COPY shared/src shared/src
COPY runner/src runner/src
WORKDIR /app/runner
CMD ["node", "--import", "tsx", "src/index.ts"]
