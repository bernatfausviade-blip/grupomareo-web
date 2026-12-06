#!/usr/bin/env bash
# Construye la web de Grupo Mareo (grupomareo.com) para Vercel (Build Output API).
# Uso: bash web-config/build.sh <carpeta-del-repositorio grupomareo-web>
# La web está en web/; el formulario de contacto envía con Resend (RESEND_API_KEY en Vercel).
set -euo pipefail

REPO="${1:-.}"
SRC="$REPO/web"
CFG="$REPO/web-config"
OUT=".vercel/output"
rm -rf "$OUT"
mkdir -p "$OUT/static"

# Archivos estáticos (incluye robots.txt, llms.txt y sitemap.xml)
cp -r "$SRC"/. "$OUT/static/"

# Datos estructurados (schema.org) para buscadores y agentes de IA:
# el contenido de schema.jsonld se inserta en el <head> de index.html
if [ -f "$CFG/schema.jsonld" ]; then
SCHEMA_TMP="$(mktemp)"; INDEX_TMP="$(mktemp)"
{ echo '<script type="application/ld+json">'; cat "$CFG/schema.jsonld"; echo '</script>'; } > "$SCHEMA_TMP"
awk 'FNR==NR { s = s $0 "\n"; next } !hecho && /<\/head>/ { printf "%s", s; hecho = 1 } { print }' "$SCHEMA_TMP" "$OUT/static/index.html" > "$INDEX_TMP"
mv "$INDEX_TMP" "$OUT/static/index.html"
fi

# Funciones del formulario (Node.js). El código de seguridad es el mismo que usa El Xiringuito.
for f in captcha contacto; do
D="$OUT/functions/api/$f.func"
mkdir -p "$D"
cp "$CFG/$f.js" "$D/index.js"
cp "$REPO/xiringuito-web/api/lib.js" "$D/lib.js"
cat > "$D/.vc-config.json" <<JSON
{ "runtime": "nodejs22.x", "handler": "index.js", "launcherType": "Nodejs", "shouldAddHelpers": true, "maxDuration": 20 }
JSON
done
cp "$REPO/xiringuito-web/api/captcha.js" "$OUT/functions/api/captcha.func/captcha-base.js"

# Rutas: caché de imágenes y cabeceras básicas
cat > "$OUT/config.json" <<'JSON'
{
"version": 3,
"routes": [
{ "src": "^/img/(.*)$", "headers": { "Cache-Control": "public, max-age=2592000" }, "continue": true },
{ "src": "^/(css|js)/(.*)$", "headers": { "Cache-Control": "public, max-age=0, must-revalidate" }, "continue": true },
{ "src": "^/(.*)$", "headers": { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" }, "continue": true },
{ "handle": "filesystem" }
]
}
JSON

echo "Build listo:"; find "$OUT" -maxdepth 4 | sort
