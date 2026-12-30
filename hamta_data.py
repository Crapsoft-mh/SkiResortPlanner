#!/usr/bin/env python3
"""Hämtar skidorter (OpenSkiMap/OpenStreetMap) och flygplatser (OurAirports)
och skriver data.js för kartsidan.

    python3 hamta_data.py            använder redan hämtade filer i raw/ om de finns
    python3 hamta_data.py --uppdatera   hämtar om allt
"""
import csv, json, math, re, subprocess, sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
SITE = HERE / "public"
SOURCES = {
    "ski_areas.geojson": "https://tiles.openskimap.org/geojson/ski_areas.geojson",
    "airports.csv": "https://davidmegginson.github.io/ourairports-data/airports.csv",
}
# Grov avgränsning av Alperna (lon, lat). Utesluter Jura, Vogeserna, Schwarzwald, Apenninerna.
ALPS = [
    (7.6, 43.75), (6.2, 43.65), (5.3, 44.1), (5.2, 44.9), (5.6, 45.55), (5.85, 46.0),
    (6.2, 46.33), (6.95, 46.48), (7.2, 46.75), (8.2, 47.08), (8.8, 47.35), (9.5, 47.55),
    (10.2, 47.78), (11.5, 47.88), (12.8, 47.95), (14.0, 48.02), (15.3, 48.1), (16.2, 48.0),
    (16.3, 47.4), (15.7, 46.6), (15.4, 46.3), (14.3, 45.95), (13.5, 45.95), (12.3, 45.9),
    (11.3, 45.55), (10.5, 45.6), (9.5, 45.75), (8.6, 45.75), (7.8, 45.4), (7.3, 44.9),
    (7.4, 44.4), (7.9, 44.3), (8.2, 44.1),
]
MIN_DROP_M = 100        # hoppar över barnbackar och enstaka knappliftar
MAX_AIRPORT_KM = 200    # flygplatsen måste ha minst en skidort inom detta avstånd

# Liftkortssamarbeten över stora ytor: mittpunkten säger inget om avståndet.
# De enskilda orterna finns med var för sig.
SKIP_RESORTS = {"Dolomiti Superski", "Ski amadé", "Espace Haute Maurienne Vanoise"}
SKIP_AIRPORTS = {"CLY"}  # Korsika
AIRPORT_NAMES = {"BGY": "Milano Bergamo", "BTS": "Bratislava", "LTT": "Saint-Tropez La Môle",
                 "GVA": "Genève", "MUC": "München", "VIE": "Wien", "VCE": "Venedig Marco Polo", "NUE": "Nürnberg",
                 "GOA": "Genua", "MXP": "Milano Malpensa", "FMM": "Memmingen (Allgäu)", "FDH": "Friedrichshafen (Bodensee)",
                 "BSL": "Basel–Mulhouse", "BLQ": "Bologna", "VRN": "Verona", "ZAG": "Zagreb", "VBS": "Brescia",
                 "JCL": "České Budějovice"}


def inside(lon, lat, poly):
    hit = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a["lat"], a["lon"], b["lat"], b["lon"]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def load_resorts():
    out = []
    for f in json.loads((RAW / "ski_areas.geojson").read_text("utf-8"))["features"]:
        p = f["properties"]
        s = p.get("statistics") or {}
        lo, hi = s.get("minElevation"), s.get("maxElevation")
        center = (p.get("viewportHint") or {}).get("center")
        if center is None and f["geometry"]["type"] == "Point":
            center = f["geometry"]["coordinates"]
        if not (p.get("name") and center and p.get("status") == "operating"
                and "downhill" in p["activities"] and lo is not None and hi is not None):
            continue
        if p["name"] in SKIP_RESORTS:
            continue
        lifts = sum(t["count"] for t in s.get("lifts", {}).get("byType", {}).values())
        if not lifts or hi - lo < MIN_DROP_M or not inside(center[0], center[1], ALPS):
            continue
        runs = s.get("runs", {}).get("byActivity", {}).get("downhill", {}).get("byDifficulty", {})
        web = next((w for w in p.get("websites") or [] if w.startswith(("http://", "https://"))), None)
        out.append({
            "id": p["id"], "name": p["name"],
            "lat": round(center[1], 5), "lon": round(center[0], 5),
            "countries": sorted({pl["iso3166_1Alpha2"] for pl in p["places"]}),
            "bottom": round(lo), "top": round(hi), "drop": round(hi) - round(lo),
            "lifts": lifts, "pisteKm": round(sum(r["lengthInKm"] for r in runs.values())),
            "web": web,
        })
    return sorted(out, key=lambda r: r["name"])


def load_airports(resorts):
    out = []
    with open(RAW / "airports.csv", encoding="utf-8", newline="") as fh:
        for r in csv.DictReader(fh):
            if r["scheduled_service"] != "yes" or not r["iata_code"] or r["continent"] != "EU":
                continue
            if r["type"] == "heliport" or r["iata_code"] in SKIP_AIRPORTS:
                continue
            name = AIRPORT_NAMES.get(r["iata_code"]) or re.sub(r"( International)? (Airport|Airfield)$", "", r["name"], flags=re.I)
            a = {"iata": r["iata_code"], "name": name, "country": r["iso_country"],
                 "lat": round(float(r["latitude_deg"]), 5), "lon": round(float(r["longitude_deg"]), 5)}
            if min(km(a, s) for s in resorts) <= MAX_AIRPORT_KM:
                out.append(a)
    return sorted(out, key=lambda a: a["name"])


def main():
    RAW.mkdir(exist_ok=True)
    for name, url in SOURCES.items():
        if "--uppdatera" in sys.argv or not (RAW / name).exists():
            print("Hämtar", url)
            tmp = RAW / (name + ".tmp")
            subprocess.run(["curl", "-fsSL", "--compressed", "-o", str(tmp), url], check=True)
            tmp.replace(RAW / name)
    resorts = load_resorts()
    airports = load_airports(resorts)
    fetched = date.fromtimestamp((RAW / "ski_areas.geojson").stat().st_mtime).isoformat()
    data = {"updated": fetched, "airports": airports, "resorts": resorts}
    (SITE / "data.js").write_text("const DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", "utf-8")
    print(f"{len(resorts)} skidorter, {len(airports)} flygplatser -> data.js. Kör berakna_bilvag.py om orterna ändrats.")


if __name__ == "__main__":
    main()
