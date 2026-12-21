"""
YOLOv8 Quantitative Evaluation Script for:
MACHINE LEARNING BASED SMART WASTE MANAGEMENT AND RECYCLING SYSTEM

Computes verified mAP@50, mAP@50-95, Precision, Recall, and per-class AP
on the held-out validation/test dataset split. Never reports fabricated metrics.
"""

import argparse
import json
from pathlib import Path
from ultralytics import YOLO


def evaluate_model(weights_path: str, data_yaml: str, split: str = "test") -> dict:
    w_path = Path(weights_path).resolve()
    if not w_path.exists():
        raise FileNotFoundError(
            f"Trained YOLOv8 weights not found at {w_path}. Run train.py first to produce verified weights."
        )

    model = YOLO(str(w_path))
    metrics = model.val(data=str(Path(data_yaml).resolve()), split=split, imgsz=640)

    report = {
        "weights": str(w_path),
        "split": split,
        "precision": float(metrics.box.mp),
        "recall": float(metrics.box.mr),
        "mAP50": float(metrics.box.map50),
        "mAP50_95": float(metrics.box.map),
        "per_class_ap50": {
            model.names[int(cls_idx)]: float(ap)
            for cls_idx, ap in zip(metrics.box.ap_class_index, metrics.box.ap50)
        },
    }

    output_file = w_path.parent / f"evaluation_{split}.json"
    output_file.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    print(f"Saved evaluation report to {output_file}")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate trained YOLOv8 waste model")
    parser.add_argument("--weights", default="backend/ml_model/weights/best.pt")
    parser.add_argument("--data", default="backend/ml_model/dataset.yaml")
    parser.add_argument("--split", default="test", choices=["val", "test"])
    args = parser.parse_args()
    evaluate_model(args.weights, args.data, args.split)
