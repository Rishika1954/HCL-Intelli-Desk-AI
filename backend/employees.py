import json
from functools import lru_cache

from .config import EMPLOYEES_PATH


@lru_cache(maxsize=1)
def load_employees() -> dict:
    raw = json.loads(EMPLOYEES_PATH.read_text(encoding="utf-8"))
    employees = raw["employees"]
    counts: dict[str, int] = {}
    for e in employees:
        counts[e["department"]] = counts.get(e["department"], 0) + 1
    headcount = [{"department": d, "count": c} for d, c in sorted(counts.items(), key=lambda x: (-x[1], x[0]))]
    return {"notice": raw.get("notice", ""), "employees": employees, "headcount": headcount}
