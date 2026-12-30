#!/usr/bin/env python3
"""Räknar ut restid med tåg och buss från varje flygplats till varje skidort -> train.js

Använder Transitous (https://transitous.org), en ideell reseplanerare byggd på trafikbolagens tidtabeller.
Ett anrop per flygplats och avgångstid ger restiden till alla hållplatser. En skidort räknas som nåbar om en
hållplats ligger högst MAX_WALK_KM från någon av dess dalstationer. Snabbaste av avgångstiderna används.
Svaren sparas i raw/tag/, så skriptet kan avbrytas och köras igen. Kör hamta_data.py och berakna_bilvag.py först.

    python3 berakna_tag.py            hämtar det som saknas
    python3 berakna_tag.py --bara-sparat   bygger train.js av det som redan hämtats

OBS: Transitous kräver att publicerade projekt är öppen källkod, icke-kommersiella och anger kontaktuppgift
i User-Agent (KLIENT nedan). Byt DATE till en vanlig lördag i kommande säsong när tidtabellen byts.
"""
import json, subprocess, sys, time
from collections import defaultdict

from berakna_bilvag import HERE, RAW, km

KLIENT = "ski-map-data-script/1.0"
DATE = "2027-01-16"
DEPARTURES = ["09:00", "10:20", "11:40"]  # UTC, en timme senare lokal tid på vintern
MAX_MIN = 270
MAX_WALK_KM = 0.8
CACHE = RAW / "tag"
MODES = "RAIL,SUBWAY,TRAM,BUS,COACH,FUNICULAR,AERIAL_LIFT,FERRY"  # inte flyg; flygbussar är ofta märkta COACH
# Där OSM:s största terminalbyggnad är en gate eller en gammal terminal: ingången vid stationen/hållplatsen.
TERMINALS = {"ZRH": (47.4505, 8.5637), "VIE": (48.1207, 16.5630), "ZAG": (45.7390, 16.0680)}


def curl(*args):
    out = subprocess.run(["curl", "-sS", "--compressed", "-m", "90", "-A", KLIENT, *args], capture_output=True, text=True)
    try:
        return json.loads(out.stdout)
    except ValueError:
        return {"error": (out.stdout or out.stderr)[:200]}


def terminals(airports):
    path = RAW / "terminaler.json"
    if not path.exists():
        q = "[out:json][timeout:90];(" + "".join(
            f'nwr(around:4000,{a["lat"]},{a["lon"]})["aeroway"="terminal"];' for a in airports) + ");out tags bb;"
        found = curl("--data-urlencode", "data=" + q, "https://overpass-api.de/api/interpreter")
        if "elements" not in found:
            sys.exit(f"Overpass svarade inte: {found}")
        path.write_text(json.dumps(found["elements"]))
    boxes = [(b["minlat"], b["minlon"], b["maxlat"], b["maxlon"])
             for b in (e.get("bounds") for e in json.loads(path.read_text())) if b]
    out = {}
    for a in airports:
        here = (a["lat"], a["lon"])
        near = [b for b in boxes if km(here, ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)) < 4]
        big = max(near, key=lambda b: km(b[:2], b[2:]), default=None)
        out[a["iata"]] = TERMINALS.get(a["iata"]) or (((big[0] + big[2]) / 2, (big[1] + big[3]) / 2) if big else here)
    return out


def valley_stations(resorts):
    """[(skidortens nyckel, (lat, lon))] för alla liftar som börjar i områdets nedre halva."""
    by_id = {r["id"]: r for r in resorts}
    out = set()
    for f in json.loads((RAW / "lifts.geojson").read_text("utf-8"))["features"]:
        p, g = f["properties"], f["geometry"]
        if g["type"] != "LineString" or p.get("status") != "operating" or p["liftType"] in ("magic_carpet", "railway"):
            continue
        low = min((g["coordinates"][0], g["coordinates"][-1]), key=lambda c: c[2] if len(c) > 2 else 9e9)
        for area in p.get("skiAreas") or []:
            r = by_id.get(area["properties"]["id"])
            if r and len(low) > 2 and low[2] <= r["bottom"] + r["drop"] / 2:
                out.add((r["id"][:10], (round(low[1], 5), round(low[0], 5))))
    return sorted(out)


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    data = json.loads((HERE / "data.js").read_text("utf-8")[len("const DATA = "):].rstrip().rstrip(";"))
    airports, start = data["airports"], terminals(data["airports"])
    grid = defaultdict(list)  # rutor om cirka 1 km för snabb sökning
    for rid, pos in valley_stations(data["resorts"]):
        grid[int(pos[0] * 100), int(pos[1] * 70)].append((rid, pos))

    def near(p):
        y, x = int(p[0] * 100), int(p[1] * 70)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                for rid, pos in grid.get((y + dy, x + dx), ()):
                    d = km(p, pos)
                    if d <= MAX_WALK_KM:
                        yield rid, d

    failed = 0
    if "--bara-sparat" not in sys.argv:
        for dep in DEPARTURES:  # en hel omgång per avgångstid, så att den första snabbt ger ett användbart resultat
            for a in airports:
                path = CACHE / f"{a['iata']}-{DATE}-{dep.replace(':', '')}.json"
                if path.exists():
                    continue
                lat, lon = start[a["iata"]]
                url = (f"https://api.transitous.org/api/v1/one-to-all?one={lat:.5f},{lon:.5f}&time={DATE}T{dep}:00Z"
                       f"&maxTravelTime={MAX_MIN}&maxPreTransitTime=1200&transitModes={MODES}")
                res = curl(url)
                time.sleep(1)
                if "all" not in res:
                    failed += 1
                    print("  misslyckades:", a["iata"], dep, str(res)[:150], flush=True)
                    continue
                best = {}  # spara bara hållplatser vid skidorter: svaret är annars omkring 10 MB
                for s in res["all"]:
                    p = s["place"]
                    pos = (p["lat"], p["lon"])
                    for rid, d in near(pos):
                        t = s["duration"] + d * 1.3 / 0.075  # 4,5 km/h, 30 % omväg
                        if rid not in best or t < best[rid][0]:
                            best[rid] = [round(t), max(0, s["k"] - 1), p["name"], round(pos[0], 5), round(pos[1], 5)]
                path.write_text(json.dumps(best, ensure_ascii=False))
            print("Klar med avgång", dep, "UTC", flush=True)

    out = {}
    for a in airports:
        rows = {}
        for path in CACHE.glob(f"{a['iata']}-{DATE}-*.json"):
            for rid, row in json.loads(path.read_text()).items():
                if row[0] <= MAX_MIN and (rid not in rows or row[0] < rows[rid][0]):
                    rows[rid] = row
        out[a["iata"]] = rows
    # iata -> skidort -> [minuter, byten, hållplats, lat, lon]
    (HERE / "train.js").write_text("const TRAIN = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n", "utf-8")
    print(sum(map(len, out.values())), "resor -> train.js;", failed, "misslyckade anrop")


if __name__ == "__main__":
    main()
