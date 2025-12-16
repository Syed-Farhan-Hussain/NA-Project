import math
import numpy as np

EPS = np.finfo(float).eps


def f_sin(x: np.ndarray | float) -> np.ndarray | float:
    return np.sin(x)


def fprime_exact_sin(x0: float) -> float:
    return math.cos(x0)


def integral_exact_sin(a: float, b: float) -> float:
    return -math.cos(b) + math.cos(a)


def make_h_values(h_min: float, h_max: float, num_points: int) -> np.ndarray:
    h_min = max(h_min, 10.0 * EPS)
    return np.logspace(math.log10(h_max), math.log10(h_min), num=num_points)


def diff_forward(func, x0: float, h_values: np.ndarray) -> np.ndarray:
    x0 = float(x0)
    return (func(x0 + h_values) - func(x0)) / h_values


def diff_backward(func, x0: float, h_values: np.ndarray) -> np.ndarray:
    x0 = float(x0)
    return (func(x0) - func(x0 - h_values)) / h_values


def diff_central(func, x0: float, h_values: np.ndarray) -> np.ndarray:
    x0 = float(x0)
    return (func(x0 + h_values) - func(x0 - h_values)) / (2.0 * h_values)


def trap_rule(func, a: float, b: float, N: int) -> float:
    h = (b - a) / N
    x = np.linspace(a, b, N + 1)
    y = func(x)
    return h * (0.5 * y[0] + y[1:-1].sum() + 0.5 * y[-1])


def simpson_13(func, a: float, b: float, N: int) -> float:
    h = (b - a) / N
    x = np.linspace(a, b, N + 1)
    y = func(x)
    S = y[0] + y[-1] + 4.0 * y[1:-1:2].sum() + 2.0 * y[2:-2:2].sum()
    return h * S / 3.0


def simpson_38(func, a: float, b: float, N: int) -> float:
    h = (b - a) / N
    x = np.linspace(a, b, N + 1)
    y = func(x)
    S = y[0] + y[-1]
    S += 3.0 * (y[1:-1:3].sum() + y[2:-1:3].sum())
    S += 2.0 * y[3:-3:3].sum()
    return 3.0 * h * S / 8.0


def boole_rule(func, a: float, b: float, N: int) -> float:
    h = (b - a) / N
    x = np.linspace(a, b, N + 1)
    y = func(x)
    total = 0.0
    for i in range(0, N, 4):
        y0, y1, y2, y3, y4 = y[i:i+5]
        total += (7*y0 + 32*y1 + 12*y2 + 32*y3 + 7*y4)
    return 2.0 * h * total / 45.0


def weddle_rule(func, a: float, b: float, N: int) -> float:
    h = (b - a) / N
    x = np.linspace(a, b, N + 1)
    y = func(x)
    total = 0.0
    for i in range(0, N, 6):
        y0, y1, y2, y3, y4, y5, y6 = y[i:i+7]
        total += (y0 + 5*y1 + y2 + 6*y3 + y4 + 5*y5 + y6)
    return 3.0 * h * total / 10.0


def integration_method_fn(name: str):
    name = name.lower()
    if name == "trapezoid":
        return trap_rule, 1
    if name in ("simpson13", "simpson_1_3", "simpson_13"):
        return simpson_13, 2
    if name in ("simpson38", "simpson_3_8", "simpson_38"):
        return simpson_38, 3
    if name == "boole":
        return boole_rule, 4
    if name == "weddle":
        return weddle_rule, 6
    raise ValueError("unknown method")
