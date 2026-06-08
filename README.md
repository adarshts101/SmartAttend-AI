# SmartAttend AI — Face Recognition Attendance System

A full-stack AI attendance system using Flask + React + OpenCV + DeepFace.

---

## Project Structure

```
smartattend/
├── backend/
│   ├── app.py              # Flask backend (all API endpoints)
│   └── requirements.txt    # Python dependencies
└── frontend/
    ├── src/
    │   ├── App.jsx          # Full React dashboard
    │   └── main.jsx         # Entry point
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Setup & Run

### Step 1 — Backend (Flask)

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

# Install dependencies
pip install flask flask-cors opencv-python opencv-contrib-python numpy

# For DeepFace (higher accuracy, optional but recommended):
pip install deepface tensorflow

# Run the server
python app.py
# → Runs on http://localhost:5000
```

> **Note:** `opencv-contrib-python` is required for the LBPH face recognizer.  
> If DeepFace is not installed, the system automatically falls back to OpenCV LBPH.

---

### Step 2 — Frontend (React + Vite)

```bash
cd frontend

npm install
npm run dev
# → Runs on http://localhost:3000
```

Open **http://localhost:3000** in your browser.

---

## How to Use

### 1. Register Students
- Go to **Register → Register Student tab**
- Fill in Student ID, Name, Department, Year
- Click **Register Student**

### 2. Capture Face Images
- Go to **Register → Capture Faces tab**
- Select the student from the dropdown
- Start camera, click **Capture** 15+ times
- Vary angles slightly for best accuracy

### 3. Train the Model
- Go to **Register → Train Model tab**
- Click **Train Model**
- Wait for success message

### 4. Mark Attendance
- Go to **Live Attendance**
- Start camera
- Click **Recognize** or enable **Auto Mode** (scans every 3s)
- Attendance is auto-marked in the database

### 5. View Reports
- **Attendance tab** — Daily records with date picker
- **Reports tab** — Multi-day range reports

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students` | List all students |
| POST | `/api/students` | Register a student |
| DELETE | `/api/students/<id>` | Delete a student |
| POST | `/api/register-face` | Save face image |
| POST | `/api/recognize` | Recognize face + mark attendance |
| POST | `/api/train` | Train LBPH model |
| GET | `/api/attendance` | Get daily attendance |
| POST | `/api/attendance/manual` | Manual attendance mark |
| GET | `/api/analytics` | Dashboard stats |
| GET | `/api/reports` | Date-range reports |
| GET | `/api/health` | System health check |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite |
| Backend | Flask, Flask-CORS |
| Face Detection | OpenCV Haar Cascade |
| Face Recognition | DeepFace (VGG-Face) / OpenCV LBPH |
| Database | SQLite |

---

## Resume Points

- Built a **real-time face recognition attendance system** using DeepFace and OpenCV
- Developed a **RESTful Flask API** with 10+ endpoints for full CRUD operations
- Designed a **React dashboard** with live webcam feed, analytics, and report generation
- Implemented **dual recognition engine** (DeepFace VGG-Face + LBPH fallback)
- Integrated **unknown person detection** with alert logging
- Used **SQLite** with relational schema for students, attendance, logs

---

## Troubleshooting

**Camera not working?**  
Allow camera permissions in browser. Chrome works best.

**"No trained model" error?**  
Make sure you registered students, captured faces, and clicked Train Model.

**Flask CORS error?**  
Ensure `flask-cors` is installed and backend is running on port 5000.

**Low recognition accuracy?**  
Capture 15+ images per student. Use good, consistent lighting. Install DeepFace for better accuracy.
