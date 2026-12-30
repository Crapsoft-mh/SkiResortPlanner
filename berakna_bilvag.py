#!/usr/bin/env python3
"""Räknar ut bilväg och restid från varje flygplats till varje skidort -> drive.js

1. Skidortens insteg = liftarnas dalstationer (OpenSkiMap), högst MAX_ENTRIES per ort.
2. OSRM ger tid och sträcka för alla par. OSRM räknar med sommarvägar.
3. Går en rutt över ett vinterstängt pass räknas den om med Valhalla, med passen undantagna.
Svaren sparas i raw/, så skriptet kan avbrytas och köras igen utan nya anrop.
Kör hamta_data.py först.
"""
import hashlib, json, math, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
SITE = HERE / "public"
CACHE = RAW / "rutter"
LIFTS_URL = "https://tiles.openskimap.org/geojson/lifts.geojson"
OSRM = "https://router.project-osrm.org/table/v1/driving/"
VALHALLA = "https://valhalla1.openstreetmap.de/route"
MAX_ENTRIES = 6
MAX_MIN = 210          # par med längre restid sparas inte
MAX_SNAP_M = 400       # instegen ska ligga så nära en bilväg

# Pass som normalt är stängda för biltrafik hela eller stora delar av vintern (lat, lon från OSM).
CLOSED = {
    "Iseran": (45.4171, 7.0309), "Stelvio": (46.5286, 10.4532), "Umbrail": (46.5416, 10.4332),
    "Agnel": (44.6839, 6.9796), "Bonette": (44.3267, 6.8074), "Galibier": (45.0641, 6.4079),
    "Gavia": (46.3435, 10.4873), "Hochtor": (47.0812, 12.8426), "Nufenen": (46.4771, 8.3878),
    "Timmelsjoch": (46.9053, 11.0973), "Grand Saint-Bernard": (45.8691, 7.1704), "Furka": (46.5727, 8.4152),
    "Flüela": (46.7475, 9.9503), "Izoard": (44.8197, 6.7350), "Lombarde": (44.2027, 7.1501),
    "Cayolle": (44.2591, 6.7440), "Forcola di Livigno": (46.4409, 10.0562), "Albula": (46.5823, 9.8377),
    "Sanetsch": (46.3316, 7.2862), "Allos": (44.2972, 6.5938), "Susten": (46.7291, 8.4465),
    "Petit Saint-Bernard": (45.6792, 6.8829), "Finestre": (45.0720, 7.0533), "Assietta": (45.0704, 6.9571),
    "Croix de Coeur": (46.1217, 7.2324), "Grimsel": (46.5615, 8.3377), "Splügen": (46.5056, 9.3303),
    "Gotthard": (46.5593, 8.5612), "Penser Joch": (46.8188, 11.4413), "Champs": (44.1750, 6.6979),
    "Mont Cenis": (45.2598, 6.9009), "Croix-de-Fer": (45.2275, 6.2033), "Glandon": (45.2396, 6.1755),
    "San Bernardino": (46.4971, 9.1711), "Staller Sattel": (46.8877, 12.1997), "Manghen": (46.1733, 11.4415),
    "Oberalp": (46.6587, 8.6712), "Bielerhöhe": (46.9180, 10.0956), "Sarenne": (45.0875, 6.1491),
    "Madeleine": (45.4350, 6.3755), "San Marco": (46.0472, 9.6228), "Würzjoch": (46.6751, 11.8143),
    "Roselend": (45.6913, 6.6906), "Klausen": (46.8682, 8.8554), "Hahntennjoch": (47.2873, 10.6555),
    "Crocedomini": (45.9075, 10.4095), "Mortirolo": (46.2479, 10.2983), "Vivione": (46.0366, 10.1993),
    "Pré": (45.6903, 6.5980), "Joux Plane": (46.1296, 6.7129), "Colombière": (45.9922, 6.4757),
    "Sölkpass": (47.2717, 14.0797), "Furkajoch": (47.2666, 9.8329), "Vršič": (46.4348, 13.7437),
    "Noyer": (44.6925, 5.9843), "Sampeyre": (44.5510, 7.1196), "Pragel": (46.9994, 8.8695),
    "Croix (Vaud)": (46.3247, 7.1267), "Arpettaz": (45.7969, 6.4336), "Schönfeldsattel": (46.9835, 13.7756),
    "Grosse Scheidegg": (46.6559, 8.1019),
}


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


