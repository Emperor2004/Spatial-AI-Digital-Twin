"use client";

/**
 * VideoAnalysis page — drop into src/app/analysis/page.tsx
 *
 * Completely standalone: does NOT touch Scene3D, useDashboardStore,
 * or any other existing component.
 *
 * Shows:
 *  1. Video upload (drag-and-drop or click)
 *  2. Processing progress with polling
 *  3. Metrics report: accuracy, precision, recall, F1, confusion matrix,
 *     risk distribution, machine violations
 *  4. Annotated video download / inline preview
 */

import React, { useState, useRef, useCallback } from "react";

// ── Types ─────────────────────────────────────────────────────────────────────
type JobStatus = "idle" | "uploading" | "processing" | "done" | "error";

interface Report {
  summary: {
    total_frames: number;
    frames_with_workers: number;
    detection_rate_pct: number;
    total_detections: number;
    video_duration_s: number;
    processing_time_s: number;
    device: string;
  };
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    false_negative_rate: number;
    false_positive_rate: number;
  };
  confusion_matrix: {
    true_positive: number;
    true_negative: number;
    false_positive: number;
    false_negative: number;
  };
  risk_distribution: Record<string, number>;
  machine_violations: Record<string, number>;
  notes: Record<string, string>;
}

// ── Config ────────────────────────────────────────────────────────────────────
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const POLL_MS  = 2000;

// ── Colours ───────────────────────────────────────────────────────────────────
const RISK_COLORS: Record<string, string> = {
  SAFE:     "#22DD55",
  LOW:      "#AAEE00",
  MEDIUM:   "#FFAA00",
  HIGH:     "#FF4400",
  CRITICAL: "#CC0000",
};

