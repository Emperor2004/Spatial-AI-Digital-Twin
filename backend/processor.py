"""
Video processing pipeline.
For each frame:
  1. YOLOv11n   → detect workers (bounding boxes)
  2. Simple depth proxy (bbox bottom-y → Z estimate, no GPU depth model needed for demo)
  3. PPO model  → SAFE / UNSAFE classification
  4. Annotate frame with bbox, risk colour, RL decision
  5. Accumulate metrics

Returns a metrics dict and writes an annotated .mp4 file.

NOTE: We intentionally avoid running Depth Anything V2 here so the demo
runs fast even on CPU. Instead, we use a simple heuristic Z from the
bbox position (lower in frame = closer). This is clearly labelled in
the report. For a production system, swap in depth_estimator.py.
"""

import cv2
import math
import time
import numpy as np
from pathlib import Path
from model import predict, assess_risk, MACHINES

# ── Colours (BGR) ─────────────────────────────────────────────────────────────
RISK_BGR = {
    "SAFE":     (85,  221,  34),
    "LOW":      (0,   238, 170),
    "MEDIUM":   (0,   170, 255),
    "HIGH":     (0,    68, 255),
    "CRITICAL": (0,     0, 204),
}

# ── Load YOLOv11 once ─────────────────────────────────────────────────────────
_yolo = None

def _get_yolo():
    global _yolo
    if _yolo is None:
        try:
            from ultralytics import YOLO
            _yolo = YOLO("yolo11n.pt")   # auto-downloads on first run
            print("[processor] YOLOv11n loaded")
        except Exception as e:
            print(f"[processor] YOLO unavailable ({e}), using mock detections")
            _yolo = "mock"
    return _yolo


# ── Frame-level helper ────────────────────────────────────────────────────────

