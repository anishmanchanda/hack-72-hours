"""Writes 50 timelines with every deadline worked out by Python's datetime, separately from rules.js."""
import json, pathlib, random
from datetime import datetime, timedelta as T
random.seed(72); out = []
fixed = [datetime(2026,12,29,18), datetime(2027,2,26,0), datetime(2028,2,27,5), datetime(2026,12,31,23,59), datetime(2027,6,30,12)]
for i in range(50):
    s = fixed[i] if i < 5 else datetime(2026,1,1) + T(minutes=random.randrange(0, 1051200))
    rep = s + T(minutes=random.randrange(10, 7200)); ass = rep + T(minutes=random.randrange(60, 5760)) if i % 3 else None
    sur = (ass or rep) + T(minutes=random.randrange(1440, 20160)) if i % 2 else None
    due = dict(report=s+T(hours=72), form=s+T(days=7), assessor=rep+T(hours=48), survey=(ass or rep+T(hours=48))+T(days=10), survey_table=(ass or rep+T(hours=48))+T(hours=72))
    if sur: due["pay"] = sur + T(days=15)
    f = lambda d: d.strftime("%Y-%m-%dT%H:%M:00+05:30") if d else None
    out.append(dict(start=f(s), reported=f(rep), assessor=f(ass), surveyed=f(sur), due={k: f(v) for k, v in due.items()}))
pathlib.Path(__file__).with_name("timelines.json").write_text(json.dumps(out, indent=0))
