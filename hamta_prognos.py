#!/usr/bin/env python3
"""Hämtar snöprognosen för alla skidorter -> public/forecast.json: var det väntas mest snö, och när det snöar

Körs två gånger om dagen av .github/workflows/snoprognos.yml, så att besökarna slipper hämta prognosen själva.
Väderdata: Open-Meteo.com (gratis för icke-kommersiellt bruk).
"""
import json, math, subprocess, sys, time
from datetime import datetime, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parent / "public"
HOURS = 72
SNOW_HOURS = 48  # timmar som sparas för "snöar just nu"; sidan slutar visa prognosen efter 36
PAUSE = 12  # sekunder mellan anropen; Open-Meteo tillåter 600 orter i minuten
MIN_PISTE_KM, MIN_DROP = 40, 600  # bara orter som är stora nog att resa till
MIN_CM = 5
MAX_ROWS = 10
MIN_APART_KM = 12  # grannorter får samma väder; visa bara den snörikaste


def km(a, b):
    p = math.pi / 180
    h = math.sin((b["lat"] - a["lat"]) * p / 2) ** 2 + math.cos(a["lat"] * p) * math.cos(b["lat"] * p) * math.sin((b["lon"] - a["lon"]) * p / 2) ** 2
    return 12742 * math.asin(h ** .5)


def fetch(part):
    url = ("https://api.open-meteo.com/v1/forecast?hourly=snowfall&forecast_hours=%d&latitude=%s&longitude=%s&elevation=%s"
           % (HOURS, *(",".join(str(r[k]) for r in part) for k in ("lat", "lon", "top"))))
    for attempt in range(4):
        out = subprocess.run(["curl", "-sS", "--compressed", "-m", "40", url], capture_output=True, text=True)
        try:
            res = json.loads(out.stdout)
            res = res if isinstance(res, list) else [res]
            if len(res) == len(part) and all("hourly" in x for x in res):
                return res
        except ValueError:
            pass
        print("försök", attempt + 1, "misslyckades:", (out.stdout or out.stderr)[:200], file=sys.stderr)
        time.sleep(20)
    sys.exit("Open-Meteo svarade inte; den gamla prognosen behålls.")


def main():
    data = json.loads((SITE / "data.js").read_text("utf-8")[len("const DATA = "):].rstrip().rstrip(";"))
    resorts = data["resorts"]
    ranked, snow, start = [], {}, None
    for i in range(0, len(resorts), 100):
        if i:
            time.sleep(PAUSE)
        part = resorts[i:i + 100]
        for r, res in zip(part, fetch(part)):
            fall = [x or 0 for x in res["hourly"]["snowfall"]]
            hour = res["hourly"]["time"][0]
            start = start or hour
            if (r.get("pisteKm") or 0) >= MIN_PISTE_KM and r["drop"] >= MIN_DROP:
                ranked.append((round(sum(fall)), r))
            # Snöfall i mm per timme. Ett nytt klockslag under körningen flyttar bara raden ett steg.
            shift = int((datetime.fromisoformat(hour) - datetime.fromisoformat(start)).total_seconds() // 3600)
            mm = [0] * shift + [max(1, round(x * 10)) if x else 0 for x in fall[:SNOW_HOURS]]
            if any(mm):
                snow[r["id"][:10]] = mm[:SNOW_HOURS]
    ranked.sort(key=lambda x: -x[0])
    top = []
    for cm, r in ranked:
        if cm < MIN_CM or len(top) == MAX_ROWS:
            break
        if all(km(r, other) >= MIN_APART_KM for _, other in top):
            top.append((cm, r))
    out = {"updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "hours": HOURS, "start": start + "Z",
           "resorts": [{"id": r["id"][:10], "cm": cm} for cm, r in top],
           "snow": snow}
    (SITE / "forecast.json").write_text(json.dumps(out, separators=(",", ":")) + "\n", "utf-8")
    print(len(resorts), "orter kontrollerade,", len(snow), "får snö inom två dygn. Mest:", ", ".join(f"{r['name'][:30]} {cm} cm" for cm, r in top) or "ingen snö")


if __name__ == "__main__":
    main()
