from typing import List, Optional, Literal, Union, Tuple
from pydantic import BaseModel, Field, field_validator


DiffMethod = Literal["forward", "backward", "central"]
IntMethod = Literal["trapezoid", "simpson13", "simpson38", "boole", "weddle"]
ErrorType = Literal["absolute", "relative", "both"]


class DifferentiationRequest(BaseModel):
    method: DiffMethod
    func: str = Field(default="sin(x)")
    x0: Union[float, str] = Field(default="pi/4")
    h_min: float = Field(default=1e-12, gt=0)
    h_max: float = Field(default=1e-1, gt=0)
    num_points: int = Field(default=50, ge=5)
    error_type: ErrorType = Field(default="absolute")

    @field_validator("h_max")
    @classmethod
    def check_h(cls, v: float) -> float:
        return float(v)

    @field_validator("num_points")
    @classmethod
    def check_points(cls, v: int) -> int:
        return int(v)


class IntegrationRequest(BaseModel):
    method: IntMethod
    func: str = Field(default="sin(x)")
    interval: Tuple[Union[float, str], Union[float, str]] = (0.0, "pi")
    N_min: int = Field(default=6, ge=2)
    N_max: int = Field(default=10_000, ge=2)
    num_points: int = Field(default=20, ge=5)
    error_type: ErrorType = Field(default="absolute")


class ErrorResponse(BaseModel):
    error: str
    message: str
    details: Optional[dict] = None


class AnalysisResponse(BaseModel):
    method: str
    h_values: List[float]
    errors: List[float]
    errors_relative: List[float]
    optimal_h: float
    optimal_error: float
    optimal_index: int
