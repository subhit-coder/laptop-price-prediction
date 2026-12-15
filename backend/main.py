"""LaptopIQ inference, using only the checked-in model and reference dataset."""
from contextlib import asynccontextmanager
from math import exp, hypot, isfinite
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

ROOT = Path(__file__).resolve().parents[1]
FIELDS = {"brand": "Company", "type": "TypeName", "cpu": "Cpu brand", "gpu": "Gpu brand", "os": "os"}
RESOLUTIONS = ["1920x1080", "2560x1440", "3840x2160", "1366x768", "1600x900"]


class Specs(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    brand: str = Field(min_length=1, max_length=40)
    type: str = Field(min_length=1, max_length=30)
    cpu: str = Field(min_length=1, max_length=40)
    gpu: str = Field(min_length=1, max_length=30)
    os: str = Field(min_length=1, max_length=30)
    ram: int = Field(ge=2, le=64)
    hdd: int = Field(ge=0, le=2048)
    ssd: int = Field(ge=0, le=2048)
    weight: float = Field(ge=.5, le=5)
    screen: float = Field(ge=10, le=18.4)
    resolution: str
    touchscreen: bool
    ips: bool


class Comparable(BaseModel):
    brand: str
    type: str
    cpu: str
    ram: int
    ssd: int
    price: int


class Estimate(BaseModel):
    price: int
    comparables: list[Comparable]


@asynccontextmanager
async def lifespan(app: FastAPI):
    data = pd.read_csv(ROOT / "df.csv")
    app.state.data = data
    app.state.options = {
        **{key: sorted(data[col].dropna().astype(str).unique().tolist()) for key, col in FIELDS.items()},
        "ram": sorted(int(x) for x in data.Ram.unique() if 2 <= x <= 64),
        "hdd": sorted(int(x) for x in data.HDD.unique() if 0 <= x <= 2048),
        "ssd": sorted(int(x) for x in data.SSD.unique() if 0 <= x <= 2048),
        "resolution": RESOLUTIONS,
    }
    # Joblib can execute Python during load: never accept a path or artifact from a request.
    app.state.pipeline = joblib.load(ROOT / "pipe.pkl")
    yield


app = FastAPI(title="LaptopIQ", lifespan=lifespan)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/options")
def options():
    return app.state.options


@app.post("/api/predict", response_model=Estimate)
def predict(s: Specs):
    for key, available in app.state.options.items():
        if getattr(s, key) not in available:
            raise HTTPException(422, f"Unsupported {key}; use the choices provided.")
    if not (s.ssd or s.hdd):
        raise HTTPException(422, "Choose an SSD or hard drive before estimating.")
    x, y = (int(part) for part in s.resolution.split("x"))
    ppi = hypot(x, y) / s.screen
    row = {col: getattr(s, key) for key, col in FIELDS.items()}
    row.update(Ram=s.ram, HDD=s.hdd, SSD=s.ssd, Weight=s.weight, Touchscreen=int(s.touchscreen), Ips=int(s.ips), ppi=ppi)
    pipeline = app.state.pipeline
    log_price = float(pipeline.predict(pd.DataFrame([row], columns=pipeline.feature_names_in_))[0])
    if not isfinite(log_price) or not 0 < log_price < 25:
        raise HTTPException(503, "The model could not estimate this configuration.")
    # Deterministic nearest reference rows. These are not offers or today's prices.
    data = app.state.data
    distance = (
        (data["Cpu brand"] != s.cpu) * 3 + (data.Company != s.brand) +
        (data.TypeName != s.type) + (data["Gpu brand"] != s.gpu) * .75 +
        (data.Ram - s.ram).abs() / 8 + (data.SSD - s.ssd).abs() / 512 +
        (data.HDD - s.hdd).abs() / 1024 + (data.ppi - ppi).abs() / 100
    )
    nearby = data.loc[distance.sort_values(kind="stable").index].drop_duplicates(
        subset=["Company", "TypeName", "Cpu brand", "Ram", "SSD", "Price"]
    ).head(3)
    return Estimate(price=int(exp(log_price)), comparables=[
        Comparable(brand=r["Company"], type=r["TypeName"], cpu=r["Cpu brand"],
                   ram=int(r["Ram"]), ssd=int(r["SSD"]), price=round(r["Price"]))
        for _, r in nearby.iterrows()
    ])


DIST = ROOT / "frontend" / "dist"
if (DIST / "index.html").is_file():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="ui-assets")

    @app.get("/", include_in_schema=False)
    def ui():
        return FileResponse(DIST / "index.html")
