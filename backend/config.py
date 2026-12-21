"""Configuration module for the Python Flask + YOLOv8 Smart Waste Management backend."""
import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
DATABASE_PATH = PROJECT_ROOT / "database" / "smart_waste.db"
UPLOAD_FOLDER = BASE_DIR / "uploads"
MODEL_WEIGHTS_PATH = BASE_DIR / "ml_model" / "weights" / "best.pt"

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB

JWT_SECRET = os.environ.get("JWT_SECRET") or secrets.token_hex(32)
CONFIDENCE_THRESHOLD = float(os.environ.get("ML_CONFIDENCE_THRESHOLD", "0.35"))
UNCERTAIN_THRESHOLD = float(os.environ.get("ML_UNCERTAIN_THRESHOLD", "0.48"))
NMS_IOU_THRESHOLD = float(os.environ.get("ML_NMS_IOU_THRESHOLD", "0.50"))

WASTE_CLASSES = [
    "Plastic",
    "Paper",
    "Cardboard",
    "Glass",
    "Metal",
    "Organic waste",
    "E-waste",
    "Textile waste",
    "Other / Unknown waste",
]

UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
MODEL_WEIGHTS_PATH.parent.mkdir(parents=True, exist_ok=True)
