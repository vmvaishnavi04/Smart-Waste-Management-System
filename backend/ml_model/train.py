"""
YOLOv8 Training Pipeline for:
MACHINE LEARNING BASED SMART WASTE MANAGEMENT AND RECYCLING SYSTEM

Prerequisites:
1. Prepare labeled bounding-box dataset in YOLO format (class_id cx cy w h normalized 0..1)
   using datasets such as TACO (Trash Annotations in Context) mapped to the 9 waste classes.
2. Verify dataset splits (recommended: 70% train, 20% validation, 10% test) in dataset.yaml.
3. Run: python backend/ml_model/train.py --data backend/ml_model/dataset.yaml --epochs 80
"""

import argparse
import shutil
from pathlib import Path
from ultralytics import YOLO


def train_model(
    data_yaml: str,
    base_weights: str = "yolov8s.pt",
    epochs: int = 80,
    imgsz: int = 640,
    batch: int = 16,
    device: str = "auto",
) -> Path:
    data_path = Path(data_yaml).resolve()
    if not data_path.exists():
        raise FileNotFoundError(
            f"Dataset YAML not found at {data_path}. Prepare your dataset before training."
        )

    model = YOLO(base_weights)
    results = model.train(
        data=str(data_path),
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        device=None if device == "auto" else device,
        patience=20,
        optimizer="AdamW",
        lr0=0.001,
        cos_lr=True,
        mosaic=1.0,
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        project=str(Path(__file__).resolve().parent / "runs"),
        name="smart_waste_yolov8",
        exist_ok=True,
    )

    best_trained = Path(results.save_dir) / "weights" / "best.pt"
    target_weights = Path(__file__).resolve().parent / "weights" / "best.pt"
    target_weights.parent.mkdir(parents=True, exist_ok=True)

    if best_trained.exists():
        shutil.copy2(best_trained, target_weights)
        print(f"Training completed. Verified best weights copied to: {target_weights}")
    else:
        raise RuntimeError("Training finished but weights/best.pt was not generated.")

    return target_weights


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train YOLOv8 Smart Waste Detector")
    parser.add_argument("--data", default="backend/ml_model/dataset.yaml", help="Path to dataset.yaml")
    parser.add_argument("--model", default="yolov8s.pt", help="Pretrained base YOLOv8 checkpoint")
    parser.add_argument("--epochs", type=int, default=80, help="Number of training epochs")
    parser.add_argument("--imgsz", type=int, default=640, help="Input image resolution")
    parser.add_argument("--batch", type=int, default=16, help="Mini-batch size")
    parser.add_argument("--device", default="auto", help="CUDA device ID, 'cpu', or 'auto'")
    args = parser.parse_args()

    train_model(
        data_yaml=args.data,
        base_weights=args.model,
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
    )
