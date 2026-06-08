import { useState, useEffect, useRef, useCallback } from "react";

const API = "http://localhost:5000/api";

// ── Palette & CSS ──────────────────────────────────────────────────────────────
const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #080c12;
    --surface: #0d1420;
    --surface2: #131c2b;
    --border: rgba(56,189,248,0.12);
    --border2: rgba(56,189,248,0.25);
    --accent: #38bdf8;
    --accent2: #0ea5e9;
    --green: #34d399;
    --red: #f87171;
    --yellow: #fbbf24;
    --purple: #a78bfa;
    --text: #e2e8f0;
    --muted: #64748b;
    --card-glow: 0 0 0 1px rgba(56,189,248,0.1), 0 4px 32px rgba(14,165,233,0.08);
  }

  body {
    background: var(--bg);
    color: var(--text);
    font-family: 'DM Sans', sans-serif;
    min-height: 100vh;
    overflow-x: hidden;
  }

  .app { display: flex; min-height: 100vh; }

  /* Sidebar */
  .sidebar {
    width: 220px;
    background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    position: fixed;
    height: 100vh;
    z-index: 100;
    overflow: hidden;
  }
  .sidebar::before {
    content: '';
    position: absolute;
    top: -60px; left: -60px;
    width: 200px; height: 200px;
    background: radial-gradient(circle, rgba(56,189,248,0.06) 0%, transparent 70%);
    pointer-events: none;
  }
  .logo {
    padding: 24px 20px 20px;
    border-bottom: 1px solid var(--border);
  }
  .logo-mark {
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    font-size: 18px;
    color: var(--accent);
    letter-spacing: -0.5px;
  }
  .logo-sub {
    font-size: 10px;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 1.5px;
    margin-top: 2px;
    font-family: 'DM Mono', monospace;
  }
  .nav { flex: 1; padding: 16px 12px; }
  .nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    color: var(--muted);
    transition: all 0.15s;
    margin-bottom: 2px;
    border: 1px solid transparent;
  }
  .nav-item:hover { color: var(--text); background: var(--surface2); }
  .nav-item.active {
    color: var(--accent);
    background: rgba(56,189,248,0.08);
    border-color: rgba(56,189,248,0.2);
  }
  .nav-icon { font-size: 16px; width: 20px; text-align: center; }
  .status-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: var(--green);
    margin-left: auto;
    box-shadow: 0 0 6px var(--green);
    animation: pulse 2s infinite;
  }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

  /* Main */
  .main { margin-left: 220px; flex: 1; padding: 28px 32px; min-height: 100vh; }
  .page-header {
    margin-bottom: 28px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
  }
  .page-title {
    font-family: 'Syne', sans-serif;
    font-weight: 700;
    font-size: 26px;
    color: var(--text);
    letter-spacing: -0.5px;
  }
  .page-sub { font-size: 13px; color: var(--muted); margin-top: 4px; }

  /* Cards */
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 20px;
    box-shadow: var(--card-glow);
  }
  .card-title {
    font-family: 'Syne', sans-serif;
    font-weight: 600;
    font-size: 14px;
    color: var(--text);
    margin-bottom: 16px;
    letter-spacing: 0.2px;
  }

  /* Stat cards */
  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
  .stat-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 18px 20px;
    position: relative;
    overflow: hidden;
  }
  .stat-card::after {
    content: '';
    position: absolute;
    top: 0; right: 0;
    width: 60px; height: 60px;
    border-radius: 0 12px 0 60px;
    opacity: 0.06;
  }
  .stat-card.blue::after { background: var(--accent); }
  .stat-card.green::after { background: var(--green); }
  .stat-card.red::after { background: var(--red); }
  .stat-card.purple::after { background: var(--purple); }
  .stat-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; font-family: 'DM Mono', monospace; }
  .stat-value {
    font-family: 'Syne', sans-serif;
    font-size: 32px;
    font-weight: 800;
    margin-top: 6px;
    line-height: 1;
  }
  .stat-card.blue .stat-value { color: var(--accent); }
  .stat-card.green .stat-value { color: var(--green); }
  .stat-card.red .stat-value { color: var(--red); }
  .stat-card.purple .stat-value { color: var(--purple); }
  .stat-sub { font-size: 12px; color: var(--muted); margin-top: 6px; }

  /* Grid layouts */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }

  /* Camera */
  .camera-feed {
    width: 100%;
    aspect-ratio: 4/3;
    background: #000;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
    border: 2px solid var(--border);
  }
  .camera-feed video, .camera-feed canvas {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .camera-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .scan-line {
    position: absolute;
    left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--accent), transparent);
    animation: scan 3s linear infinite;
    opacity: 0.6;
  }
  @keyframes scan { 0%{top:10%} 100%{top:90%} }
  .corner {
    position: absolute;
    width: 20px; height: 20px;
    border-color: var(--accent);
    border-style: solid;
    opacity: 0.7;
  }
  .corner.tl { top: 12px; left: 12px; border-width: 2px 0 0 2px; }
  .corner.tr { top: 12px; right: 12px; border-width: 2px 2px 0 0; }
  .corner.bl { bottom: 12px; left: 12px; border-width: 0 0 2px 2px; }
  .corner.br { bottom: 12px; right: 12px; border-width: 0 2px 2px 0; }

  /* Recognition result */
  .recognition-result {
    padding: 14px 16px;
    border-radius: 8px;
    margin-top: 12px;
    font-size: 13px;
    display: flex;
    align-items: center;
    gap: 10px;
    animation: fadeIn 0.3s;
  }
  @keyframes fadeIn { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:none} }
  .recognition-result.success { background: rgba(52,211,153,0.1); border: 1px solid rgba(52,211,153,0.3); color: var(--green); }
  .recognition-result.warning { background: rgba(251,191,36,0.1); border: 1px solid rgba(251,191,36,0.3); color: var(--yellow); }
  .recognition-result.error { background: rgba(248,113,113,0.1); border: 1px solid rgba(248,113,113,0.3); color: var(--red); }
  .recognition-result.info { background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.2); color: var(--accent); }

  /* Buttons */
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 9px 18px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border: none;
    transition: all 0.15s;
    font-family: 'DM Sans', sans-serif;
  }
  .btn-primary { background: var(--accent2); color: #fff; }
  .btn-primary:hover { background: var(--accent); }
  .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border2); }
  .btn-ghost:hover { background: var(--surface2); border-color: var(--accent); color: var(--accent); }
  .btn-danger { background: rgba(248,113,113,0.15); color: var(--red); border: 1px solid rgba(248,113,113,0.3); }
  .btn-danger:hover { background: rgba(248,113,113,0.25); }
  .btn-green { background: rgba(52,211,153,0.15); color: var(--green); border: 1px solid rgba(52,211,153,0.3); }
  .btn-green:hover { background: rgba(52,211,153,0.25); }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* Forms */
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
  .form-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
  .form-label { font-size: 12px; color: var(--muted); font-family: 'DM Mono', monospace; text-transform: uppercase; letter-spacing: 0.8px; }
  .form-input {
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 9px 12px;
    color: var(--text);
    font-size: 13px;
    font-family: 'DM Sans', sans-serif;
    outline: none;
    transition: border-color 0.15s;
    width: 100%;
  }
  .form-input:focus { border-color: var(--accent); }
  select.form-input { cursor: pointer; }

  /* Table */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  thead tr { border-bottom: 1px solid var(--border); }
  th { padding: 10px 14px; text-align: left; font-size: 11px; font-family: 'DM Mono', monospace; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); font-weight: 500; }
  td { padding: 11px 14px; border-bottom: 1px solid var(--border); color: var(--text); }
  tbody tr:hover { background: rgba(56,189,248,0.03); }
  tbody tr:last-child td { border-bottom: none; }

  /* Badge */
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-family: 'DM Mono', monospace;
    font-weight: 500;
  }
  .badge-green { background: rgba(52,211,153,0.15); color: var(--green); }
  .badge-red { background: rgba(248,113,113,0.15); color: var(--red); }
  .badge-blue { background: rgba(56,189,248,0.1); color: var(--accent); }
  .badge-yellow { background: rgba(251,191,36,0.1); color: var(--yellow); }

  /* Progress bar */
  .progress-bar { background: var(--surface2); border-radius: 4px; height: 6px; overflow: hidden; }
  .progress-fill { height: 100%; border-radius: 4px; background: var(--accent); transition: width 0.5s; }
  .progress-fill.green { background: var(--green); }

  /* Tabs */
  .tabs { display: flex; gap: 4px; margin-bottom: 20px; background: var(--surface2); border-radius: 10px; padding: 4px; width: fit-content; }
  .tab {
    padding: 8px 16px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    color: var(--muted);
    transition: all 0.15s;
  }
  .tab.active { background: var(--surface); color: var(--text); box-shadow: 0 1px 4px rgba(0,0,0,0.3); }
  .tab:hover:not(.active) { color: var(--text); }

  /* Chart bars */
  .bar-chart { display: flex; align-items: flex-end; gap: 8px; height: 120px; padding-top: 8px; }
  .bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; }
  .bar { width: 100%; border-radius: 4px 4px 0 0; background: var(--accent); opacity: 0.7; transition: all 0.5s; min-height: 4px; }
  .bar-col:hover .bar { opacity: 1; }
  .bar-label { font-size: 10px; color: var(--muted); font-family: 'DM Mono', monospace; }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 10px; }

  /* Toast */
  .toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; flex-direction: column; gap: 8px; }
  .toast {
    padding: 12px 18px;
    border-radius: 8px;
    font-size: 13px;
    display: flex;
    align-items: center;
    gap: 8px;
    animation: slideIn 0.2s;
    max-width: 320px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.4);
  }
  @keyframes slideIn { from{transform:translateX(20px);opacity:0} to{transform:none;opacity:1} }
  .toast.success { background: #0f2920; border: 1px solid rgba(52,211,153,0.4); color: var(--green); }
  .toast.error { background: #2a1010; border: 1px solid rgba(248,113,113,0.4); color: var(--red); }
  .toast.info { background: var(--surface2); border: 1px solid var(--border2); color: var(--accent); }

  /* Misc */
  .flex { display: flex; }
  .flex-col { flex-direction: column; }
  .items-center { align-items: center; }
  .justify-between { justify-content: space-between; }
  .gap-2 { gap: 8px; }
  .gap-3 { gap: 12px; }
  .gap-4 { gap: 16px; }
  .mt-2 { margin-top: 8px; }
  .mt-3 { margin-top: 12px; }
  .mt-4 { margin-top: 16px; }
  .mb-4 { margin-bottom: 16px; }
  .text-muted { color: var(--muted); font-size: 13px; }
  .mono { font-family: 'DM Mono', monospace; font-size: 12px; }
  .empty-state { text-align: center; padding: 40px 20px; color: var(--muted); }
  .empty-state .icon { font-size: 40px; margin-bottom: 12px; opacity: 0.4; }
  .divider { height: 1px; background: var(--border); margin: 16px 0; }
`;

// ── Toasts ─────────────────────────────────────────────────────────────────────
function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ'}</span>
          {t.message}
        </div>
      ))}
    </div>
  );
}

// ── API helper ─────────────────────────────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  try {
    const res = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json' },
      ...opts
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (e) {
    throw e;
  }
}

// ── Dashboard Page ─────────────────────────────────────────────────────────────
function Dashboard({ analytics, loading }) {
  if (loading) return <div className="empty-state"><div className="icon">⟳</div>Loading analytics...</div>;

  const maxWeekly = Math.max(...(analytics?.weekly_data?.map(d => d.count) || [1]));

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{analytics?.total_students ?? 0}</div>
          <div className="stat-sub">Registered</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Today Present</div>
          <div className="stat-value">{analytics?.today_present ?? 0}</div>
          <div className="stat-sub">Marked today</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Today Absent</div>
          <div className="stat-value">{analytics?.today_absent ?? 0}</div>
          <div className="stat-sub">Not marked</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-label">Attendance Rate</div>
          <div className="stat-value">{analytics?.attendance_rate ?? 0}%</div>
          <div className="stat-sub">Today</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Weekly Attendance Trend</div>
          {analytics?.weekly_data?.length > 0 ? (
            <div className="bar-chart">
              {analytics.weekly_data.map((d, i) => (
                <div key={i} className="bar-col">
                  <div className="bar" style={{ height: `${(d.count / maxWeekly) * 80}%` }} />
                  <div className="bar-label">{d.date.slice(5)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '20px' }}>
              <div style={{ color: 'var(--muted)' }}>No attendance data yet</div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">Top Attenders</div>
          {analytics?.top_attenders?.length > 0 ? (
            analytics.top_attenders.map((s, i) => (
              <div key={i} style={{ marginBottom: 12 }}>
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{s.name}</div>
                    <div className="text-muted">{s.department || 'N/A'}</div>
                  </div>
                  <span className="badge badge-blue">{s.attendance_count} days</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill green" style={{ width: `${Math.min((s.attendance_count / 30) * 100, 100)}%` }} />
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state" style={{ padding: '20px' }}>No data yet</div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <div className="card">
          <div className="card-title">System Status</div>
          <div className="grid-3">
            <div>
              <div className="stat-label">Face Engine</div>
              <div className="mt-2">
                <span className={`badge ${analytics?.deepface_available ? 'badge-green' : 'badge-yellow'}`}>
                  {analytics?.deepface_available ? '● DeepFace Active' : '● LBPH Mode'}
                </span>
              </div>
            </div>
            <div>
              <div className="stat-label">Unknown Alerts</div>
              <div className="mt-2">
                <span className={`badge ${analytics?.unknown_alerts > 0 ? 'badge-red' : 'badge-green'}`}>
                  {analytics?.unknown_alerts ?? 0} alerts
                </span>
              </div>
            </div>
            <div>
              <div className="stat-label">Today Date</div>
              <div className="mt-2 mono">{new Date().toLocaleDateString('en-IN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Live Attendance Page ───────────────────────────────────────────────────────
function LiveAttendance({ addToast, onAttendanceMarked }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [result, setResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const intervalRef = useRef(null);
  const [autoMode, setAutoMode] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setStreaming(true);
    } catch (e) {
      addToast('Camera access denied. Allow camera permission.', 'error');
    }
  }, [addToast]);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    setStreaming(false);
    setAutoMode(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const captureAndRecognize = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || scanning) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg', 0.8);

    setScanning(true);
    try {
      const res = await apiFetch('/recognize', {
        method: 'POST',
        body: JSON.stringify({ image: imageData })
      });
      setResult(res);
      if (res.recognized && res.attendance_marked) {
        addToast(`✓ ${res.name} — Attendance Marked`, 'success');
        onAttendanceMarked();
      }
    } catch (e) {
      setResult({ error: e.message });
    } finally {
      setScanning(false);
    }
  }, [scanning, addToast, onAttendanceMarked]);

  useEffect(() => {
    if (autoMode && streaming) {
      intervalRef.current = setInterval(captureAndRecognize, 3000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [autoMode, streaming, captureAndRecognize]);

  return (
    <div className="grid-2">
      <div>
        <div className="card">
          <div className="card-title">Live Camera Feed</div>
          <div className="camera-feed">
            <video ref={videoRef} muted playsInline style={{ display: streaming ? 'block' : 'none' }} />
            {!streaming && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 48, opacity: 0.3 }}>📷</div>
                <div className="text-muted">Camera not started</div>
              </div>
            )}
            {streaming && (
              <div className="camera-overlay">
                <div className="scan-line" />
                <div className="corner tl" /><div className="corner tr" />
                <div className="corner bl" /><div className="corner br" />
              </div>
            )}
          </div>
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          <div className="flex gap-2 mt-3">
            {!streaming ? (
              <button className="btn btn-primary" onClick={startCamera}>▶ Start Camera</button>
            ) : (
              <>
                <button className="btn btn-danger" onClick={stopCamera}>■ Stop</button>
                <button
                  className="btn btn-ghost"
                  onClick={captureAndRecognize}
                  disabled={scanning}
                >
                  {scanning ? '⟳ Scanning...' : '⊙ Recognize'}
                </button>
                <button
                  className={`btn ${autoMode ? 'btn-green' : 'btn-ghost'}`}
                  onClick={() => setAutoMode(v => !v)}
                >
                  {autoMode ? '⏹ Stop Auto' : '⟳ Auto Mode'}
                </button>
              </>
            )}
          </div>

          {autoMode && <div className="text-muted mt-2" style={{ fontSize: 12 }}>Auto-scanning every 3 seconds</div>}
        </div>
      </div>

      <div>
        <div className="card" style={{ height: '100%' }}>
          <div className="card-title">Recognition Result</div>
          {!result && (
            <div className="empty-state">
              <div className="icon">🎯</div>
              <div>Start camera and click Recognize</div>
            </div>
          )}

          {result && !result.error && (
            <>
              {result.recognized ? (
                <div>
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ fontSize: 64, marginBottom: 12 }}>✅</div>
                    <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>{result.name}</div>
                    <div className="text-muted mt-2">{result.student_id} • {result.department || 'N/A'}</div>
                    <div className="mt-3">
                      <span className="badge badge-blue">Confidence: {result.confidence}%</span>
                    </div>
                  </div>
                  <div className={`recognition-result ${result.attendance_marked ? 'success' : 'warning'}`}>
                    <span>{result.attendance_marked ? '●' : '◐'}</span>
                    {result.message}
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ fontSize: 64, marginBottom: 12 }}>{result.unknown_alert ? '🚨' : '❓'}</div>
                    <div style={{ fontFamily: 'Syne', fontSize: 18, fontWeight: 700, color: result.unknown_alert ? 'var(--red)' : 'var(--muted)' }}>
                      {result.unknown_alert ? 'Unknown Person' : 'Not Recognized'}
                    </div>
                  </div>
                  <div className={`recognition-result ${result.unknown_alert ? 'error' : 'info'}`}>
                    <span>ℹ</span>{result.message}
                  </div>
                </div>
              )}
            </>
          )}

          {result?.error && (
            <div className="recognition-result error">
              <span>✕</span>{result.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Registration Page ──────────────────────────────────────────────────────────
function Registration({ addToast }) {
  const [tab, setTab] = useState('register');
  const [form, setForm] = useState({ student_id: '', name: '', email: '', department: '', year: '1' });
  const [loading, setLoading] = useState(false);

  // Face capture states
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [students, setStudents] = useState([]);
  const [imageCount, setImageCount] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [training, setTraining] = useState(false);

  useEffect(() => {
    if (tab === 'faces' || tab === 'train') {
      apiFetch('/students').then(setStudents).catch(() => {});
    }
  }, [tab]);

  const registerStudent = async () => {
    if (!form.student_id || !form.name) {
      addToast('Student ID and Name are required', 'error'); return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/students', { method: 'POST', body: JSON.stringify({ ...form, year: parseInt(form.year) }) });
      addToast(res.message, 'success');
      setForm({ student_id: '', name: '', email: '', department: '', year: '1' });
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setStreaming(true);
    } catch (e) {
      addToast('Camera access denied', 'error');
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    setStreaming(false);
  };

  const captureImage = async () => {
    if (!selectedStudent) { addToast('Select a student first', 'error'); return; }
    if (!videoRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg', 0.8);

    setCapturing(true);
    try {
      const res = await apiFetch('/register-face', {
        method: 'POST',
        body: JSON.stringify({ student_id: selectedStudent, image: imageData })
      });
      setImageCount(res.image_count);
      addToast(res.message, 'success');
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setCapturing(false);
    }
  };

  const trainModel = async () => {
    setTraining(true);
    try {
      const res = await apiFetch('/train', { method: 'POST' });
      addToast(res.message, 'success');
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setTraining(false);
    }
  };

  return (
    <div>
      <div className="tabs">
        {[['register', '👤 Register Student'], ['faces', '📸 Capture Faces'], ['train', '🧠 Train Model']].map(([v, l]) => (
          <div key={v} className={`tab ${tab === v ? 'active' : ''}`} onClick={() => setTab(v)}>{l}</div>
        ))}
      </div>

      {tab === 'register' && (
        <div className="card" style={{ maxWidth: 540 }}>
          <div className="card-title">Register New Student</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Student ID *</label>
              <input className="form-input" placeholder="e.g. CSE001" value={form.student_id}
                onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-input" placeholder="Full Name" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" placeholder="email@example.com" value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-input" value={form.department}
                onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                <option value="">Select Department</option>
                {['CSE', 'ECE', 'ME', 'CE', 'EEE', 'IT'].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Year</label>
            <select className="form-input" value={form.year}
              onChange={e => setForm(f => ({ ...f, year: e.target.value }))}>
              {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" onClick={registerStudent} disabled={loading}>
            {loading ? '⟳ Registering...' : '+ Register Student'}
          </button>
        </div>
      )}

      {tab === 'faces' && (
        <div className="grid-2">
          <div className="card">
            <div className="card-title">Capture Face Images</div>
            <div className="form-group">
              <label className="form-label">Select Student</label>
              <select className="form-input" value={selectedStudent}
                onChange={e => { setSelectedStudent(e.target.value); setImageCount(0); }}>
                <option value="">Choose student...</option>
                {students.map(s => (
                  <option key={s.student_id} value={s.student_id}>{s.name} ({s.student_id})</option>
                ))}
              </select>
            </div>

            <div className="camera-feed">
              <video ref={videoRef} muted playsInline style={{ display: streaming ? 'block' : 'none' }} />
              {!streaming && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12 }}>
                  <div style={{ fontSize: 48, opacity: 0.3 }}>📸</div>
                  <div className="text-muted">Start camera to capture</div>
                </div>
              )}
              {streaming && (
                <div className="camera-overlay">
                  <div className="corner tl" /><div className="corner tr" />
                  <div className="corner bl" /><div className="corner br" />
                </div>
              )}
            </div>
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            <div className="flex gap-2 mt-3">
              {!streaming
                ? <button className="btn btn-primary" onClick={startCamera}>▶ Start Camera</button>
                : <button className="btn btn-danger" onClick={stopCamera}>■ Stop</button>
              }
              <button className="btn btn-green" onClick={captureImage} disabled={!streaming || capturing}>
                {capturing ? '⟳' : '📸'} Capture
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Capture Progress</div>
            {selectedStudent ? (
              <>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
                  Student: <strong style={{ color: 'var(--text)' }}>{selectedStudent}</strong>
                </div>
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ fontFamily: 'Syne', fontSize: 56, fontWeight: 800, color: imageCount >= 10 ? 'var(--green)' : 'var(--accent)' }}>
                    {imageCount}
                  </div>
                  <div className="text-muted">images captured</div>
                  <div style={{ marginTop: 16 }}>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${Math.min((imageCount / 15) * 100, 100)}%`, background: imageCount >= 10 ? 'var(--green)' : 'var(--accent)' }} />
                    </div>
                    <div className="text-muted mt-2" style={{ fontSize: 12 }}>Recommended: 15+ images for best accuracy</div>
                  </div>
                </div>
                {imageCount >= 10 && (
                  <div className="recognition-result success">
                    <span>✓</span>
                    Good dataset! You can now train the model.
                  </div>
                )}
                <div style={{ marginTop: 16 }}>
                  <div className="card-title" style={{ marginBottom: 8 }}>Tips for best results</div>
                  {['Face camera directly', 'Vary slight angles (left/right/up)', 'Try different lighting', 'Remove glasses for some shots', 'Ensure face is well-lit'].map((tip, i) => (
                    <div key={i} style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 5 }}>› {tip}</div>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state"><div className="icon">👤</div>Select a student to begin</div>
            )}
          </div>
        </div>
      )}

      {tab === 'train' && (
        <div className="card" style={{ maxWidth: 480 }}>
          <div className="card-title">Train Recognition Model</div>
          <div className="recognition-result info mb-4">
            <span>ℹ</span>
            Train the model after registering all students and capturing face images.
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>
              Training builds an LBPH face recognizer from your dataset.
              Retrain whenever you add new students or capture more images.
              {!window._deepfaceAvail && ' (Using OpenCV LBPH — install DeepFace for higher accuracy)'}
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div className="stat-label" style={{ marginBottom: 8 }}>Students with faces</div>
            {students.filter(s => s.image_count > 0).map(s => (
              <div key={s.student_id} className="flex justify-between items-center" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13 }}>{s.name}</span>
                <span className="badge badge-blue">{s.image_count} imgs</span>
              </div>
            ))}
            {students.filter(s => s.image_count > 0).length === 0 && (
              <div className="text-muted">No face data found. Capture faces first.</div>
            )}
          </div>
          <button className="btn btn-primary" onClick={trainModel} disabled={training} style={{ width: '100%', justifyContent: 'center' }}>
            {training ? '⟳ Training...' : '🧠 Train Model'}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Students Page ──────────────────────────────────────────────────────────────
