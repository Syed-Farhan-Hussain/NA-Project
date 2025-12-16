from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
import numpy as np
import math
from .schemas import DifferentiationRequest, IntegrationRequest, AnalysisResponse, ErrorResponse
from .utils import parse_number, argmin
from . import numerics as nm

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Allow local frontend dev servers
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/differentiation-error", response_model=AnalysisResponse, responses={400: {"model": ErrorResponse}})
def differentiation_error(req: DifferentiationRequest):
    try:
        x0 = parse_number(req.x0)
    except Exception:
        raise HTTPException(status_code=422, detail="Invalid x0; provide number or expressions like 'pi/4'")

    if not (req.h_max > req.h_min > 0):
        raise HTTPException(status_code=422, detail="Require 0 < h_min < h_max")

    h_values = nm.make_h_values(req.h_min, req.h_max, req.num_points)

    method = req.method.lower()
    if method == "forward":
        y = nm.diff_forward(x0, h_values)
    elif method == "backward":
        y = nm.diff_backward(x0, h_values)
    elif method == "central":
        y = nm.diff_central(x0, h_values)
    else:
        raise HTTPException(status_code=400, detail="Unknown differentiation method")

    exact = nm.fprime_exact(x0)
    errors = np.abs(y - exact)

    k = argmin(errors)
    return AnalysisResponse(
        method=req.method.title() if req.method != "simpson13" else req.method,
        h_values=h_values.tolist(),
        errors=errors.tolist(),
        optimal_h=float(h_values[k]),
        optimal_error=float(errors[k]),
        optimal_index=int(k),
    )


@app.post("/integration-error", response_model=AnalysisResponse, responses={400: {"model": ErrorResponse}})
def integration_error(req: IntegrationRequest):
    try:
        a = parse_number(req.interval[0])
        b = parse_number(req.interval[1])
    except Exception:
        raise HTTPException(status_code=422, detail="Invalid interval; provide numbers or 'pi' tokens")

    if not (b > a):
        raise HTTPException(status_code=422, detail="Require b > a")

    try:
        fn, mult = nm.integration_method_fn(req.method)
    except Exception:
        raise HTTPException(status_code=400, detail="Unknown integration method")

    N_min = max(req.N_min, mult)
    N_max = max(req.N_max, N_min + mult)
    if N_max <= N_min:
        raise HTTPException(status_code=422, detail="Require N_max > N_min")

    N_list = []
    vals = []
    for p in np.linspace(math.log10(N_min), math.log10(N_max), req.num_points):
        N = int(round(10 ** p))
        if N < mult:
            N = mult
        N -= N % mult
        if N < mult:
            N += mult
        if not N_list or N != N_list[-1]:
            N_list.append(N)
    for N in N_list:
        vals.append(fn(a, b, N))

    exact = nm.integral_exact(a, b)
    errors = np.abs(np.array(vals) - exact)
    h_values = (b - a) / np.array(N_list, dtype=float)

    k = argmin(errors)
    return AnalysisResponse(
        method=req.method,
        h_values=h_values.tolist(),
        errors=errors.tolist(),
        optimal_h=float(h_values[k]),
        optimal_error=float(errors[k]),
        optimal_index=int(k),
    )


@app.get("/")
def root():
    return {"status": "ok"}
