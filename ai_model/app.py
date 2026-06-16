"""
Flask API for NeuroPlan LSTM AI Suggestions.
POST /predict — generate weekly plan, recommendations, weak spots.
"""

import os
import sys

from flask import Flask, jsonify, request
from flask_cors import CORS

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lstm_model import predict_study_plan  # noqa: E402

app = Flask(__name__)
CORS(app)


@app.get("/health")
def health():
    return jsonify({"ok": True, "model": "LSTM", "service": "neuroplan-ai"})


@app.post("/predict")
def predict():
    try:
        payload = request.get_json(force=True)
        if not payload:
            return jsonify({"error": "Request body required."}), 400
        result = predict_study_plan(payload)
        return jsonify(result)
    except Exception as exc:
        print(f"Prediction error: {exc}")
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("AI_SERVER_PORT", 5000))
    print(f"NeuroPlan LSTM AI service on http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
