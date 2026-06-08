from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
import base64
import sqlite3
import os
import json
from datetime import datetime, date
import logging

# Try to import DeepFace; if not available, use a fallback
try:
    from deepface import DeepFace
    DEEPFACE_AVAILABLE = True
except ImportError:
    DEEPFACE_AVAILABLE = False
    print("[WARN] DeepFace not available. Using OpenCV Haar fallback for demo.")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

DB_PATH = "smartattend.db"
DATASET_DIR = "dataset"
os.makedirs(DATASET_DIR, exist_ok=True)

# ─── Database Setup ───────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()
    c.executescript("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT,
            department TEXT,
            year INTEGER,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS face_encodings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            image_path TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (student_id) REFERENCES students(student_id)
        );

        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            name TEXT NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            status TEXT DEFAULT 'present',
            confidence REAL,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (student_id) REFERENCES students(student_id)
        );

        CREATE TABLE IF NOT EXISTS unknown_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            image_data TEXT,
            timestamp TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action TEXT,
            details TEXT,
            timestamp TEXT DEFAULT (datetime('now'))
        );
    """)
    conn.commit()
    conn.close()
    logger.info("Database initialized.")

# ─── Helpers ──────────────────────────────────────────────────────────────────

def decode_image(b64_string):
    """Decode base64 image to numpy array."""
    if ',' in b64_string:
        b64_string = b64_string.split(',')[1]
    img_bytes = base64.b64decode(b64_string)
    np_arr = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    return img

def encode_image_to_b64(img):
    """Encode numpy image to base64."""
    _, buffer = cv2.imencode('.jpg', img)
    return base64.b64encode(buffer).decode('utf-8')

def log_action(action, details=""):
    conn = get_db()
    conn.execute("INSERT INTO logs (action, details) VALUES (?,?)", (action, details))
    conn.commit()
    conn.close()

def already_marked_today(student_id):
    today = date.today().isoformat()
    conn = get_db()
    row = conn.execute(
        "SELECT id FROM attendance WHERE student_id=? AND date=?",
        (student_id, today)
    ).fetchone()
    conn.close()
    return row is not None

# ─── Routes: Students ─────────────────────────────────────────────────────────

@app.route('/api/students', methods=['GET'])
def get_students():
    conn = get_db()
    students = conn.execute("""
        SELECT s.*, 
               COUNT(a.id) as total_attendance,
               (SELECT COUNT(*) FROM face_encodings fe WHERE fe.student_id = s.student_id) as image_count
        FROM students s
        LEFT JOIN attendance a ON s.student_id = a.student_id
        GROUP BY s.student_id
        ORDER BY s.created_at DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(s) for s in students])

@app.route('/api/students', methods=['POST'])
def add_student():
    data = request.json
    required = ['student_id', 'name']
    if not all(k in data for k in required):
        return jsonify({'error': 'student_id and name are required'}), 400

    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO students (student_id, name, email, department, year) VALUES (?,?,?,?,?)",
            (data['student_id'], data['name'], data.get('email',''),
             data.get('department',''), data.get('year', 1))
        )
        conn.commit()
        log_action("REGISTER", f"Student {data['name']} ({data['student_id']}) registered")
        return jsonify({'success': True, 'message': f"Student {data['name']} registered successfully"})
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Student ID already exists'}), 409
    finally:
        conn.close()

@app.route('/api/students/<student_id>', methods=['DELETE'])
def delete_student(student_id):
    conn = get_db()
    conn.execute("DELETE FROM students WHERE student_id=?", (student_id,))
    conn.execute("DELETE FROM face_encodings WHERE student_id=?", (student_id,))
    conn.execute("DELETE FROM attendance WHERE student_id=?", (student_id,))
    conn.commit()
    conn.close()
    # Remove images
    import shutil
    student_dir = os.path.join(DATASET_DIR, student_id)
    if os.path.exists(student_dir):
        shutil.rmtree(student_dir)
    log_action("DELETE", f"Student {student_id} removed")
    return jsonify({'success': True})

# ─── Routes: Face Dataset Collection ──────────────────────────────────────────

