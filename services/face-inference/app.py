import os
from typing import List, Optional
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(title="QR Attend Internal Face Inference Service", version="1.0.0")

INTERNAL_KEY = os.environ.get("INTERNAL_SERVICE_KEY", "")
MODEL_VERSION = os.environ.get("FACE_MODEL_VERSION", "arcface-r100-v1")


def verify_internal_key(x_internal_service_key: Optional[str]) -> None:
    if not INTERNAL_KEY or x_internal_service_key != INTERNAL_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized internal service request")


class DetectRequest(BaseModel):
    imageBase64: str


class EmbedRequest(BaseModel):
    samplesBase64: List[str]
    modelVersion: Optional[str] = None


class VerifyRequest(BaseModel):
    probeImageBase64: str
    enrolledEmbedding: List[float]
    threshold: float = 0.68
    modelVersion: Optional[str] = None


class PadRequest(BaseModel):
    framesBase64: List[str]
    action: str


@app.get("/health")
def health(x_internal_service_key: Optional[str] = Header(default=None)):
    verify_internal_key(x_internal_service_key)
    return {"status": "ok", "modelVersion": MODEL_VERSION}


@app.post("/v1/detect")
def detect_face(_req: DetectRequest, x_internal_service_key: Optional[str] = Header(default=None)):
    verify_internal_key(x_internal_service_key)
    raise HTTPException(
        status_code=501,
        detail="Mount validated ONNX face detection model weights before enabling inference.",
    )


@app.post("/v1/embed")
def extract_embedding(_req: EmbedRequest, x_internal_service_key: Optional[str] = Header(default=None)):
    verify_internal_key(x_internal_service_key)
    raise HTTPException(
        status_code=501,
        detail="Mount validated ONNX face embedding model weights before enabling inference.",
    )


@app.post("/v1/verify")
def verify_one_to_one(_req: VerifyRequest, x_internal_service_key: Optional[str] = Header(default=None)):
    verify_internal_key(x_internal_service_key)
    raise HTTPException(
        status_code=501,
        detail="Mount validated ONNX face verification model weights before enabling inference.",
    )


@app.post("/v1/pad")
def verify_pad(_req: PadRequest, x_internal_service_key: Optional[str] = Header(default=None)):
    verify_internal_key(x_internal_service_key)
    raise HTTPException(
        status_code=501,
        detail="Mount validated PAD anti-spoofing model weights before enabling inference.",
    )