last_call = 0.0


def fetch(url, body=None):
    """Hämtar JSON med cache, högst ett anrop per sekund (tjänsternas regler)."""
    global last_call
    path = CACHE / (hashlib.sha1((url + (body or "")).encode()).hexdigest() + ".json")
    if path.exists():
        return json.loads(path.read_text())
    cmd = ["curl", "-sS", "-m", "60", "-A", "ski-map-data-script/1.0", url]
    if body:
        cmd += ["-H", "Content-Type: application/json", "-d", body]
    for attempt in range(5):
        time.sleep(max(0, last_call + 1.1 - time.time()))
        text = subprocess.run(cmd, capture_output=True, text=True).stdout
        last_call = time.time()
        try:
            data = json.loads(text)
        except ValueError:
            data = None
        # Valhalla 442 = ingen väg finns; det är ett giltigt svar.
        if data and (data.get("code") == "Ok" or "trip" in data or data.get("error_code") == 442):
            path.write_text(json.dumps(data))
            return data
        print("  nytt försök:", text[:150].replace("\n", " "), flush=True)
        time.sleep(5 * 2 ** attempt)
    sys.exit("Ruttjänsten svarar inte. Kör skriptet igen senare, det fortsätter där det slutade.")


def table(sources, dests):
    """-> (minuter[s][d], km[s][d], snapavstånd[d])"""
    pts = ";".join(f"{lon:.5f},{lat:.5f}" for lat, lon in sources + dests)
    n = len(sources)
    d = fetch(f"{OSRM}{pts}?annotations=duration,distance&sources={';'.join(map(str, range(n)))}"
              f"&destinations={';'.join(map(str, range(n, n + len(dests))))}")
    conv = lambda rows, k: [[None if v is None else v / k for v in row] for row in rows]
    return conv(d["durations"], 60), conv(d["distances"], 1000), [w["distance"] for w in d["destinations"]]


def big_table(sources, dests):
    """Alla mot alla, uppdelat i anrop om högst 100 punkter."""
    mins, kms, snap = [[] for _ in sources], [[] for _ in sources], []
    step = 100 - len(sources)
    for i in range(0, len(dests), step):
        t, k, s = table(sources, dests[i:i + step])
        for j in range(len(sources)):
            mins[j] += t[j]
            kms[j] += k[j]
        snap += s
        print(f"  {min(i + step, len(dests))}/{len(dests)}", flush=True)
    return mins, kms, snap


def winter_route(a, b):
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    near = sorted(CLOSED.values(), key=lambda p: km(p, mid))[:50]  # tjänstens gräns
    loc = lambda p: {"lat": p[0], "lon": p[1]}
    d = fetch(VALHALLA, json.dumps({"locations": [loc(a), loc(b)], "costing": "auto", "directions_type": "none",
                                    "exclude_locations": [loc(p) for p in near]}))
    if "trip" not in d:
        return None
    s = d["trip"]["summary"]
    return s["time"] / 60, s["length"]