function Students({ addToast }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiFetch('/students').then(d => { setStudents(d); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const deleteStudent = async (sid, name) => {
    if (!confirm(`Delete ${name}? This will also remove their attendance records.`)) return;
    try {
      await apiFetch(`/students/${sid}`, { method: 'DELETE' });
      addToast(`${name} removed`, 'info');
      load();
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <div className="card-title" style={{ marginBottom: 0 }}>All Students ({students.length})</div>
        <button className="btn btn-ghost" onClick={load}>↺ Refresh</button>
      </div>

      {loading ? <div className="empty-state">Loading...</div> :
        students.length === 0 ? (
          <div className="empty-state"><div className="icon">👥</div>No students registered yet</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Department</th><th>Year</th>
                  <th>Face Images</th><th>Attendance</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.student_id}>
                    <td><span className="mono">{s.student_id}</span></td>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td><span className="badge badge-blue">{s.department || '—'}</span></td>
                    <td>{s.year || '—'}</td>
                    <td>
                      <span className={`badge ${s.image_count >= 10 ? 'badge-green' : s.image_count > 0 ? 'badge-yellow' : 'badge-red'}`}>
                        {s.image_count} imgs
                      </span>
                    </td>
                    <td><span className="badge badge-blue">{s.total_attendance} days</span></td>
                    <td>
                      <button className="btn btn-danger" style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => deleteStudent(s.student_id, s.name)}>✕ Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </div>
  );
}

// ── Attendance Page ────────────────────────────────────────────────────────────
function AttendancePage({ addToast, refreshKey }) {
  const [records, setRecords] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [manualId, setManualId] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    apiFetch(`/attendance?date=${date}`).then(d => { setRecords(d); setLoading(false); }).catch(() => setLoading(false));
  }, [date]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const markManual = async () => {
    if (!manualId) return;
    try {
      const res = await apiFetch('/attendance/manual', { method: 'POST', body: JSON.stringify({ student_id: manualId }) });
      addToast(res.message, 'success');
      setManualId('');
      load();
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  return (
    <div>
      <div className="flex gap-3 mb-4 items-center">
        <input type="date" className="form-input" value={date}
          onChange={e => setDate(e.target.value)} style={{ width: 180 }} />
        <button className="btn btn-ghost" onClick={load}>↺ Load</button>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <input className="form-input" placeholder="Student ID manual mark" value={manualId}
            onChange={e => setManualId(e.target.value)} style={{ width: 200 }} />
          <button className="btn btn-green" onClick={markManual}>✓ Mark Manual</button>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div className="card-title" style={{ marginBottom: 0 }}>
            Attendance — {date} <span className="badge badge-green" style={{ marginLeft: 8 }}>{records.length} present</span>
          </div>
        </div>

        {loading ? <div className="empty-state">Loading...</div> :
          records.length === 0 ? (
            <div className="empty-state"><div className="icon">📋</div>No attendance records for this date</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Student ID</th><th>Name</th><th>Time</th><th>Status</th><th>Confidence</th></tr>
                </thead>
                <tbody>
                  {records.map((r, i) => (
                    <tr key={r.id}>
                      <td className="mono">{i + 1}</td>
                      <td className="mono">{r.student_id}</td>
                      <td style={{ fontWeight: 500 }}>{r.name}</td>
                      <td className="mono">{r.time}</td>
                      <td><span className={`badge ${r.status === 'present' ? 'badge-green' : 'badge-yellow'}`}>{r.status}</span></td>
                      <td>{r.confidence ? `${r.confidence}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </div>
    </div>
  );
}

// ── Reports Page ───────────────────────────────────────────────────────────────
function Reports({ addToast }) {
  const [records, setRecords] = useState([]);
  const [start, setStart] = useState(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10));
  const [end, setEnd] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/reports?start=${start}&end=${end}`);
      setRecords(data);
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Group by date
  const grouped = records.reduce((acc, r) => {
    if (!acc[r.date]) acc[r.date] = [];
    acc[r.date].push(r);
    return acc;
  }, {});

  return (
    <div>
      <div className="card mb-4">
        <div className="flex gap-3 items-center">
          <div>
            <label className="form-label">Start Date</label>
            <input type="date" className="form-input mt-2" value={start} onChange={e => setStart(e.target.value)} />
          </div>
          <div>
            <label className="form-label">End Date</label>
            <input type="date" className="form-input mt-2" value={end} onChange={e => setEnd(e.target.value)} />
          </div>
          <div style={{ marginTop: 20 }}>
            <button className="btn btn-primary" onClick={load} disabled={loading}>
              {loading ? '⟳' : '⊙'} Generate Report
            </button>
          </div>
          <div style={{ marginTop: 20, marginLeft: 'auto' }}>
            <span className="badge badge-blue">{records.length} total records</span>
          </div>
        </div>
      </div>

      {Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).map(([date, rows]) => (
        <div key={date} className="card mb-4">
          <div className="flex justify-between items-center mb-3">
            <div className="card-title" style={{ marginBottom: 0 }}>{date}</div>
            <span className="badge badge-green">{rows.length} present</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Student ID</th><th>Name</th><th>Dept</th><th>Time</th><th>Method</th></tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id}>
                    <td className="mono">{r.student_id}</td>
                    <td>{r.name}</td>
                    <td><span className="badge badge-blue">{r.department || '—'}</span></td>
                    <td className="mono">{r.time}</td>
                    <td><span className={`badge ${r.status === 'manual' ? 'badge-yellow' : 'badge-green'}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {!loading && records.length === 0 && (
        <div className="empty-state card"><div className="icon">📊</div>No records in selected date range</div>
      )}
    </div>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────────
const NAV = [
  { id: 'dashboard', icon: '⊞', label: 'Dashboard' },
  { id: 'live', icon: '◉', label: 'Live Attendance', dot: true },
  { id: 'register', icon: '⊕', label: 'Register' },
  { id: 'students', icon: '◈', label: 'Students' },
  { id: 'attendance', icon: '☑', label: 'Attendance' },
  { id: 'reports', icon: '◫', label: 'Reports' },
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [attendanceKey, setAttendanceKey] = useState(0);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const loadAnalytics = useCallback(() => {
    setAnalyticsLoading(true);
    apiFetch('/analytics').then(d => {
      setAnalytics(d);
      window._deepfaceAvail = d.deepface_available;
      setAnalyticsLoading(false);
    }).catch(() => {
      addToast('Cannot connect to backend. Make sure Flask is running on :5000', 'error');
      setAnalyticsLoading(false);
    });
  }, [addToast]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const titles = { dashboard: 'Dashboard', live: 'Live Attendance', register: 'Registration', students: 'Student Management', attendance: 'Attendance Records', reports: 'Reports & Analytics' };
  const subs = { dashboard: `Today · ${new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`, live: 'Real-time face recognition attendance', register: 'Register students and capture face data', students: 'View and manage enrolled students', attendance: 'Daily attendance records', reports: 'Generate attendance reports' };

  return (
    <>
      <style>{STYLE}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="logo">
            <div className="logo-mark">SmartAttend</div>
            <div className="logo-sub">AI Attendance System</div>
          </div>
          <nav className="nav">
            {NAV.map(n => (
              <div key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => { setPage(n.id); if (n.id === 'dashboard') loadAnalytics(); }}>
                <span className="nav-icon">{n.icon}</span>
                {n.label}
                {n.dot && page === n.id && <span className="status-dot" />}
              </div>
            ))}
          </nav>
          <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'DM Mono, monospace' }}>
              SmartAttend AI v1.0<br />
              <span style={{ color: 'var(--green)', fontSize: 10 }}>● System Online</span>
            </div>
          </div>
        </aside>

        <main className="main">
          <div className="page-header">
            <div>
              <div className="page-title">{titles[page]}</div>
              <div className="page-sub">{subs[page]}</div>
            </div>
          </div>

          {page === 'dashboard' && <Dashboard analytics={analytics} loading={analyticsLoading} />}
          {page === 'live' && <LiveAttendance addToast={addToast} onAttendanceMarked={() => { setAttendanceKey(k => k + 1); loadAnalytics(); }} />}
          {page === 'register' && <Registration addToast={addToast} />}
          {page === 'students' && <Students addToast={addToast} />}
          {page === 'attendance' && <AttendancePage addToast={addToast} refreshKey={attendanceKey} />}
          {page === 'reports' && <Reports addToast={addToast} />}
        </main>
      </div>
      <ToastContainer toasts={toasts} />
    </>
  );
}
