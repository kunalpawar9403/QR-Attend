# QR Attend — Internal Face Inference & PAD Microservice

This internal service handles CPU/GPU-accelerated face detection, 1:1 embedding extraction, and Presentation Attack Detection (PAD) off the Node.js event loop.

## Security & Network Isolation
- **Never expose this service to the public internet.** Bind it to a private VPC/Docker network accessible only by the QR Attend Express backend.
- Authenticate every request via `X-Internal-Service-Key` matching `FACE_SERVICE_API_KEY`.

## Model Licensing Note
- Verify commercial licensing of any chosen model weights before production deployment (e.g., **InsightFace `buffalo_l` weights are non-commercial** unless licensed separately; prefer Apache-2.0 / MIT licensed models or a commercially licensed SDK/API).

## Endpoints
- `GET /health`
- `POST /v1/detect` -> `{ faceCount, qualityOk, reasonCode?, message? }`
- `POST /v1/embed` -> `{ embedding: number[], modelVersion: string }`
- `POST /v1/verify` -> `{ matched: boolean, modelVersion: string }`
- `POST /v1/pad` -> `{ passed: boolean, resultCode: string }`

## Manual Run (Internal Only)
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export INTERNAL_SERVICE_KEY="replace-with-strong-random-key"
uvicorn app:app --host 127.0.0.1 --port 8081
```