def entries(resorts):
    stations = {r["id"]: [] for r in resorts}
    for f in json.loads((RAW / "lifts.geojson").read_text("utf-8"))["features"]:
        p, g = f["properties"], f["geometry"]
        if g["type"] != "LineString" or p.get("status") != "operating" or p["liftType"] in ("magic_carpet", "railway"):
            continue
        low = min((g["coordinates"][0], g["coordinates"][-1]), key=lambda c: c[2] if len(c) > 2 else 9e9)
        if len(low) < 3:
            continue
        for area in p.get("skiAreas") or []:
            if area["properties"]["id"] in stations:
                stations[area["properties"]["id"]].append((low[2], (round(low[1], 5), round(low[0], 5))))
    out = []
    for i, r in enumerate(resorts):
        cand = [pos for ele, pos in sorted(stations[r["id"]]) if ele <= r["bottom"] + r["drop"] / 2]
        chosen = cand[:1] or [(r["lat"], r["lon"])]
        while len(chosen) < MAX_ENTRIES and cand:
            far = max(cand, key=lambda c: min(km(c, x) for x in chosen))
            if min(km(far, x) for x in chosen) < 1:
                break
            chosen.append(far)
        out += [(i, pos) for pos in chosen]
    return out


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    if not (RAW / "lifts.geojson").exists():
        subprocess.run(["curl", "-fsSL", "--compressed", "-o", str(RAW / "lifts.geojson"), LIFTS_URL], check=True)
    data = json.loads((SITE / "data.js").read_text("utf-8")[len("const DATA = "):].rstrip().rstrip(";"))
    airports, resorts = data["airports"], data["resorts"]
    ent = entries(resorts)
    ap = [(a["lat"], a["lon"]) for a in airports]
    names, passes = list(CLOSED), list(CLOSED.values())
    print(f"{len(airports)} flygplatser, {len(resorts)} skidorter, {len(ent)} insteg")
    print("Flygplats -> insteg")
    T, K, snap = big_table(ap, [e[1] for e in ent])
    print("Flygplats -> pass")
    TP, _, _ = big_table(ap, passes)
    print("Pass -> insteg")
    PT, _, _ = big_table(passes, [e[1] for e in ent])

    by_resort = {}
    for j, (i, _) in enumerate(ent):
        by_resort.setdefault(i, []).append(j)
    drive, jobs = {a["iata"]: {} for a in airports}, []
    for s, a in enumerate(airports):
        for i, js in by_resort.items():
            ok = [j for j in js if snap[j] <= MAX_SNAP_M] or [min(js, key=lambda j: snap[j])]
            ok = sorted((j for j in ok if T[s][j] is not None and T[s][j] <= MAX_MIN), key=lambda j: T[s][j])
            closed = {j: [names[p] for p in range(len(passes)) if TP[s][p] is not None and PT[p][j] is not None
                          and TP[s][p] + PT[p][j] - T[s][j] < 1] for j in ok}
            free = next((j for j in ok if not closed[j]), None)
            if free is not None:
                drive[a["iata"]][i] = (T[s][free], K[s][free], ent[free][1], False)
            # Omräkning behövs bara om ett stängt pass gav tydligt kortare tid.
            if ok and closed[ok[0]] and (free is None or T[s][free] - T[s][ok[0]] > 5):
                jobs.append((s, i, ok[0], closed[ok[0]]))
    print(len(jobs), "resor går över vinterstängda pass")
    if "--rakna" in sys.argv:
        return
    changed = 0
    for n, (s, i, j, via) in enumerate(jobs, 1):
        res = winter_route(ap[s], ent[j][1])
        cur = drive[airports[s]["iata"]].get(i)
        if res and res[0] <= MAX_MIN and (cur is None or res[0] < cur[0]):
            drive[airports[s]["iata"]][i] = (res[0], res[1], ent[j][1], True)
            changed += 1
        if n % 25 == 0:
            print(f"  {n}/{len(jobs)}", flush=True)
    # iata -> skidort -> [km, minuter, lat, lon för insteget]
    out = {iata: {resorts[i]["id"][:10]: [round(k), round(t), *pos] for i, (t, k, pos, _) in rows.items()}
           for iata, rows in drive.items()}
    (SITE / "drive.js").write_text("const DRIVE = " + json.dumps(out, separators=(",", ":")) + ";\n")
    print(sum(map(len, out.values())), "sträckor ->", "drive.js;", changed, "från Valhalla")


if __name__ == "__main__":
    main()
