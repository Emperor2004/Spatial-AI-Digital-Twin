"""
Spatial AI Digital Twin — Backend API
--------------------------------------
3 endpoints:
  POST /process      — upload a video, run pipeline, return job_id
  GET  /report/{id}  — get metrics JSON (accuracy, precision, recall, etc.)
  GET  /video/{id}   — download the annotated MP4

Run:  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import os, uuid, shutil
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from processor import process_video

# ── Directories ──────────────────────────────────────────────────────────────
UPLOAD_DIR = Path("uploads");   UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR = Path("outputs");   OUTPUT_DIR.mkdir(exist_ok=True)

# In-memory job store  {job_id: {"status": ..., "report": ..., "video": ...}}
JOBS: dict = {}

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="Spatial AI Safety API", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # tighten in production
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    import torch
    return {"status": "ok", "device": "cuda" if torch.cuda.is_available() else "cpu"}


@app.post("/process")
async def process(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    """
    Upload a video file (.mp4 / .avi / .mov).
    Returns a job_id immediately; processing runs in the background.
    Poll GET /report/{job_id} until status == "done".
    """
    if not file.filename.lower().endswith((".mp4", ".avi", ".mov", ".mkv")):
        raise HTTPException(400, "Only video files accepted (.mp4 .avi .mov .mkv)")

    job_id = str(uuid.uuid4())
    input_path  = UPLOAD_DIR / f"{job_id}_{file.filename}"
    output_path = OUTPUT_DIR / f"{job_id}_annotated.mp4"

    # Save uploaded file
    with open(input_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    JOBS[job_id] = {"status": "processing", "report": None, "video": None}

    # Run in background so the HTTP response returns immediately
    background_tasks.add_task(
        _run_pipeline, job_id, input_path, output_path
    )

    return {"job_id": job_id, "status": "processing"}


@app.get("/report/{job_id}")
def get_report(job_id: str):
    """
    Returns processing status and, when done, the full metrics report.
    Poll this every 2 seconds from your frontend.
    """
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return JSONResponse(job)


@app.get("/video/{job_id}")
def get_video(job_id: str):
    """
    Download the annotated output video once status == 'done'.
    """
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if job["status"] != "done":
        raise HTTPException(400, f"Job status: {job['status']}")
    video_path = job["video"]
    if not video_path or not Path(video_path).exists():
        raise HTTPException(404, "Annotated video not found")
    return FileResponse(
        video_path,
        media_type="video/mp4",
        filename="annotated_output.mp4",
    )


# ── Background task ───────────────────────────────────────────────────────────

def _run_pipeline(job_id: str, input_path: Path, output_path: Path):
    try:
        report = process_video(str(input_path), str(output_path))
        JOBS[job_id] = {
            "status": "done",
            "report": report,
            "video": str(output_path),
        }
    except Exception as e:
        JOBS[job_id] = {"status": "error", "report": None, "error": str(e), "video": None}
        raise