@app.route('/api/register-face', methods=['POST'])
def register_face():
    data = request.json
    student_id = data.get('student_id')
    image_b64 = data.get('image')

    if not student_id or not image_b64:
        return jsonify({'error': 'student_id and image required'}), 400

    # Check student exists
    conn = get_db()
    student = conn.execute("SELECT * FROM students WHERE student_id=?", (student_id,)).fetchone()
    if not student:
        conn.close()
        return jsonify({'error': 'Student not found. Register student first.'}), 404

    img = decode_image(image_b64)
    if img is None:
        conn.close()
        return jsonify({'error': 'Invalid image data'}), 400

    # Detect face using OpenCV before saving
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    faces = face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(80, 80))

    if len(faces) == 0:
        conn.close()
        return jsonify({'error': 'No face detected. Please ensure your face is clearly visible.'}), 400

    # Save image
    student_dir = os.path.join(DATASET_DIR, student_id)
    os.makedirs(student_dir, exist_ok=True)
    count = len(os.listdir(student_dir))
    img_path = os.path.join(student_dir, f"{count+1}.jpg")
    cv2.imwrite(img_path, img)

    conn.execute(
        "INSERT INTO face_encodings (student_id, image_path) VALUES (?,?)",
        (student_id, img_path)
    )
    conn.commit()

    image_count = conn.execute(
        "SELECT COUNT(*) as c FROM face_encodings WHERE student_id=?", (student_id,)
    ).fetchone()['c']
    conn.close()

    log_action("FACE_CAPTURE", f"Image {count+1} captured for {student_id}")
    return jsonify({
        'success': True,
        'message': f'Face image {count+1} saved. Recommended: 10+ images.',
        'image_count': image_count,
        'face_detected': True
    })

# ─── Routes: Recognition & Attendance ────────────────────────────────────────

@app.route('/api/recognize', methods=['POST'])
def recognize():
    data = request.json
    image_b64 = data.get('image')

    if not image_b64:
        return jsonify({'error': 'No image provided'}), 400

    img = decode_image(image_b64)
    if img is None:
        return jsonify({'error': 'Invalid image data'}), 400

    # Detect faces first
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    faces = face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(80, 80))

    if len(faces) == 0:
        return jsonify({'recognized': False, 'message': 'No face detected in frame'})

    results = []

    if DEEPFACE_AVAILABLE:
        # Use DeepFace for recognition
        try:
            import tempfile
            with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
                cv2.imwrite(tmp.name, img)
                tmp_path = tmp.name

            dfs = DeepFace.find(
                img_path=tmp_path,
                db_path=DATASET_DIR,
                model_name='VGG-Face',
                enforce_detection=False,
                silent=True
            )
            os.unlink(tmp_path)

            if dfs and len(dfs[0]) > 0:
                best_match = dfs[0].iloc[0]
                # Extract student_id from path
                path_parts = best_match['identity'].replace('\\', '/').split('/')
                student_id = path_parts[-2] if len(path_parts) >= 2 else None
                confidence = float(1 - best_match.get('VGG-Face_cosine', 0.5))

                if student_id and confidence > 0.4:
                    conn = get_db()
                    student = conn.execute("SELECT * FROM students WHERE student_id=?", (student_id,)).fetchone()
                    conn.close()
                    if student:
                        results.append({
                            'student_id': student_id,
                            'name': student['name'],
                            'confidence': round(confidence * 100, 1),
                            'department': student['department']
                        })
        except Exception as e:
            logger.error(f"DeepFace error: {e}")
            # Fall through to OpenCV fallback
    
    if not results:
        # OpenCV fallback / demo mode
        # Try LBPH recognizer if trained model exists
        model_path = "lbph_model.yml"
        label_map_path = "label_map.json"

        if os.path.exists(model_path) and os.path.exists(label_map_path):
            recognizer = cv2.face.LBPHFaceRecognizer_create()
            recognizer.read(model_path)
            with open(label_map_path) as f:
                label_map = json.load(f)

            for (x, y, w, h) in faces:
                face_roi = gray[y:y+h, x:x+w]
                face_roi = cv2.resize(face_roi, (100, 100))
                label, confidence_val = recognizer.predict(face_roi)
                confidence = max(0, 100 - confidence_val)

                if confidence > 50 and str(label) in label_map:
                    student_id = label_map[str(label)]
                    conn = get_db()
                    student = conn.execute("SELECT * FROM students WHERE student_id=?", (student_id,)).fetchone()
                    conn.close()
                    if student:
                        results.append({
                            'student_id': student_id,
                            'name': student['name'],
                            'confidence': round(confidence, 1),
                            'department': student['department']
                        })
                        break
        else:
            return jsonify({
                'recognized': False,
                'message': 'No trained model. Register faces and train model first.',
                'face_detected': True,
                'face_count': len(faces)
            })

    if not results:
        # Unknown person
        conn = get_db()
        conn.execute("INSERT INTO unknown_alerts (image_data) VALUES (?)", (image_b64[:500],))
        conn.commit()
        conn.close()
        return jsonify({
            'recognized': False,
            'message': 'Unknown person detected',
            'face_detected': True,
            'unknown_alert': True
        })

    # Mark attendance
    recognized = results[0]
    student_id = recognized['student_id']
    already_marked = already_marked_today(student_id)

    if not already_marked:
        now = datetime.now()
        conn = get_db()
        conn.execute(
            "INSERT INTO attendance (student_id, name, date, time, status, confidence) VALUES (?,?,?,?,?,?)",
            (student_id, recognized['name'], now.date().isoformat(),
             now.strftime('%H:%M:%S'), 'present', recognized['confidence'])
        )
        conn.commit()
        conn.close()
        log_action("ATTENDANCE", f"{recognized['name']} marked present")
        recognized['attendance_marked'] = True
        recognized['message'] = f"✓ Attendance marked for {recognized['name']}"
    else:
        recognized['attendance_marked'] = False
        recognized['message'] = f"Already marked today for {recognized['name']}"

    return jsonify({'recognized': True, **recognized})

