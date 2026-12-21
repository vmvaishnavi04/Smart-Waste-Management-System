"""
YOLOv8 Multi-Object Waste Prediction & OpenCV Bounding-Box Module.
Loads verified trained weights from weights/best.pt, enforces confidence thresholds
and Non-Maximum Suppression (NMS), and maps uncertain detections to 'Other / Unknown waste'.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional
import cv2
import numpy as np

from config import (
    CONFIDENCE_THRESHOLD,
    MODEL_WEIGHTS_PATH,
    NMS_IOU_THRESHOLD,
    UNCERTAIN_THRESHOLD,
    WASTE_CLASSES,
)

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None  # type: ignore


class WasteYOLODetector:
    def __init__(self, weights_path: Path = MODEL_WEIGHTS_PATH):
        self.weights_path = weights_path
        self.model: Optional[Any] = None
        if YOLO is not None and self.weights_path.exists():
            self.model = YOLO(str(self.weights_path))

    @property
    def is_ready(self) -> bool:
        return self.model is not None

    def predict_image_bytes(
        self,
        image_bytes: bytes,
        conf_threshold: float = CONFIDENCE_THRESHOLD,
        iou_threshold: float = NMS_IOU_THRESHOLD,
    ) -> Dict[str, Any]:
        if not self.is_ready:
            raise FileNotFoundError(
                f"Trained YOLOv8 model weights not found at {self.weights_path}. "
                "Please train the model using backend/ml_model/train.py first."
            )

        np_arr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("Unable to decode image bytes via OpenCV.")

        img_h, img_w = frame.shape[:2]
        results = self.model.predict(
            source=frame,
            conf=conf_threshold,
            iou=iou_threshold,
            verbose=False,
        )

        objects: List[Dict[str, Any]] = []
        if results and len(results) > 0 and results[0].boxes is not None:
            boxes = results[0].boxes
            names = results[0].names

            for box in boxes:
                cls_id = int(box.cls[0].item())
                conf = float(box.conf[0].item())
                x1, y1, x2, y2 = box.xyxy[0].tolist()

                raw_label = str(names.get(cls_id, "Other / Unknown waste"))
                category = raw_label if raw_label in WASTE_CLASSES else "Other / Unknown waste"
                if conf < UNCERTAIN_THRESHOLD:
                    category = "Other / Unknown waste"

                ymin = max(0, min(1000, int((y1 / img_h) * 1000)))
                xmin = max(0, min(1000, int((x1 / img_w) * 1000)))
                ymax = max(0, min(1000, int((y2 / img_h) * 1000)))
                xmax = max(0, min(1000, int((x2 / img_w) * 1000)))

                objects.append(
                    {
                        "object_name": raw_label,
                        "category": category,
                        "confidence": round(conf, 4),
                        "box_2d": [ymin, xmin, ymax, xmax],
                    }
                )

        summary = (
            f"Detected {len(objects)} individual waste object(s) using trained YOLOv8 weights."
            if objects
            else "No recognizable waste objects were detected above the confidence threshold."
        )
        return {"objects": objects, "summary_note": summary}
