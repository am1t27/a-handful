# earshot readings for the rendered WAVs, models loaded once:  <earshot venv python> tests/listen.py <dir>
import sys, glob, os
from earshot import api
d = sys.argv[1]
ALTS = ["a synthesizer pad", "a glockenspiel note", "a gong", "a singing bowl", "an electric piano note"]
for n in (sys.argv[2:] or ["ideal", "hard", "tenor"]):
    f = os.path.join(d, n + ".wav")
    a, b, c = api.match(f, "a large church bell struck once", ALTS), api.realness(f), api.match(f, {"cow": "a cow bell", "gong": "a gong or metal plate struck"}.get(n, "a church bell in a stone tower"))
    print(n, "|", a["summary"][:330], "\n   ", b["summary"][:210], "\n   ", c["summary"][:120])
