"""
LSTM study-planning model for NeuroPlan AI Suggestions.
Trained on synthetic study-behaviour sequences; loads pretrained weights from models/.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import numpy as np

try:
    import tensorflow as tf
    from tensorflow import keras
    from tensorflow.keras import layers
except ImportError as exc:
    raise ImportError(
        "TensorFlow is required. Install with: pip install -r ai_model/requirements.txt"
    ) from exc

MAX_SUBJECTS = 10
SEQ_LEN = 30
N_HOURS = 12
SUBJECT_FEATS = 4

MODEL_DIR = Path(__file__).parent / "models"
MODEL_PATH = MODEL_DIR / "study_lstm.keras"
META_PATH = MODEL_DIR / "model_meta.json"

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
TIME_SLOTS = ["08:00", "11:00", "16:00"]


def build_lstm_model() -> keras.Model:
    """Dual-input LSTM: daily hour sequence + per-subject feature matrix."""
    seq_input = keras.Input(shape=(SEQ_LEN, 1), name="daily_hours")
    x = layers.LSTM(64, return_sequences=True)(seq_input)
    x = layers.LSTM(32)(x)
    x = layers.Dense(32, activation="relu")(x)

    subj_input = keras.Input(shape=(MAX_SUBJECTS, SUBJECT_FEATS), name="subject_features")
    y = layers.Flatten()(subj_input)
    y = layers.Dense(32, activation="relu")(y)

    combined = layers.Concatenate()([x, y])
    z = layers.Dense(64, activation="relu")(combined)
    z = layers.Dropout(0.15)(z)

    subject_scores = layers.Dense(MAX_SUBJECTS, activation="sigmoid", name="subject_scores")(z)
    hour_focus = layers.Dense(N_HOURS, activation="sigmoid", name="hour_focus")(z)

    model = keras.Model(inputs=[seq_input, subj_input], outputs=[subject_scores, hour_focus])
    model.compile(optimizer=keras.optimizers.Adam(learning_rate=0.001), loss="mse")
    return model


def _heuristic_subject_scores(subject_feats: np.ndarray) -> np.ndarray:
    """Target labels for training — higher = needs more attention."""
    scores = np.zeros(MAX_SUBJECTS, dtype=np.float32)
    for i in range(MAX_SUBJECTS):
        progress_gap, radar_gap, this_week, last_week = subject_feats[i]
        if progress_gap == 0 and radar_gap == 0 and this_week == 0 and last_week == 0:
            continue
        hours_gap = max(0.0, (last_week - this_week) / max(last_week, 0.1)) if last_week > 0 else max(
            0.0, 0.3 - this_week
        )
        raw = progress_gap * 0.4 + radar_gap * 0.35 + hours_gap * 0.25
        scores[i] = np.clip(raw, 0.05, 1.0)
    return scores


def _heuristic_hour_focus(daily_seq: np.ndarray) -> np.ndarray:
    """Peak focus around morning when recent study is consistent."""
    avg = float(np.mean(daily_seq))
    base = 0.35 + avg * 0.4
    hours = np.array(
        [base + 0.25 * np.sin((h - 9) / 3.0) + np.random.uniform(-0.05, 0.05) for h in range(7, 19)],
        dtype=np.float32,
    )
    return np.clip(hours, 0.1, 1.0)


def generate_training_batch(batch_size: int = 64):
    seq_batch = np.zeros((batch_size, SEQ_LEN, 1), dtype=np.float32)
    subj_batch = np.zeros((batch_size, MAX_SUBJECTS, SUBJECT_FEATS), dtype=np.float32)
    score_batch = np.zeros((batch_size, MAX_SUBJECTS), dtype=np.float32)
    hour_batch = np.zeros((batch_size, N_HOURS), dtype=np.float32)

    for b in range(batch_size):
        n_active = np.random.randint(2, MAX_SUBJECTS + 1)
        daily = np.clip(np.random.normal(0.35, 0.2, SEQ_LEN), 0, 1).astype(np.float32)
        seq_batch[b, :, 0] = daily

        for s in range(n_active):
            progress_gap = np.random.uniform(0.1, 1.0)
            radar_gap = np.random.uniform(0.1, 1.0)
            this_week = np.random.uniform(0, 1)
            last_week = np.random.uniform(0, 1)
            subj_batch[b, s] = [progress_gap, radar_gap, this_week, last_week]

        score_batch[b] = _heuristic_subject_scores(subj_batch[b])
        hour_batch[b] = _heuristic_hour_focus(daily)

    return seq_batch, subj_batch, [score_batch, hour_batch]


def train_and_save(epochs: int = 25, batch_size: int = 64) -> keras.Model:
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    model = build_lstm_model()

    for epoch in range(epochs):
        x_seq, x_subj, y = generate_training_batch(batch_size)
        loss = model.train_on_batch(x_seq, x_subj, y)
        if (epoch + 1) % 5 == 0:
            print(f"Epoch {epoch + 1}/{epochs} — loss: {float(loss):.4f}")

    model.save(MODEL_PATH)
    meta = {"max_subjects": MAX_SUBJECTS, "seq_len": SEQ_LEN, "n_hours": N_HOURS, "epochs": epochs}
    META_PATH.write_text(json.dumps(meta, indent=2))
    print(f"Saved pretrained LSTM to {MODEL_PATH}")
    return model


def load_model() -> keras.Model:
    if not MODEL_PATH.exists():
        print("Pretrained model not found — training LSTM (first run, ~30s)...")
        return train_and_save()
    return keras.models.load_model(MODEL_PATH)


_model: keras.Model | None = None


def get_model() -> keras.Model:
    global _model
    if _model is None:
        _model = load_model()
    return _model


def short_name(name: str) -> str:
    return name.split(" ")[0]


def urgency_from_score(score: float) -> str:
    if score >= 0.55:
        return "high"
    if score >= 0.35:
        return "medium"
    return "low"


def encode_payload(payload: dict) -> tuple[np.ndarray, np.ndarray, list[dict]]:
    subjects = payload.get("subjects") or []
    progress_list = payload.get("subjectProgress") or []
    radar_list = payload.get("radarProficiency") or []
    hours_list = payload.get("subjectHoursWeek") or []
    daily_hours = payload.get("dailyHours") or []

    daily_seq = np.zeros((1, SEQ_LEN, 1), dtype=np.float32)
    if daily_hours:
        tail = daily_hours[-SEQ_LEN:]
        vals = [min(1.0, float(d.get("hours", 0)) / 6.0) for d in tail]
        while len(vals) < SEQ_LEN:
            vals.insert(0, 0.0)
        daily_seq[0, :, 0] = vals[-SEQ_LEN:]

    subj_feats = np.zeros((1, MAX_SUBJECTS, SUBJECT_FEATS), dtype=np.float32)
    active_subjects = subjects[:MAX_SUBJECTS]

    for i, sub in enumerate(active_subjects):
        prog = next((p for p in progress_list if p.get("id") == sub.get("id")), None)
        radar = next(
            (r for r in radar_list if r.get("subject") == short_name(sub.get("name", ""))),
            None,
        )
        hours = next(
            (h for h in hours_list if h.get("subject") == short_name(sub.get("name", ""))),
            None,
        )
        progress_gap = (100 - prog["pct"]) / 100.0 if prog else 0.5
        radar_gap = (100 - radar["score"]) / 100.0 if radar else 0.5
        this_week = min(1.0, (hours["thisWeek"] / 10.0) if hours else 0.0)
        last_week = min(1.0, (hours["lastWeek"] / 10.0) if hours else 0.0)
        subj_feats[0, i] = [progress_gap, radar_gap, this_week, last_week]

    return daily_seq, subj_feats, active_subjects


def predict_study_plan(payload: dict) -> dict:
    model = get_model()
    daily_seq, subj_feats, active_subjects = encode_payload(payload)

    subject_scores_raw, hour_focus_raw = model.predict([daily_seq, subj_feats], verbose=0)
    subject_scores = subject_scores_raw[0][: len(active_subjects)]
    hour_focus = hour_focus_raw[0]

    preferences = payload.get("preferences") or {}
    duration_base = int(preferences.get("duration", 25))

    ranked = sorted(
        zip(active_subjects, subject_scores),
        key=lambda x: float(x[1]),
        reverse=True,
    )

    weak_spots = [
        {
            "subjectId": sub["id"],
            "name": sub["name"],
            "urgency": urgency_from_score(float(score)),
            "score": round(float(score) * 100, 1),
        }
        for sub, score in ranked[: min(5, len(ranked))]
    ]

    optimal_hours = [
        {"hour": f"{h}h", "focus": int(np.clip(float(hour_focus[i]) * 100, 15, 100))}
        for i, h in enumerate(range(7, 19))
    ]

    weekly_plan = []
    for day_idx, day in enumerate(DAYS):
        is_weekend = day_idx >= 5
        block_count = 2 if is_weekend else 3
        blocks = []
        for slot_idx in range(block_count):
            if not ranked:
                break
            sub, score = ranked[(day_idx + slot_idx) % len(ranked)]
            sub_id = sub["id"]
            prog = next((p for p in (payload.get("subjectProgress") or []) if p.get("id") == sub_id), None)
            needs_more = prog["pct"] < 60 if prog else float(score) >= 0.4
            duration = min(120, max(30, round(duration_base * (1.25 if needs_more else 1.0))))
            blocks.append(
                {"time": TIME_SLOTS[slot_idx], "subjectId": sub_id, "duration": duration}
            )
        weekly_plan.append({"day": day, "blocks": blocks})

    peak_idx = int(np.argmax(hour_focus))
    peak_hour = 7 + peak_idx

    recommendations = []
    for i, (sub, score) in enumerate(ranked[:5]):
        urgency = urgency_from_score(float(score))
        prog = next((p for p in (payload.get("subjectProgress") or []) if p.get("id") == sub["id"]), None)
        hours = next(
            (h for h in (payload.get("subjectHoursWeek") or []) if h.get("subject") == short_name(sub["name"])),
            None,
        )
        if urgency == "high":
            text = (
                f"Add {duration_base} mins around {peak_hour}:00 for {sub['name']} — "
                f"only {prog['pct']}% of weekly target completed."
                if prog and prog["pct"] < 50
                else f"{sub['name']} needs urgent attention (LSTM priority {int(float(score)*100)}%). "
                f"Schedule 2 focused review blocks."
            )
        elif urgency == "medium":
            text = (
                f"{sub['name']} study time dropped vs last week. Add a review session."
                if hours and hours.get("thisWeek", 0) < hours.get("lastWeek", 0)
                else f"Maintain momentum in {sub['name']} with one extra {duration_base}-min session."
            )
        else:
            text = f"Strong progress in {sub['name']}. Keep current pace and reinforce with light revision."

        recommendations.append(
            {
                "id": f"lstm_{sub['id']}_{i}",
                "subjectId": sub["id"],
                "text": text,
                "urgency": urgency,
            }
        )

    daily = payload.get("dailyHours") or []
    active_days = sum(1 for d in daily if float(d.get("hours", 0)) > 0)
    avg_progress = (
        sum(p.get("pct", 0) for p in (payload.get("subjectProgress") or [])) / max(len(payload.get("subjectProgress") or []), 1)
    )
    data_coverage = min(100, (active_days / 30) * 100)
    confidence = int(data_coverage * 0.4 + avg_progress * 0.35 + float(np.mean(subject_scores)) * 25)

    sorted_hours = sorted(optimal_hours, key=lambda x: x["focus"], reverse=True)
    best = sorted_hours[0]
    best_h = int(best["hour"].replace("h", ""))
    next_h = sorted_hours[1]["focus"] if len(sorted_hours) > 1 else best["focus"]
    avg_focus = int((best["focus"] + next_h) / 2)

    def fmt(h: int) -> str:
        if h < 12:
            return f"{h} AM"
        if h == 12:
            return "12 PM"
        return f"{h - 12} PM"

    return {
        "aiWeeklyPlan": weekly_plan,
        "aiRecommendations": recommendations,
        "optimalHours": optimal_hours,
        "weakSpots": weak_spots,
        "confidence": confidence,
        "bestFocusWindow": {"label": f"{fmt(best_h)}–{fmt(best_h + 2)}", "avgFocus": avg_focus},
        "model": "LSTM",
    }
