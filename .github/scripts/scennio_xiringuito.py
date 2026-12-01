"""Lee la página pública de eventos de Xiringuito Madrid en Scennio y guarda
la agenda en data/xiringuito-eventos.json para la web de El Xiringuito.

Uso: python3 scennio_xiringuito.py <pagina.html> <salida.json>
Si no encuentra ningún evento, sale con error y NO sobrescribe el JSON anterior.
"""
import html, json, re, sys, time, urllib.request
from datetime import datetime
from urllib.parse import unquote
from zoneinfo import ZoneInfo

BASE = "https://www.scennio.com"
LISTA = BASE + "/es/xiringuito-madrid/events"
TZ = ZoneInfo("Europe/Madrid")
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]


def leer(pagina):
    s = open(pagina, encoding="utf-8", errors="ignore").read()
    eventos = {}
    # 1) Lista schema.org (nombre + url): la fuente más estable de la página.
    for bloque in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            d = json.loads(bloque)
        except ValueError:
            continue
        if d.get("@type") != "ItemList":
            continue
        for it in d.get("itemListElement", []):
            url = it.get("url", "")
            m = re.search(r"/events/[a-z0-9-]*?-(\d{4}-\d{2}-\d{2})-[0-9a-f]{4}$", url)
            if m:
                eventos[url] = {"titulo": html.unescape(it.get("name", "")).strip(), "fecha": m.group(1), "url": url}
    # 2) Tarjetas de la página: hora y cartel de cada evento.
    for url, e in eventos.items():
        ruta = url.replace(BASE, "")
        for m in re.finditer(re.escape(f'href="{ruta}"'), s):
            trozo = s[m.start():m.start() + 6000]
            fin = trozo.find("</a>")
            tarjeta = trozo[:fin] if fin > 0 else trozo
            horas = re.findall(r">\s*(\d{1,2}:\d{2})\s*<", tarjeta)
            if horas and "hora" not in e:
                e["hora"] = horas[0]
                if len(horas) > 1:
                    e["hora_fin"] = horas[1]
            img = re.search(r'<img alt="[^"]*poster"[^>]*?src="([^"]+)"', tarjeta)
            if img and "cartel" not in e:
                src = html.unescape(img.group(1))
                u = re.search(r"[?&]url=([^&]+)", src)
                e["cartel"] = unquote(u.group(1)) if u else src
    return sorted(eventos.values(), key=lambda e: (e["fecha"], e.get("hora", "")))


OUTFITS = {
    "CASUAL": "Casual", "CHIC": "Chic", "CLASSY": "Clásico", "COCKTAIL": "Cóctel", "EDGY": "Atrevido",
    "ELEGANT": "Elegante", "FORMAL": "Formal", "GLAMOUR": "Glamour", "LAID BACK": "Relajado", "PARTY": "Fiesta",
    "PREPPY": "Preppy", "SMART CASUAL": "Smart Casual", "SPORTY": "Deportivo", "STREETWEAR": "Streetwear",
}


def detalle(e):
    """Lee la página del evento: hora de inicio y fin, edad mínima y vestimenta."""
    try:
        req = urllib.request.Request(e["url"], headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "es-ES,es;q=0.9"})
        s = urllib.request.urlopen(req, timeout=25).read().decode("utf-8", "ignore")
    except Exception as err:  # si falla, el evento se queda con lo que ya tenía
        print("  sin detalle:", e["url"], err)
        return
    for bloque in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            d = json.loads(bloque)
        except ValueError:
            continue
        if d.get("@type") == "Event":
            ini, fin = d.get("startDate", ""), d.get("endDate", "")
            if re.match(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", ini):
                e["hora"] = ini[11:16]
            if re.match(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", fin):
                e["hora_fin"] = fin[11:16]
            if d.get("image") and not e.get("cartel"):
                e["cartel"] = d["image"]
    m = re.search(r'\\"outfit\\":\\"([A-Z ]+)\\"', s)
    if m:
        e["outfit"] = OUTFITS.get(m.group(1), m.group(1).title())
    m = re.search(r'\\"age\\":(\d{1,2})', s)
    if m:
        e["edad"] = int(m.group(1))


def main():
    pagina, salida = sys.argv[1], sys.argv[2]
    hoy = datetime.now(TZ).date().isoformat()
    eventos = [e for e in leer(pagina) if e["fecha"] >= hoy]
    if not eventos:
        sys.exit("No se ha encontrado ningún evento futuro en Scennio: no se toca el JSON.")
    for e in eventos[:20]:
        detalle(e)
        time.sleep(0.5)
    for e in eventos:
        f = datetime.strptime(e["fecha"], "%Y-%m-%d")
        nombre = e["titulo"].split(":", 1)[-1].strip()
        e["nombre"] = nombre
        e["dia"] = f"{DIAS[f.weekday()]} {f.day} {MESES[f.month - 1]}"
    datos = {
        "fuente": LISTA,
        "actualizado": datetime.now(TZ).isoformat(timespec="minutes"),
        "proximo": eventos[0],
        "eventos": eventos,
    }
    with open(salida, "w", encoding="utf-8") as fh:
        json.dump(datos, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print(f"{len(eventos)} eventos. Próximo: {eventos[0]['dia']} · {eventos[0]['nombre']}")


if __name__ == "__main__":
    main()