def _detect_workers(frame_bgr, yolo, device):
    """Return list of dicts: {bbox:[x1,y1,x2,y2], conf}"""
    if yolo == "mock":
        # generate 2 fake workers for demo purposes when YOLO is missing
        H, W = frame_bgr.shape[:2]
        return [
            {"bbox": [W//4 - 20, H//2 - 40, W//4 + 20, H//2 + 40], "conf": 0.85},
            {"bbox": [3*W//4 - 20, H//3 - 40, 3*W//4 + 20, H//3 + 40], "conf": 0.78},
        ]
    results = yolo(frame_bgr, conf=0.20, classes=[0], verbose=False, device=device)
    dets = []
    for r in results:
        for box in r.boxes:
            dets.append({
                "bbox": list(map(int, box.xyxy[0])),
                "conf": float(box.conf[0]),
            })
    return dets


def _bbox_to_world(bbox, frame_h, frame_w):
    """
    Quick heuristic: convert pixel bbox to approximate floor (x, z).
    - x: horizontal position  → floor X ∈ [-9.5, 9.5]
    - z: vertical  (bottom-y) → floor Z ∈ [0.5, 13.5]
      (lower in frame assumed closer = smaller Z, upper = larger Z)
    """
    x1, y1, x2, y2 = bbox
    cx = (x1 + x2) / 2
    cy_bottom = y2              # bottom of bbox

    wx = (cx / frame_w - 0.5) * 19.0           # [-9.5, 9.5]
    wz = (1.0 - cy_bottom / frame_h) * 13.0 + 0.5  # [0.5, 13.5]
    return float(np.clip(wx, -9.5, 9.5)), float(np.clip(wz, 0.5, 13.5))


def _annotate_frame(frame, workers_data, rl_action, frame_idx, fps):
    """Draw bboxes, risk labels, machine zones, RL decision banner."""
    ann = frame.copy()
    H, W = ann.shape[:2]

    # ── Alert banner ──────────────────────────────────────────────────────────
    if rl_action == 1:
        cv2.rectangle(ann, (0, 0), (W, 44), (0, 0, 170), cv2.FILLED)
        cv2.putText(ann, "  SAFETY ALERT — UNSAFE — RL AGENT TRIGGERED",
                    (6, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.70, (60, 100, 255), 2)
    else:
        cv2.rectangle(ann, (0, 0), (W, 44), (20, 60, 20), cv2.FILLED)
        cv2.putText(ann, "  STATUS: ALL CLEAR",
                    (6, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.70, (60, 220, 80), 2)

    # ── Worker boxes ──────────────────────────────────────────────────────────
    for i, wd in enumerate(workers_data):
        x1, y1, x2, y2 = wd["bbox"]
        risk  = wd["risk"]["level"]
        col   = RISK_BGR.get(risk, (85, 221, 34))
        lw    = 3 if risk in ("HIGH", "CRITICAL") else 2
        nm    = wd["risk"]["nearest"].split("_")[0] if wd["risk"]["nearest"] else "?"
        label = f"W{i+1} {risk}"
        dist  = f"{wd['risk']['dist_m']:.1f}m to {nm}"

        cv2.rectangle(ann, (x1, y1), (x2, y2), col, lw)
        cv2.putText(ann, label, (x1, max(y1 - 20, 14)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.55, col, 2)
        cv2.putText(ann, dist,  (x1, max(y1 - 4,  26)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.38, col, 1)

    # ── Frame counter ─────────────────────────────────────────────────────────
    ts = frame_idx / max(fps, 1)
    cv2.putText(ann, f"Frame {frame_idx:04d}  |  {ts:.1f}s  |  Workers: {len(workers_data)}",
                (4, H - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.36, (160, 160, 160), 1)

    return ann


# ── Main pipeline ─────────────────────────────────────────────────────────────

def process_video(input_path: str, output_path: str) -> dict:
    """
    Process a video file end-to-end.
    Returns a metrics report dict.
    """
    t_start = time.time()

    # ── Device ────────────────────────────────────────────────────────────────
    import torch
    device = "cuda" if torch.cuda.is_available() else "cpu"

    yolo = _get_yolo()

    # ── Open video ────────────────────────────────────────────────────────────
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        raise ValueError(f"Cannot open video: {input_path}")

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps          = cap.get(cv2.CAP_PROP_FPS) or 25.0
    W            = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    H            = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    # ── Output writer ─────────────────────────────────────────────────────────
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(output_path, fourcc, fps, (W, H))

    # ── Metric accumulators ───────────────────────────────────────────────────
    tp = fp = fn = tn = 0
    risk_counts     = {"SAFE": 0, "LOW": 0, "MEDIUM": 0, "HIGH": 0, "CRITICAL": 0}
    machine_hits    = {m["id"]: 0 for m in MACHINES}
    total_det       = 0
    frames_with_det = 0
    frame_idx       = 0

    # ── Previous positions for velocity ───────────────────────────────────────
    prev_world: dict = {}   # worker_index → (wx, wz)

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_idx += 1

        # Resize to 640×480 for consistent processing
        frame_proc = cv2.resize(frame, (640, 480), interpolation=cv2.INTER_AREA)

        # ── Detect ────────────────────────────────────────────────────────────
        dets = _detect_workers(frame_proc, yolo, device)
        total_det       += len(dets)
        frames_with_det += (1 if dets else 0)

        # ── Build workers list for PPO obs ────────────────────────────────────
        workers_data = []
        workers_for_obs = []
        for i, det in enumerate(dets[:5]):   # cap at MAX_WORKERS
            wx, wz = _bbox_to_world(det["bbox"], 480, 640)

            # Velocity from previous frame
            if i in prev_world:
                vx = wx - prev_world[i][0]
                vz = wz - prev_world[i][1]
            else:
                vx, vz = 0.0, 0.0
            prev_world[i] = (wx, wz)

            risk = assess_risk(wx, wz)

            # Track machine violations
            if risk["level"] not in ("SAFE", "LOW") and risk["nearest"]:
                machine_hits[risk["nearest"]] += 1

            workers_data.append({
                "bbox": det["bbox"],
                "conf": det["conf"],
                "wx": wx, "wz": wz,
                "risk": risk,
            })
            workers_for_obs.append({"x": wx, "z": wz, "vx": vx, "vz": vz})

        # ── PPO inference ──────────────────────────────────────────────────────
        rl_action = predict(workers_for_obs)     # 0=SAFE, 1=UNSAFE

        # ── Ground truth (rule-based proxy) ───────────────────────────────────
        actually_unsafe = any(
            w["risk"]["level"] not in ("SAFE", "LOW") for w in workers_data
        )

        worst_risk = "SAFE"
        risk_order = ["SAFE", "LOW", "MEDIUM", "HIGH", "CRITICAL"]
        for w in workers_data:
            lvl = w["risk"]["level"]
            risk_counts[lvl] += 1
            if risk_order.index(lvl) > risk_order.index(worst_risk):
                worst_risk = lvl

        # ── Confusion matrix ──────────────────────────────────────────────────
        pred_unsafe = (rl_action == 1)
        if pred_unsafe and actually_unsafe:    tp += 1
        elif not pred_unsafe and not actually_unsafe: tn += 1
        elif pred_unsafe and not actually_unsafe:     fp += 1
        else:                                          fn += 1

        # ── Annotate & write ──────────────────────────────────────────────────
        ann = _annotate_frame(frame_proc, workers_data, rl_action, frame_idx, fps)

        # Resize back to original if needed
        if (W, H) != (640, 480):
            ann = cv2.resize(ann, (W, H))
        writer.write(ann)

    cap.release()
    writer.release()

    # ── Compute metrics ───────────────────────────────────────────────────────
    total = tp + fp + fn + tn
    prec  = tp / max(tp + fp, 1)
    rec   = tp / max(tp + fn, 1)
    f1    = 2 * prec * rec / max(prec + rec, 1e-9)
    acc   = (tp + tn) / max(total, 1)
    fnr   = fn / max(tp + fn, 1)   # false negative rate (missed dangers)
    fpr   = fp / max(tn + fp, 1)   # false positive rate (false alarms)
    det_rate = frames_with_det / max(frame_idx, 1)

    elapsed = time.time() - t_start

    report = {
        # ── Summary ────────────────────────────────────────────────────────
        "summary": {
            "total_frames":        frame_idx,
            "frames_with_workers": frames_with_det,
            "detection_rate_pct":  round(det_rate * 100, 1),
            "total_detections":    total_det,
            "video_duration_s":    round(frame_idx / fps, 1),
            "processing_time_s":   round(elapsed, 1),
            "device":              device,
        },
        # ── Metrics ────────────────────────────────────────────────────────
        "metrics": {
            "accuracy":             round(acc,  3),
            "precision":            round(prec, 3),
            "recall":               round(rec,  3),
            "f1_score":             round(f1,   3),
            "false_negative_rate":  round(fnr,  3),
            "false_positive_rate":  round(fpr,  3),
        },
        # ── Confusion matrix ───────────────────────────────────────────────
        "confusion_matrix": {
            "true_positive":  tp,
            "true_negative":  tn,
            "false_positive": fp,
            "false_negative": fn,
        },
        # ── Risk breakdown ─────────────────────────────────────────────────
        "risk_distribution": risk_counts,
        # ── Machine violations ─────────────────────────────────────────────
        "machine_violations": machine_hits,
        # ── Notes ──────────────────────────────────────────────────────────
        "notes": {
            "ground_truth": "Rule-based proxy (2m threshold). No human-annotated labels.",
            "depth":        "Heuristic Z from bbox position (no depth model for demo).",
            "model":        "PPO CleanRL: Linear(50→128)→Tanh→Linear(128→128)→Tanh, actor(128→2).",
        },
    }

    print(f"[processor] Done. {frame_idx} frames in {elapsed:.1f}s  "
          f"acc={acc:.2f} prec={prec:.2f} rec={rec:.2f} f1={f1:.2f}")
    return report