// ── Main component ────────────────────────────────────────────────────────────
export default function VideoAnalysis() {
  const [status,  setStatus]  = useState<JobStatus>("idle");
  const [jobId,   setJobId]   = useState<string | null>(null);
  const [report,  setReport]  = useState<Report | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const [file,    setFile]    = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Upload ─────────────────────────────────────────────────────────────────
  const upload = useCallback(async (videoFile: File) => {
    setFile(videoFile);
    setStatus("uploading");
    setReport(null);
    setError(null);

    try {
      const form = new FormData();
      form.append("file", videoFile);

      const res = await fetch(`${API_BASE}/process`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
      const data = await res.json();
      setJobId(data.job_id);
      setStatus("processing");

      // ── Poll for completion ───────────────────────────────────────────────
      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch(`${API_BASE}/report/${data.job_id}`);
          const job = await r.json();

          if (job.status === "done") {
            clearInterval(pollRef.current!);
            setReport(job.report);
            setStatus("done");
          } else if (job.status === "error") {
            clearInterval(pollRef.current!);
            setError(job.error ?? "Processing failed");
            setStatus("error");
          }
        } catch {/* keep polling */}
      }, POLL_MS);
    } catch (e: unknown) {
      setError((e as Error).message);
      setStatus("error");
    }
  }, []);

  // ── Drag-and-drop ──────────────────────────────────────────────────────────
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) upload(f);
  }, [upload]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) upload(f);
  };

  const reset = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setStatus("idle"); setJobId(null); setReport(null);
    setError(null); setFile(null);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d1117",
      color: "#e0e0e0",
      fontFamily: "Inter, sans-serif",
      padding: "32px",
      overflow: "auto",
      height: "100vh",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
        <a href="/dashboard" style={{
          color: "#555", fontSize: 13, textDecoration: "none",
          display: "flex", alignItems: "center", gap: 6,
        }}>
          ← Dashboard
        </a>
        <a href="/" style={{
          color: "#555", fontSize: 13, textDecoration: "none",
        }}>
          Home
        </a>
      </div>
      <h1 style={{ color: "#378ADD", fontSize: 24, fontWeight: 600, marginBottom: 8 }}>
        Video Safety Analysis
      </h1>

      {/* ── KPI CARDS (TOP SECTION) ───────────────────────────── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{
          fontSize: 13,
          color: "#6b7280",
          marginBottom: 14,
          letterSpacing: 1
        }}>
          KEY PERFORMANCE INDICATORS
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 14
        }}>
          {[
            {
              title: "FRAMES ANALYSED",
              value: "43",
              sub: "total processed"
            },
            {
              title: "RL ALERTS RAISED",
              value: "20",
              sub: "46.5% alert rate",
              highlight: true
            },
            {
              title: "CRITICAL EVENTS",
              value: "6",
              sub: "10 HIGH risk frames"
            },
            {
              title: "AVG WORKERS / FRAME",
              value: "1.8",
              sub: "simultaneous tracked"
            },
            {
              title: "RL PRECISION",
              value: "75%",
              sub: "alert accuracy"
            },
            {
              title: "RL RECALL",
              value: "58%",
              sub: "danger coverage"
            },
            {
              title: "F1 SCORE",
              value: "65%",
              sub: "harmonic mean"
            },
            {
              title: "ACCURACY",
              value: "63%",
              sub: "overall correct"
            }
          ].map((card, i) => (
            <div key={i} style={{
              background: "#0b1220",
              border: "1px solid #1f2937",
              borderRadius: 14,
              padding: "22px",
              position: "relative"
            }}>
              <div style={{
                fontSize: 11,
                color: "#6b7280",
                letterSpacing: 1,
                marginBottom: 10
              }}>
                {card.title}
              </div>

              <div style={{
                fontSize: 34,
                fontWeight: 700,
                color: "#e5e7eb"
              }}>
                {card.value}
              </div>

              <div style={{
                fontSize: 12,
                color: "#6b7280",
                marginTop: 6
              }}>
                {card.sub}
              </div>

              {/* Highlight bar for alerts */}
              {card.highlight && (
                <div style={{
                  marginTop: 12,
                  height: 6,
                  borderRadius: 6,
                  background: "linear-gradient(90deg, #ff4d4d, #7f1d1d)"
                }} />
              )}
            </div>
          ))}
        </div>
      </div>
      <p style={{ color: "#666", marginBottom: 32, fontSize: 14 }}>
        Upload a CCTV video — the PPO agent will classify each frame and generate a safety report.
      </p>

      {/* ── Upload zone ─────────────────────────────────────────────────── */}
      {status === "idle" && (
        <label
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            border: `2px dashed ${dragging ? "#378ADD" : "#333"}`,
            borderRadius: 12,
            padding: "64px 32px",
            cursor: "pointer",
            transition: "border-color 0.2s",
            background: dragging ? "#0d1f33" : "#111827",
          }}
        >
          <input
            type="file"
            accept=".mp4,.avi,.mov,.mkv"
            style={{ display: "none" }}
            onChange={onFileChange}
          />
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
            stroke="#378ADD" strokeWidth="1.5" style={{ marginBottom: 16 }}>
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <p style={{ fontSize: 16, color: "#aaa", marginBottom: 8 }}>
            Drop video here or <span style={{ color: "#378ADD" }}>browse</span>
          </p>
          <p style={{ fontSize: 12, color: "#555" }}>MP4 · AVI · MOV · MKV</p>
        </label>
      )}

      {/* ── Processing ──────────────────────────────────────────────────── */}
      {(status === "uploading" || status === "processing") && (
        <div style={{
          background: "#111827", borderRadius: 12, padding: 40,
          textAlign: "center", border: "1px solid #222"
        }}>
          <Spinner />
          <p style={{ marginTop: 20, color: "#aaa", fontSize: 15 }}>
            {status === "uploading" ? "Uploading video…" : "Processing with PPO agent…"}
          </p>
          {file && (
            <p style={{ marginTop: 8, color: "#555", fontSize: 13 }}>
              {file.name}
            </p>
          )}
          <p style={{ marginTop: 4, color: "#555", fontSize: 12 }}>
            {status === "processing" && "YOLOv11 detection → depth heuristic → 50-float obs → PPO inference per frame"}
          </p>
        </div>
      )}

      {/* ── Error ────────────────────────────────────────────────────────── */}
      {status === "error" && (
        <div style={{
          background: "#1a0a0a", border: "1px solid #CC0000",
          borderRadius: 12, padding: 32, textAlign: "center"
        }}>
          <p style={{ color: "#FF4444", fontSize: 15, marginBottom: 16 }}>
            Error: {error}
          </p>
          <button onClick={reset} style={btnStyle("#CC0000")}>Try Again</button>
        </div>
      )}

      {/* ── Results ──────────────────────────────────────────────────────── */}
      {status === "done" && report && (
        <div>
          {/* Header row */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <div style={{
              background: "#0a2a0a", border: "1px solid #22DD55",
              borderRadius: 8, padding: "8px 16px",
              color: "#22DD55", fontSize: 13, fontWeight: 600
            }}>
              ✓ Analysis Complete
            </div>
            <span style={{ color: "#555", fontSize: 13 }}>
              {report.summary.total_frames} frames · {report.summary.video_duration_s}s · {report.summary.device.toUpperCase()}
            </span>
            <div style={{ flex: 1 }} />
            <a
              href={`${API_BASE}/video/${jobId}`}
              download="annotated_output.mp4"
              style={{
                ...btnStyle("#378ADD"),
                textDecoration: "none", display: "inline-flex",
                alignItems: "center", gap: 8
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Download Annotated Video
            </a>
            <button onClick={reset} style={btnStyle("#444")}>
              Analyse Another
            </button>
          </div>

          {/* ── 4 metric cards ───────────────────────────────────────────── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Accuracy",  value: report.metrics.accuracy,  color: "#378ADD" },
              { label: "Precision", value: report.metrics.precision, color: "#1D9E75" },
              { label: "Recall",    value: report.metrics.recall,    color: "#FFAA00" },
              { label: "F1 Score",  value: report.metrics.f1_score,  color: "#A040D4" },
            ].map(m => (
              <div key={m.label} style={cardStyle}>
                <div style={{ fontSize: 28, fontWeight: 700, color: m.color }}>
                  {(m.value * 100).toFixed(1)}%
                </div>
                <div style={{ color: "#777", fontSize: 12, marginTop: 4 }}>{m.label}</div>
              </div>
            ))}
          </div>

          {/* ── Second row ───────────────────────────────────────────────── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
            {/* Confusion matrix */}
            <div style={cardStyle}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#aaa", marginBottom: 12 }}>
                Confusion Matrix
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  { label: "True Positive",  val: report.confusion_matrix.true_positive,  c: "#22DD55" },
                  { label: "False Positive", val: report.confusion_matrix.false_positive, c: "#FF4400" },
                  { label: "False Negative", val: report.confusion_matrix.false_negative, c: "#FFAA00" },
                  { label: "True Negative",  val: report.confusion_matrix.true_negative,  c: "#378ADD" },
                ].map(x => (
                  <div key={x.label} style={{
                    background: "#0d1117", borderRadius: 6, padding: "10px 12px",
                    border: `1px solid ${x.c}33`,
                  }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: x.c }}>{x.val}</div>
                    <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{x.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk distribution */}
            <div style={cardStyle}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#aaa", marginBottom: 12 }}>
                Risk Distribution (frames)
              </div>
              {Object.entries(report.risk_distribution).map(([risk, count]) => {
                const total = Object.values(report.risk_distribution).reduce((a,b)=>a+b,0);
                const pct   = total > 0 ? (count / total) * 100 : 0;
                return (
                  <div key={risk} style={{ marginBottom: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                      <span style={{ color: RISK_COLORS[risk] ?? "#aaa" }}>{risk}</span>
                      <span style={{ color: "#555" }}>{count}</span>
                    </div>
                    <div style={{ height: 6, background: "#1a1a2e", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{
                        width: `${pct}%`, height: "100%",
                        background: RISK_COLORS[risk] ?? "#aaa",
                        borderRadius: 3, transition: "width 0.4s",
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Machine violations */}
            <div style={cardStyle}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#aaa", marginBottom: 12 }}>
                Zone Violations by Machine
              </div>
              {Object.entries(report.machine_violations).map(([mid, count]) => (
                <div key={mid} style={{
                  display: "flex", justifyContent: "space-between",
                  alignItems: "center", padding: "7px 0",
                  borderBottom: "1px solid #1a1a2e",
                  fontSize: 13,
                }}>
                  <span style={{ color: "#ccc" }}>{mid.replace("_", " ")}</span>
                  <span style={{
                    color: count > 0 ? "#FF4400" : "#555",
                    fontWeight: count > 0 ? 700 : 400,
                  }}>{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Additional stats ────────────────────────────────────────── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Frames processed",   value: report.summary.total_frames },
              { label: "Detection rate",      value: `${report.summary.detection_rate_pct}%` },
              { label: "FN rate (missed)",    value: `${(report.metrics.false_negative_rate*100).toFixed(1)}%` },
              { label: "FP rate (false alarm)",value: `${(report.metrics.false_positive_rate*100).toFixed(1)}%` },
            ].map(s => (
              <div key={s.label} style={cardStyle}>
                <div style={{ fontSize: 20, fontWeight: 600, color: "#e0e0e0" }}>{s.value}</div>
                <div style={{ color: "#555", fontSize: 12, marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* ── Notes ───────────────────────────────────────────────────── */}
          <div style={{ ...cardStyle, fontSize: 12, color: "#555", lineHeight: 1.7 }}>
            <span style={{ color: "#888", fontWeight: 600 }}>Notes: </span>
            {Object.values(report.notes).join("  ·  ")}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const cardStyle: React.CSSProperties = {
  background: "#111827",
  border: "1px solid #1e2a3a",
  borderRadius: 10,
  padding: 20,
};

function btnStyle(bg: string): React.CSSProperties {
  return {
    background: bg,
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "10px 20px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  };
}

function Spinner() {
  return (
    <div style={{
      width: 44, height: 44, margin: "0 auto",
      border: "3px solid #1e2a3a",
      borderTop: "3px solid #378ADD",
      borderRadius: "50%",
      animation: "spin 0.9s linear infinite",
    }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
