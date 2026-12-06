#!/usr/bin/env bash
# Construye la web de El Xiringuito para Vercel (Build Output API).
# Uso: bash xiringuito-web/build.sh <carpeta-del-repositorio grupomareo-web>
set -euo pipefail

REPO="${1:-.}"
SRC="$REPO/xiringuito-web"
OUT=".vercel/output"
rm -rf "$OUT"
mkdir -p "$OUT/static"

# Archivos estáticos (robots.txt, llms.txt y sitemap.xml incluidos)
cp "$SRC"/*.html "$SRC"/*.txt "$SRC"/sitemap.xml "$OUT/static/"
cp -r "$SRC/css" "$SRC/js" "$SRC/img" "$SRC/video" "$SRC/pdf" "$OUT/static/"
# Copia de seguridad de la agenda (la web lee primero la versión del día en GitHub)
cp "$REPO/data/xiringuito-eventos.json" "$OUT/static/agenda.json" 2>/dev/null || echo '{"eventos":[]}' > "$OUT/static/agenda.json"

# Datos estructurados (schema.org) para buscadores y agentes de IA:
# el contenido de schema.jsonld se inserta en el <head> de index.html
if [ -f "$SRC/schema.jsonld" ]; then
SCHEMA_TMP="$(mktemp)"; INDEX_TMP="$(mktemp)"
{ echo '<script type="application/ld+json">'; cat "$SRC/schema.jsonld"; echo '</script>'; } > "$SCHEMA_TMP"
awk 'FNR==NR { s = s $0 "\n"; next } !hecho && /<\/head>/ { printf "%s", s; hecho = 1 } { print }' "$SCHEMA_TMP" "$OUT/static/index.html" > "$INDEX_TMP"
mv "$INDEX_TMP" "$OUT/static/index.html"
fi

# Funciones del formulario (Node.js)
for f in captcha estado solicitud; do
D="$OUT/functions/api/$f.func"
mkdir -p "$D"
cp "$SRC/api/$f.js" "$D/index.js"
cp "$SRC/api/lib.js" "$D/lib.js"
cat > "$D/.vc-config.json" <<JSON
{ "runtime": "nodejs22.x", "handler": "index.js", "launcherType": "Nodejs", "shouldAddHelpers": true, "maxDuration": 20 }
JSON
done
(cd "$OUT/functions/api/solicitud.func" && echo '{"private":true}' > package.json \
&& npm install nodemailer@6 --omit=dev --no-audit --no-fund --silent)

# Rutas: direcciones de la web antigua, caché y URLs sin .html
cat > "$OUT/config.json" <<'JSON'
{
"version": 3,
"routes": [
{ "src": "^/(aviso-legal|politica-privacidad|politica-cookies)\\.html$", "status": 308, "headers": { "Location": "/$1" } },
{ "src": "^/(aviso-legal|politica-privacidad|politica-cookies)/$", "status": 308, "headers": { "Location": "/$1" } },
{ "src": "^/reserva-tu-mesa/?$", "status": 301, "headers": { "Location": "/#reservas" } },
{ "src": "^/tardeos/?$", "status": 301, "headers": { "Location": "/#tardeo" } },
{ "src": "^/reserva-pista-volley/?$", "status": 301, "headers": { "Location": "/#beach" } },
{ "src": "^/(trabaja-con-nosotros|infohub|reservas-prom-win25|feed|wp-login\\.php|wp-admin)(/.*)?$", "status": 301, "headers": { "Location": "/" } },
{ "src": "^/(img|video)/(.*)$", "headers": { "Cache-Control": "public, max-age=604800" }, "continue": true },
{ "src": "^/(css|js)/(.*)$", "headers": { "Cache-Control": "public, max-age=0, must-revalidate" }, "continue": true },
{ "src": "^/pdf/(.*)$", "headers": { "Cache-Control": "public, max-age=3600" }, "continue": true },
{ "src": "^/(.*)$", "headers": { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" }, "continue": true },
{ "handle": "filesystem" },
{ "src": "^/(aviso-legal|politica-privacidad|politica-cookies)$", "dest": "/$1.html" }
]
}
JSON

echo "Build listo:"; find "$OUT" -maxdepth 4 -not -path '*/node_modules/*' | sort