# ─── Routes: Train Model ───────────────────────────────────────────────────────

@app.route('/api/train', methods=['POST'])
def train_model():
    """Train OpenCV LBPH model from dataset."""
    faces_data = []
    labels = []
    label_map = {}
    label_counter = 0

    conn = get_db()
    students = conn.execute("SELECT student_id FROM face_encodings GROUP BY student_id").fetchall()
    conn.close()

    for student_row in students:
        sid = student_row['student_id']
        student_dir = os.path.join(DATASET_DIR, sid)
        if not os.path.exists(student_dir):
            continue

        label_map[str(label_counter)] = sid
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')

        for img_file in os.listdir(student_dir):
            img_path = os.path.join(student_dir, img_file)
            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
            if img is None:
                continue
            faces_detected = face_cascade.detectMultiScale(img, 1.1, 5, minSize=(60, 60))
            for (x, y, w, h) in faces_detected:
                face_roi = cv2.resize(img[y:y+h, x:x+w], (100, 100))
                faces_data.append(face_roi)
                labels.append(label_counter)
                break

        label_counter += 1

    if len(faces_data) < 2:
        return jsonify({'error': 'Not enough face data. Register at least 2 students with faces.'}), 400

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.train(faces_data, np.array(labels))
    recognizer.save("lbph_model.yml")

    with open("label_map.json", "w") as f:
        json.dump(label_map, f)

    log_action("TRAIN", f"Model trained with {len(faces_data)} images, {label_counter} students")
    return jsonify({
        'success': True,
        'message': f'Model trained successfully with {len(faces_data)} images for {label_counter} students',
        'students_trained': label_counter,
        'total_images': len(faces_data)
    })

# ─── Routes: Attendance ────────────────────────────────────────────────────────

@app.route('/api/attendance', methods=['GET'])
def get_attendance():
    date_filter = request.args.get('date', date.today().isoformat())
    conn = get_db()
    records = conn.execute(
        "SELECT * FROM attendance WHERE date=? ORDER BY time DESC",
        (date_filter,)
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in records])

