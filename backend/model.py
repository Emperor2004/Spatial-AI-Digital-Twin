"""
PPO model loader.
Architecture confirmed from checkpoint tensor sizes:
  backbone: Linear(50→128) → Tanh → Linear(128→128) → Tanh
  actor:    Linear(128→2)
  critic:   Linear(128→1)
"""

import os
import torch
import torch.nn as nn
import numpy as np

MODEL_PATH = os.getenv("MODEL_PATH", "models/ppo_safety_cleanrl.pt")

# ── Architecture ─────────────────────────────────────────────────────────────

class PPOActorCritic(nn.Module):
    def __init__(self, obs_dim: int = 50, act_dim: int = 2):
        super().__init__()
        self.backbone = nn.Sequential(
            nn.Linear(obs_dim, 128), nn.Tanh(),
            nn.Linear(128, 128),     nn.Tanh(),
        )
        self.actor  = nn.Linear(128, act_dim)
        self.critic = nn.Linear(128, 1)

    def forward(self, x):
        feats  = self.backbone(x)
        logits = self.actor(feats)
        value  = self.critic(feats)
        return logits, value


# ── Singleton loader ──────────────────────────────────────────────────────────

_model  = None
_device = None


def get_model():
    global _model, _device
    if _model is not None:
        return _model, _device

    _device = "cuda" if torch.cuda.is_available() else "cpu"

    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"PPO checkpoint not found at '{MODEL_PATH}'. "
            "Place ppo_safety_cleanrl.pt in the models/ folder."
        )

    ckpt   = torch.load(MODEL_PATH, map_location=_device)
    net    = PPOActorCritic(obs_dim=50, act_dim=2).to(_device)
    net.load_state_dict(ckpt["model"])
    net.eval()
    _model = net

    print(f"[model] PPO loaded on {_device}")
    return _model, _device


# ── Inference ─────────────────────────────────────────────────────────────────

MACHINES = [
    {"id": "M1_Press",    "x": -7.0, "z":  2.5, "zone_r": 2.5},
    {"id": "M2_Lathe",    "x":  7.0, "z":  2.5, "zone_r": 2.5},
    {"id": "M3_Drill",    "x": -7.0, "z": 11.5, "zone_r": 1.5},
    {"id": "M4_Weld",     "x":  7.0, "z": 11.5, "zone_r": 3.0},
    {"id": "CB_Conveyor", "x":  0.0, "z":  7.0, "zone_r": 1.5},
]

FLOOR_DIAG = (20**2 + 14**2) ** 0.5   # ≈ 24.4 m
MAX_WORKERS  = 5
MAX_MACHINES = 5


def build_obs(workers: list) -> np.ndarray:
    """
    Build the 50-float observation vector from a list of worker dicts.
    Each worker dict: {x, z, vx, vz}  (world-space metres / frame)
    Workers beyond MAX_WORKERS are ignored; missing workers are zero-padded.
    """
    obs = []
    for wi in range(MAX_WORKERS):
        if wi < len(workers):
            wx, wz = workers[wi]["x"], workers[wi]["z"]
            dvx, dvz = workers[wi].get("vx", 0.0), workers[wi].get("vz", 0.0)
        else:
            wx, wz, dvx, dvz = 0.0, 7.0, 0.0, 0.0  # neutral position

        # Machine distances (5 values)
        for m in MACHINES:
            d = ((wx - m["x"])**2 + (wz - m["z"])**2) ** 0.5
            obs.append(float(np.clip(d / FLOOR_DIAG, 0, 1)))

        # Zone breach flag
        breach = any(
            ((wx - m["x"])**2 + (wz - m["z"])**2) ** 0.5 < m["zone_r"]
            for m in MACHINES
        )
        obs.append(1.0 if breach else 0.0)

        # Normalised position
        obs.append(float(np.clip((wx + 10) / 20, 0, 1)))
        obs.append(float(np.clip(wz / 14,         0, 1)))

        # Velocity (normalised)
        obs.append(float(np.clip(dvx / 0.35, -1, 1)))
        obs.append(float(np.clip(dvz / 0.35, -1, 1)))

    return np.array(obs, dtype=np.float32)   # shape (50,)


def predict(workers: list) -> int:
    """
    Run one PPO inference step.
    Returns: 0 = SAFE, 1 = UNSAFE
    """
    model, device = get_model()
    obs = build_obs(workers)
    obs_t = torch.tensor(obs, dtype=torch.float32).unsqueeze(0).to(device)
    with torch.no_grad():
        logits, _ = model(obs_t)
        action = logits.argmax(dim=-1).item()
    return int(action)


def assess_risk(wx: float, wz: float) -> dict:
    """Rule-based ground-truth risk for metrics computation."""
    RISK_ORDER = ["SAFE", "LOW", "MEDIUM", "HIGH", "CRITICAL"]
    ZONE_RISK  = {
        "M1_Press": "HIGH", "M2_Lathe": "HIGH",
        "M3_Drill": "LOW",  "M4_Weld":  "CRITICAL",
        "CB_Conveyor": "MEDIUM",
    }
    worst   = "SAFE"
    nearest = None
    min_d   = float("inf")
    for m in MACHINES:
        d = ((wx - m["x"])**2 + (wz - m["z"])**2) ** 0.5
        if d < min_d:
            min_d, nearest = d, m["id"]
        if d < m["zone_r"]:
            lvl = ZONE_RISK[m["id"]]
            if RISK_ORDER.index(lvl) > RISK_ORDER.index(worst):
                worst = lvl
    return {"level": worst, "nearest": nearest, "dist_m": round(min_d, 2)}
