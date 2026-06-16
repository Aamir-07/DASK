"""
Train the NeuroPlan LSTM study planner and save pretrained weights.
Run once: python ai_model/train_lstm.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lstm_model import train_and_save  # noqa: E402

if __name__ == "__main__":
    train_and_save(epochs=30, batch_size=64)