@app.route('/api/attendance/manual', methods=['POST'])
def manual_attendance():
    data = request.json
    student_id = data.get('student_id')
    if not student_id:
        return jsonify({'error': 'student_id required'}), 400

    conn = get_db()
    student = conn.execute("SELECT * FROM students WHERE student_id=?", (student_id,)).fetchone()
    if not student:
        conn.close()
        return jsonify({'error': 'Student not found'}), 404

    if already_marked_today(student_id):
        conn.close()
        return jsonify({'error': 'Already marked today'}), 409

    now = datetime.now()
    conn.execute(
        "INSERT INTO attendance (student_id, name, date, time, status, confidence) VALUES (?,?,?,?,?,?)",
        (student_id, student['name'], now.date().isoformat(), now.strftime('%H:%M:%S'), 'manual', 100.0)
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': f"Manual attendance marked for {student['name']}"})

# ─── Routes: Reports & Analytics ──────────────────────────────────────────────

@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    conn = get_db()

    total_students = conn.execute("SELECT COUNT(*) as c FROM students").fetchone()['c']
    today = date.today().isoformat()
    today_count = conn.execute(
        "SELECT COUNT(*) as c FROM attendance WHERE date=?", (today,)
    ).fetchone()['c']
    unknown_alerts = conn.execute("SELECT COUNT(*) as c FROM unknown_alerts").fetchone()['c']

    # Weekly attendance (last 7 days)
    weekly = conn.execute("""
        SELECT date, COUNT(*) as count FROM attendance
        WHERE date >= date('now', '-6 days')
        GROUP BY date ORDER BY date
    """).fetchall()

    # Department-wise
    dept_wise = conn.execute("""
        SELECT s.department, COUNT(a.id) as total
        FROM students s
        LEFT JOIN attendance a ON s.student_id = a.student_id
        WHERE s.department != ''
        GROUP BY s.department
    """).fetchall()

    # Top attenders
    top_attenders = conn.execute("""
        SELECT s.name, s.student_id, s.department, COUNT(a.id) as attendance_count
        FROM students s
        LEFT JOIN attendance a ON s.student_id = a.student_id
        GROUP BY s.student_id ORDER BY attendance_count DESC LIMIT 5
    """).fetchall()

    conn.close()

    return jsonify({
        'total_students': total_students,
        'today_present': today_count,
        'today_absent': total_students - today_count,
        'attendance_rate': round((today_count / total_students * 100) if total_students > 0 else 0, 1),
        'unknown_alerts': unknown_alerts,
        'weekly_data': [dict(r) for r in weekly],
        'department_data': [dict(r) for r in dept_wise],
        'top_attenders': [dict(r) for r in top_attenders],
        'deepface_available': DEEPFACE_AVAILABLE
    })

@app.route('/api/reports', methods=['GET'])
def get_reports():
    start = request.args.get('start', date.today().isoformat())
    end = request.args.get('end', date.today().isoformat())
    conn = get_db()
    records = conn.execute("""
        SELECT a.*, s.department, s.year
        FROM attendance a
        LEFT JOIN students s ON a.student_id = s.student_id
        WHERE a.date BETWEEN ? AND ?
        ORDER BY a.date DESC, a.time DESC
    """, (start, end)).fetchall()
    conn.close()
    return jsonify([dict(r) for r in records])

@app.route('/api/unknown-alerts', methods=['GET'])
def get_unknown_alerts():
    conn = get_db()
    alerts = conn.execute(
        "SELECT id, timestamp FROM unknown_alerts ORDER BY timestamp DESC LIMIT 20"
    ).fetchall()
    conn.close()
    return jsonify([dict(a) for a in alerts])

@app.route('/api/logs', methods=['GET'])
def get_logs():
    conn = get_db()
    logs = conn.execute(
        "SELECT * FROM logs ORDER BY timestamp DESC LIMIT 50"
    ).fetchall()
    conn.close()
    return jsonify([dict(l) for l in logs])

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'deepface': DEEPFACE_AVAILABLE,
        'opencv': cv2.__version__,
        'db': os.path.exists(DB_PATH)
    })

# ─── Init ─────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    init_db()
    logger.info(f"DeepFace available: {DEEPFACE_AVAILABLE}")
    logger.info("SmartAttend AI backend starting on http://localhost:5000")
    app.run(debug=True, port=5000)
