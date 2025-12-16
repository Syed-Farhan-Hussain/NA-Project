import math
from typing import Union


def parse_number(value: Union[str, float, int]) -> float:
    if isinstance(value, (int, float)):
        return float(value)
    s = str(value).strip().lower()
    s = s.replace(" ", "")
    if s == "pi":
        return math.pi
    if "/" in s and "pi" in s:
        num, den = s.split("/")
        num_val = math.pi if num == "pi" else float(num)
        den_val = math.pi if den == "pi" else float(den)
        return num_val / den_val
    if "pi" in s:
        coeff = s.replace("pi", "")
        coeff = "1" if coeff in ("", "+") else ("-1" if coeff == "-" else coeff)
        return float(coeff) * math.pi
    return float(s)


def argmin(values):
    best_i = 0
    best_v = float("inf")
    for i, v in enumerate(values):
        if v < best_v:
            best_v = v
            best_i = i
    return best_i
