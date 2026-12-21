"""
Python Flask REST API for:
MACHINE LEARNING BASED SMART WASTE MANAGEMENT AND RECYCLING SYSTEM

Can be run standalone (python backend/app.py on port 5000) or bridged via PYTHON_ML_URL
to serve local trained YOLOv8 predictions alongside the SQLite database.
"""

from flask import Flask, jsonify, request
from flask_cors import CORS

from config import CONFIDENCE_THRESHOLD, MAX_CONTENT_LENGTH, MODEL_WEIGHTS_PATH
from database import init_db
from ml_model.predict import WasteYOLODetector

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_CONTENT_LENGTH
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000"]}})

init_db()
detector = WasteYOLODetector(MODEL_WEIGHTS_PATH)


@app.route("/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "ok",
            "weights_loaded": detector.is_ready,
            "weights_path": str(MODEL_WEIGHTS_PATH),
        }
    )


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided."}), 400

    file = request.files["image"]
    image_bytes = file.read()
    if not image_bytes:
        return jsonify({"error": "Empty image payload."}), 400

    try:
        conf = float(request.form.get("conf", CONFIDENCE_THRESHOLD))
    except ValueError:
        conf = CONFIDENCE_THRESHOLD

    try:
        result = detector.predict_image_bytes(image_bytes, conf_threshold=conf)
        return jsonify(result), 200
    except FileNotFoundError as exc:
        return jsonify({"error": str(exc), "weights_missing": True}), 503
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Inference error: {exc}"}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
