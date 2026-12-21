# MACHINE LEARNING BASED SMART WASTE MANAGEMENT AND RECYCLING SYSTEM

An AI-powered full-stack smart waste management and recycling platform that identifies multiple waste objects in uploaded images and live browser camera captures, separates mixed waste into individual categories with bounding boxes and confidence scores, provides scientifically cited decomposition estimates and recycling/disposal guidance, persists user-scoped detection history in SQLite, and visualizes real-time database analytics with PDF & CSV reporting.

---

## Key Features

1. **Secure Authentication & User Isolation**
   - Registration, login (email or username), Remember Me sessions, forgot/reset password recovery, profile editing, password change, and logout.
   - Passwords hashed with `bcrypt` (`bcryptjs`), parameterized SQLite queries, and strict per-user ownership checks on all history, analytics, and stored image routes.
2. **Multi-Object Waste Detection & Mixed Waste Segregation**
   - Supports **Image Upload** (JPG, JPEG, PNG, WEBP with MIME + magic-byte validation and 10 MB limit) and **Live Browser Camera Capture** (`navigator.mediaDevices.getUserMedia`).
   - Detects multiple distinct waste items independently in a single image with tight 2D bounding boxes, calibrated confidence scores, configurable confidence threshold, IoU Non-Maximum Suppression (NMS), and conservative `Other / Unknown waste` classification for uncertain items.
3. **9 Waste Categories & Cited Decomposition Reference**
   - Plastic, Paper, Cardboard, Glass, Metal, Organic waste, E-waste, Textile waste, and Other / Unknown waste.
   - Displays approximate decomposition ranges (clearly labeled as scientific estimates affected by temperature, moisture, oxygen, material composition, and landfill vs. aerobic conditions), environmental impact, preparation methods, disposal instructions, reuse suggestions, and source citations (US EPA, NOAA Marine Debris Program, UNEP).
4. **Database-Backed Analytics (Recharts)**
   - Pie chart (category distribution %), Bar chart (detected objects per category), Line chart (activity over time), and Doughnut chart (Recyclable vs. Biodegradable vs. Non-recyclable) with `Today`, `Last 7 days`, `Last 30 days`, and `All time` filters.
5. **Persistent Detection History, Comparison & Reports**
   - Search by category/item, filter by date range, inspect full bounding-box details, compare two detections side by side, delete individual records or clear history with confirmation, and export formatted **PDF** and **CSV** reports.

---

## Project Architecture

```text
.
├── server.ts                      # Express full-stack server (port 3000) + Vite SPA
├── server/
│   ├── database.ts                # Automatic SQLite schema & 9-category seeder
│   ├── auth.ts                    # bcrypt password hashing, JWT sessions & CSRF guard
│   ├── mlDetector.ts              # Server-side vision detector + NMS + optional Python YOLOv8 bridge
│   └── wasteData.ts               # Authoritative decomposition & recycling reference data
├── src/
│   ├── components/                # Sidebar, BoundingBoxOverlay, AuthImage
│   ├── pages/                     # Auth, Dashboard, Detection, Live Camera, Categories, Guide, Analytics, History, Profile, Settings
│   ├── services/api.ts            # Typed REST client
│   └── utils/exportReports.ts     # PDF (jsPDF) and CSV report generators
├── backend/                       # Python Flask + OpenCV + Ultralytics YOLOv8 ML pipeline
│   ├── app.py                     # Flask inference REST API (port 5000)
│   ├── config.py                  # Thresholds, paths, and 9 waste class definitions
│   ├── database.py                # SQLite schema definition
│   ├── requirements.txt           # Python dependencies
│   └── ml_model/
│       ├── dataset.yaml           # 9-class YOLO dataset configuration
│       ├── train.py               # YOLOv8 fine-tuning script
│       ├── evaluate.py            # Held-out test evaluation (mAP@50, Precision, Recall)
│       ├── predict.py             # Weight loading, NMS, OpenCV decoding & prediction
│       └── weights/               # Place trained best.pt here after running train.py
└── database/
    └── smart_waste.db             # Auto-created SQLite database
```

---

## Database Schema (SQLite)

Automatically initialized on first server start in `database/smart_waste.db`:
- `Users` (`id`, `full_name`, `email`, `username`, `password_hash`, `theme_preference`, `notifications_enabled`, `created_at`)
- `Detection_History` (`id`, `user_id`, `image_path`, `source_type`, `detection_date`, `total_objects`, `inference_engine`, `summary_note`, `created_at`)
- `Detected_Objects` (`id`, `detection_id`, `object_name`, `category`, `classification_group`, `confidence`, `bbox_x`, `bbox_y`, `bbox_w`, `bbox_h`, `decomposition_estimate`, `recycling_method`)
- `Waste_Categories` (`id`, `category_name`, `classification_group`, `description`, `common_examples`, `decomposition_range`, `decomposition_factors`, `environmental_impact`, `recycling_possibility`, `preparation_method`, `recycling_instructions`, `reuse_suggestions`, `environmental_benefit`, `disposal_method`, `reference_source`, `color_hex`)

---

## Running the Full-Stack Application

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and set:
- `GEMINI_API_KEY`: Enables the built-in server-side multimodal object detector immediately.
- `PYTHON_ML_URL` *(optional)*: Point to `http://127.0.0.1:5000` if running your locally trained Python YOLOv8 Flask service.

### 3. Start Development Server
```bash
npm run dev
```
The full-stack app runs on `http://localhost:3000`.

### 4. Production Build
```bash
npm run build
npm start
```

---

## Training & Connecting a Custom YOLOv8 Model (Optional Academic Pipeline)

> **Transparency Note:** No pre-trained placeholder metrics are fabricated in this repository. To run local YOLOv8 inference, prepare a labeled 9-class dataset and execute the training and evaluation pipeline below.

1. **Install Python dependencies**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r backend/requirements.txt
   ```
2. **Prepare Dataset**:
   - Collect and annotate mixed-waste images (e.g., from **TACO** / **TrashNet** / custom campus waste photos) into the 9 classes listed in `backend/ml_model/dataset.yaml`.
   - Split images & YOLO `.txt` labels into `train` (70%), `val` (20%), and `test` (10%).
3. **Train YOLOv8**:
   ```bash
   python backend/ml_model/train.py --data backend/ml_model/dataset.yaml --model yolov8s.pt --epochs 80
   ```
   This saves verified trained weights to `backend/ml_model/weights/best.pt`.
4. **Evaluate on Test Split**:
   ```bash
   python backend/ml_model/evaluate.py --weights backend/ml_model/weights/best.pt --data backend/ml_model/dataset.yaml --split test
   ```
   Outputs verified `mAP@50`, `mAP@50-95`, precision, recall, and per-class AP to `backend/ml_model/weights/evaluation_test.json`.
5. **Run the Python Flask Inference Service**:
   ```bash
   python backend/app.py
   ```
   Set `PYTHON_ML_URL=http://127.0.0.1:5000` in `.env` so the web platform automatically routes detection requests to your trained YOLOv8 weights.
