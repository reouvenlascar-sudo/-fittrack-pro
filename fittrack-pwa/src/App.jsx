import { useState, useEffect, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

// ── DATA ──────────────────────────────────────────────────────────────────────
const MUSCLE_GROUPS = {
  Chest: ["Bench Press", "Incline Press", "Cable Fly", "Dips", "Push-Up"],
  Back: ["Deadlift", "Pull-Up", "Barbell Row", "Lat Pulldown", "Cable Row"],
  Legs: ["Squat", "Leg Press", "Romanian Deadlift", "Leg Curl", "Calf Raise"],
  Shoulders: ["Overhead Press", "Lateral Raise", "Front Raise", "Face Pull"],
  Arms: ["Barbell Curl", "Tricep Pushdown", "Hammer Curl", "Skull Crusher"],
  Core: ["Plank", "Hanging Leg Raise", "Ab Wheel", "Cable Crunch"],
};

const DEMO_WORKOUTS = [
  {
    id: 1, date: "2025-04-14", notes: "Felt strong today",
    exercises: [
      { muscle: "Chest", name: "Bench Press", sets: [{ reps: 8, weight: 80 }, { reps: 8, weight: 85 }, { reps: 6, weight: 90 }] },
      { muscle: "Chest", name: "Incline Press", sets: [{ reps: 10, weight: 60 }, { reps: 10, weight: 65 }] },
    ]
  },
  {
    id: 2, date: "2025-04-16", notes: "",
    exercises: [
      { muscle: "Back", name: "Deadlift", sets: [{ reps: 5, weight: 120 }, { reps: 5, weight: 130 }, { reps: 3, weight: 140 }] },
      { muscle: "Back", name: "Pull-Up", sets: [{ reps: 10, weight: 0 }, { reps: 9, weight: 0 }, { reps: 8, weight: 0 }] },
    ]
  },
  {
    id: 3, date: "2025-04-18", notes: "Legs day 🔥",
    exercises: [
      { muscle: "Legs", name: "Squat", sets: [{ reps: 8, weight: 100 }, { reps: 8, weight: 105 }, { reps: 6, weight: 110 }] },
      { muscle: "Legs", name: "Leg Press", sets: [{ reps: 12, weight: 180 }, { reps: 12, weight: 190 }] },
    ]
  },
  {
    id: 4, date: "2025-04-21", notes: "Push day",
    exercises: [
      { muscle: "Chest", name: "Bench Press", sets: [{ reps: 8, weight: 85 }, { reps: 8, weight: 87.5 }, { reps: 7, weight: 90 }] },
      { muscle: "Shoulders", name: "Overhead Press", sets: [{ reps: 8, weight: 55 }, { reps: 8, weight: 57.5 }] },
    ]
  },
];

// ── UTILS ─────────────────────────────────────────────────────────────────────
const vol = (sets) => sets.reduce((s, x) => s + x.reps * (x.weight || 1), 0);
const maxW = (sets) => Math.max(...sets.map((x) => x.weight));
const est1RM = (w, r) => r === 1 ? w : Math.round(w * (1 + r / 30));
const fmt = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
const fmtShort = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });

function useWorkouts() {
  const [workouts, setWorkouts] = useState(() => {
    try {
      const saved = localStorage.getItem('fittrack_workouts');
      return saved ? JSON.parse(saved) : DEMO_WORKOUTS;
    } catch {
      return DEMO_WORKOUTS;
    }
  });

  const addWorkout = (w) => {
    setWorkouts((prev) => {
      const updated = [...prev, { ...w, id: Date.now() }];
      try { localStorage.setItem('fittrack_workouts', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  return { workouts, addWorkout };
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0a0a0f;
    --bg2: #0f0f18;
    --bg3: #141420;
    --surface: rgba(255,255,255,0.04);
    --surface2: rgba(255,255,255,0.07);
    --border: rgba(255,255,255,0.08);
    --border2: rgba(255,255,255,0.12);
    --text: #f0f0f8;
    --text2: rgba(240,240,248,0.55);
    --text3: rgba(240,240,248,0.3);
    --accent: #6c63ff;
    --accent2: #9b5de5;
    --green: #00d68f;
    --red: #ff5c8a;
    --yellow: #ffd166;
    --blue: #4fc3f7;
    --radius: 18px;
    --radius-sm: 12px;
    --font: 'DM Sans', sans-serif;
    --mono: 'DM Mono', monospace;
    --tab-h: 80px;
    --safe-bottom: env(safe-area-inset-bottom, 16px);
  }

  html, body, #root { height: 100%; background: var(--bg); color: var(--text); font-family: var(--font); -webkit-font-smoothing: antialiased; }

  .app {
    max-width: 430px;
    min-height: 100vh;
    margin: 0 auto;
    background: var(--bg);
    position: relative;
    overflow: hidden;
  }

  /* Ambient glow */
  .app::before {
    content: '';
    position: fixed;
    top: -30%;
    left: -20%;
    width: 70%;
    height: 70%;
    background: radial-gradient(ellipse, rgba(108,99,255,0.12) 0%, transparent 70%);
    pointer-events: none;
    z-index: 0;
  }
  .app::after {
    content: '';
    position: fixed;
    bottom: 10%;
    right: -20%;
    width: 60%;
    height: 60%;
    background: radial-gradient(ellipse, rgba(155,93,229,0.08) 0%, transparent 70%);
    pointer-events: none;
    z-index: 0;
  }

  .scroll-area {
    height: calc(100vh - var(--tab-h));
    overflow-y: auto;
    overflow-x: hidden;
    padding-bottom: 32px;
    scrollbar-width: none;
    position: relative;
    z-index: 1;
  }
  .scroll-area::-webkit-scrollbar { display: none; }

  /* TAB BAR */
  .tab-bar {
    position: fixed;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 100%;
    max-width: 430px;
    height: var(--tab-h);
    padding-bottom: var(--safe-bottom);
    background: rgba(10,10,18,0.85);
    backdrop-filter: blur(24px) saturate(180%);
    -webkit-backdrop-filter: blur(24px) saturate(180%);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: flex-start;
    justify-content: space-around;
    padding-top: 10px;
    z-index: 100;
  }
  .tab-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    padding: 8px 16px;
    border-radius: 12px;
    transition: all 0.2s ease;
    background: none;
    border: none;
    color: var(--text3);
  }
  .tab-item.active { color: var(--accent); }
  .tab-item:hover:not(.active) { color: var(--text2); }
  .tab-icon { font-size: 22px; line-height: 1; transition: transform 0.2s ease; }
  .tab-item.active .tab-icon { transform: scale(1.1); }
  .tab-label { font-size: 10px; font-weight: 500; letter-spacing: 0.3px; }

  /* CARDS */
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 20px;
    backdrop-filter: blur(10px);
    transition: border-color 0.2s;
  }
  .card:hover { border-color: var(--border2); }
  .card-glass {
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: var(--radius);
    backdrop-filter: blur(20px);
  }

  /* BUTTONS */
  .btn-primary {
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    color: #fff;
    border: none;
    border-radius: var(--radius-sm);
    padding: 14px 24px;
    font-family: var(--font);
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    width: 100%;
    transition: opacity 0.2s, transform 0.1s;
    letter-spacing: 0.2px;
  }
  .btn-primary:hover { opacity: 0.9; }
  .btn-primary:active { transform: scale(0.98); }

  .btn-ghost {
    background: var(--surface2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 10px 18px;
    font-family: var(--font);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }
  .btn-ghost:hover { background: rgba(255,255,255,0.1); }

  .btn-icon {
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 10px;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 18px;
    transition: all 0.2s;
  }
  .btn-icon:hover { background: rgba(255,255,255,0.1); }

  /* INPUTS */
  .input {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 12px 14px;
    color: var(--text);
    font-family: var(--font);
    font-size: 15px;
    width: 100%;
    outline: none;
    transition: border-color 0.2s;
    -webkit-appearance: none;
  }
  .input:focus { border-color: var(--accent); }
  .input::placeholder { color: var(--text3); }
  .input-num {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 8px;
    color: var(--text);
    font-family: var(--mono);
    font-size: 15px;
    width: 100%;
    text-align: center;
    outline: none;
    transition: border-color 0.2s;
    -webkit-appearance: none;
  }
  .input-num:focus { border-color: var(--accent); }
  select.input { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23666' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 32px; }

  /* BADGE */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.3px;
  }
  .badge-green { background: rgba(0,214,143,0.15); color: var(--green); }
  .badge-purple { background: rgba(108,99,255,0.2); color: #a89dff; }
  .badge-yellow { background: rgba(255,209,102,0.15); color: var(--yellow); }
  .badge-blue { background: rgba(79,195,247,0.15); color: var(--blue); }

  /* METRIC */
  .metric-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .metric-box {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .metric-value {
    font-size: 28px;
    font-weight: 700;
    background: linear-gradient(135deg, #fff 40%, rgba(255,255,255,0.6));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    font-family: var(--mono);
  }
  .metric-label { font-size: 12px; color: var(--text2); font-weight: 500; }

  /* SECTION HEADER */
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 20px 12px;
  }
  .section-title { font-size: 20px; font-weight: 700; letter-spacing: -0.3px; }
  .section-sub { font-size: 12px; color: var(--text2); font-weight: 500; cursor: pointer; }

  /* WORKOUT ITEM */
  .workout-item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 20px;
    cursor: pointer;
    transition: background 0.15s;
    border-radius: 12px;
    margin: 0 12px;
  }
  .workout-item:hover { background: var(--surface); }
  .workout-dot {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    flex-shrink: 0;
  }

  /* CHART */
  .recharts-cartesian-grid line { stroke: rgba(255,255,255,0.05) !important; }
  .recharts-tooltip-wrapper { z-index: 10; }

  /* PROGRESS BAR */
  .prog-bar {
    height: 4px;
    background: var(--border);
    border-radius: 2px;
    overflow: hidden;
  }
  .prog-fill {
    height: 100%;
    border-radius: 2px;
    background: linear-gradient(90deg, var(--accent), var(--accent2));
    transition: width 0.6s ease;
  }

  /* MODAL */
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(8px);
    z-index: 200;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    animation: fadeIn 0.2s ease;
  }
  .modal {
    background: #12121e;
    border: 1px solid var(--border);
    border-radius: 28px 28px 0 0;
    width: 100%;
    max-width: 430px;
    max-height: 85vh;
    overflow-y: auto;
    padding: 8px 20px 40px;
    animation: slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1);
    scrollbar-width: none;
  }
  .modal::-webkit-scrollbar { display: none; }
  .modal-handle {
    width: 40px;
    height: 4px;
    background: var(--border2);
    border-radius: 2px;
    margin: 12px auto 20px;
  }

  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
  @keyframes pop { 0%,100% { transform: scale(1); } 50% { transform: scale(1.05); } }
  .pop { animation: pop 0.4s ease; }

  /* TOAST */
  .toast {
    position: fixed;
    top: 60px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--green);
    color: #000;
    padding: 12px 24px;
    border-radius: 20px;
    font-size: 14px;
    font-weight: 600;
    z-index: 999;
    animation: toastIn 0.3s ease, toastOut 0.3s ease 1.7s forwards;
    white-space: nowrap;
  }
  @keyframes toastIn { from { opacity:0; transform: translateX(-50%) translateY(-12px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }
  @keyframes toastOut { to { opacity:0; transform: translateX(-50%) translateY(-12px); } }

  /* HERO */
  .hero-grad {
    background: linear-gradient(160deg, rgba(108,99,255,0.18) 0%, rgba(155,93,229,0.1) 50%, transparent 80%);
    border-radius: 0 0 28px 28px;
    padding: 56px 20px 24px;
    margin-bottom: 4px;
  }

  /* PILL SELECTOR */
  .pill-row { display: flex; gap: 8px; overflow-x: auto; padding: 0 20px 4px; scrollbar-width: none; }
  .pill-row::-webkit-scrollbar { display: none; }
  .pill {
    padding: 8px 16px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text2);
    transition: all 0.2s;
    flex-shrink: 0;
  }
  .pill.active {
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    border-color: transparent;
    color: #fff;
  }

  /* EXERCISE ROW */
  .ex-row {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .set-row {
    display: grid;
    grid-template-columns: 28px 1fr 1fr 32px;
    gap: 8px;
    align-items: center;
  }
  .set-num { font-size: 12px; color: var(--text3); font-weight: 600; font-family: var(--mono); text-align: center; }

  /* PR BADGE */
  .pr-crown {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: linear-gradient(135deg, #ffd166, #ff9f43);
    color: #000;
    border-radius: 6px;
    padding: 2px 7px;
    font-size: 11px;
    font-weight: 700;
  }

  /* CHART TOOLTIP */
  .custom-tooltip {
    background: #1a1a2e;
    border: 1px solid var(--border2);
    border-radius: 10px;
    padding: 8px 12px;
    font-size: 12px;
  }
`;

// ── ICONS ─────────────────────────────────────────────────────────────────────
const I = {
  home: "⊞", log: "✚", progress: "↗", settings: "◎",
  chest: "💪", back: "🏋️", legs: "🦵", shoulders: "🔝", arms: "💪", core: "⚡",
  check: "✓", trash: "✕", plus: "+", star: "★",
};
const MG_EMOJI = { Chest: "💪", Back: "🏋️", Legs: "🦵", Shoulders: "🔝", Arms: "💪", Core: "⚡" };
const MG_COLOR = {
  Chest: "rgba(108,99,255,0.2)", Back: "rgba(0,214,143,0.15)",
  Legs: "rgba(255,93,138,0.15)", Shoulders: "rgba(79,195,247,0.15)",
  Arms: "rgba(255,209,102,0.15)", Core: "rgba(155,93,229,0.15)"
};

// ── CUSTOM TOOLTIP ─────────────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div style={{ color: "var(--text2)", marginBottom: 2 }}>{fmt(label)}</div>
      <div style={{ fontFamily: "var(--mono)", fontWeight: 600 }}>{payload[0].value} kg</div>
    </div>
  );
}

// ── HOME ──────────────────────────────────────────────────────────────────────
function Home({ workouts, setTab, setLogDate }) {
  const recent = [...workouts].sort((a, b) => new Date(b.date) - new Date(a.date));
  const thisWeek = recent.filter(w => {
    const d = new Date(w.date);
    const now = new Date();
    const diff = (now - d) / 86400000;
    return diff <= 7;
  });

  const totalSets = thisWeek.reduce((s, w) => s + w.exercises.reduce((ss, e) => ss + e.sets.length, 0), 0);
  const totalVol = thisWeek.reduce((s, w) => s + w.exercises.reduce((ss, e) => ss + vol(e.sets), 0), 0);

  // Volume chart last 30 days
  const last30 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const w = workouts.find(x => x.date === key);
    return {
      date: key,
      vol: w ? w.exercises.reduce((s, e) => s + vol(e.sets), 0) : 0
    };
  });

  return (
    <div>
      <div className="hero-grad">
        <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 6, fontWeight: 500 }}>
          {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.5px", lineHeight: 1.2 }}>
          Bonne séance,<br />
          <span style={{ background: "linear-gradient(135deg, #a89dff, var(--accent2))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>Athlète</span> 💪
        </div>
        <div style={{ marginTop: 20 }}>
          <button className="btn-primary" style={{ maxWidth: 220 }} onClick={() => { setLogDate(new Date().toISOString().slice(0, 10)); setTab("log"); }}>
            + Nouvelle séance
          </button>
        </div>
      </div>

      {/* Weekly stats */}
      <div style={{ padding: "0 20px", marginBottom: 4 }}>
        <div className="metric-row">
          <div className="metric-box">
            <div className="metric-value">{thisWeek.length}</div>
            <div className="metric-label">Séances cette semaine</div>
            <div className="prog-bar" style={{ marginTop: 4 }}>
              <div className="prog-fill" style={{ width: `${Math.min(thisWeek.length / 5 * 100, 100)}%` }} />
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{totalSets}</div>
            <div className="metric-label">Séries totales</div>
            <div className="prog-bar" style={{ marginTop: 4 }}>
              <div className="prog-fill" style={{ width: `${Math.min(totalSets / 40 * 100, 100)}%` }} />
            </div>
          </div>
        </div>
        <div className="metric-row" style={{ marginTop: 12 }}>
          <div className="metric-box">
            <div className="metric-value">{(totalVol / 1000).toFixed(1)}<span style={{ fontSize: 14, fontWeight: 400, WebkitTextFillColor: "var(--text2)" }}>t</span></div>
            <div className="metric-label">Volume soulevé</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{workouts.length}</div>
            <div className="metric-label">Séances totales</div>
          </div>
        </div>
      </div>

      {/* Mini chart */}
      <div className="section-header">
        <div className="section-title">Volume (7 jours)</div>
      </div>
      <div style={{ padding: "0 12px 4px" }}>
        <div className="card" style={{ padding: "16px 8px 8px" }}>
          <ResponsiveContainer width="100%" height={100}>
            <AreaChart data={last30} margin={{ top: 4, right: 4, left: -30, bottom: 0 }}>
              <defs>
                <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6c63ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tickFormatter={fmtShort} tick={{ fontSize: 9, fill: "var(--text3)" }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip content={<ChartTip />} />
              <Area type="monotone" dataKey="vol" stroke="#6c63ff" strokeWidth={2} fill="url(#volGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent workouts */}
      <div className="section-header" style={{ paddingTop: 20 }}>
        <div className="section-title">Récentes</div>
        <div className="section-sub" onClick={() => setTab("progress")}>Voir tout →</div>
      </div>
      {recent.slice(0, 4).map((w) => {
        const muscles = [...new Set(w.exercises.map(e => e.muscle))];
        const totalS = w.exercises.reduce((s, e) => s + e.sets.length, 0);
        return (
          <div className="workout-item" key={w.id}>
            <div className="workout-dot" style={{ background: MG_COLOR[muscles[0]] || "var(--surface2)" }}>
              {MG_EMOJI[muscles[0]] || "🏋️"}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{muscles.join(" · ")}</div>
              <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 2 }}>{fmt(w.date)} · {w.exercises.length} exercices · {totalS} séries</div>
            </div>
            <span className="badge badge-purple">{totalS}s</span>
          </div>
        );
      })}
    </div>
  );
}

// ── LOG WORKOUT ───────────────────────────────────────────────────────────────
function LogWorkout({ addWorkout, workouts, initDate }) {
  const [date, setDate] = useState(initDate || new Date().toISOString().slice(0, 10));
  const [exercises, setExercises] = useState([]);
  const [notes, setNotes] = useState("");
  const [showExPicker, setShowExPicker] = useState(false);
  const [selectedMG, setSelectedMG] = useState("Chest");
  const [toast, setToast] = useState(false);
  const [saved, setSaved] = useState(false);

  const addExercise = (muscle, name) => {
    // Suggest previous sets
    const prev = workouts.flatMap(w => w.exercises).filter(e => e.name === name);
    const prevSets = prev.length ? [...prev[prev.length - 1].sets.map(s => ({ ...s }))] : [{ reps: 8, weight: 0 }];
    setExercises(ex => [...ex, { muscle, name, sets: prevSets, id: Date.now() }]);
    setShowExPicker(false);
  };

  const updateSet = (exIdx, setIdx, field, val) => {
    setExercises(ex => ex.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: e.sets.map((s, j) => j !== setIdx ? s : { ...s, [field]: parseFloat(val) || 0 })
    }));
  };

  const addSet = (exIdx) => {
    setExercises(ex => ex.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: [...e.sets, { ...e.sets[e.sets.length - 1] }]
    }));
  };

  const removeSet = (exIdx, setIdx) => {
    setExercises(ex => ex.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: e.sets.filter((_, j) => j !== setIdx)
    }));
  };

  const removeEx = (exIdx) => setExercises(ex => ex.filter((_, i) => i !== exIdx));

  const save = () => {
    if (!exercises.length) return;
    addWorkout({ date, exercises, notes });
    setToast(true);
    setSaved(true);
    setTimeout(() => setToast(false), 2000);
    setExercises([]);
    setNotes("");
  };

  return (
    <div>
      {toast && <div className="toast">✓ Séance enregistrée !</div>}

      <div style={{ padding: "56px 20px 20px" }}>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.5px", marginBottom: 20 }}>
          Logger une séance
        </div>

        {/* Date */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text2)", fontWeight: 600, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Date</label>
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        {/* Exercises */}
        {exercises.map((ex, ei) => (
          <div key={ex.id} style={{ marginBottom: 12 }}>
            <div className="ex-row">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{ex.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{ex.muscle}</div>
                </div>
                <button className="btn-icon" style={{ borderColor: "rgba(255,92,138,0.3)", color: "var(--red)" }} onClick={() => removeEx(ei)}>✕</button>
              </div>

              {/* Set headers */}
              <div className="set-row" style={{ marginBottom: 2 }}>
                <div className="set-num">#</div>
                <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 600, textAlign: "center", textTransform: "uppercase" }}>Rép</div>
                <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 600, textAlign: "center", textTransform: "uppercase" }}>Kg</div>
                <div />
              </div>

              {ex.sets.map((s, si) => (
                <div className="set-row" key={si}>
                  <div className="set-num">{si + 1}</div>
                  <input className="input-num" type="number" value={s.reps} min="1" max="100"
                    onChange={e => updateSet(ei, si, "reps", e.target.value)} />
                  <input className="input-num" type="number" value={s.weight} min="0" step="0.5"
                    onChange={e => updateSet(ei, si, "weight", e.target.value)} />
                  <button style={{ background: "none", border: "none", color: "var(--text3)", fontSize: 16, cursor: "pointer", padding: 4 }}
                    onClick={() => removeSet(ei, si)}>✕</button>
                </div>
              ))}

              <button className="btn-ghost" style={{ marginTop: 4, fontSize: 13 }} onClick={() => addSet(ei)}>
                + Ajouter une série
              </button>
            </div>
          </div>
        ))}

        {/* Add exercise */}
        <button className="btn-ghost" style={{ width: "100%", marginBottom: 16, borderStyle: "dashed", borderColor: "var(--accent)", color: "var(--accent)" }}
          onClick={() => setShowExPicker(true)}>
          + Ajouter un exercice
        </button>

        {/* Notes */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: "var(--text2)", fontWeight: 600, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Notes</label>
          <textarea className="input" value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="Comment s'est passée la séance ?" rows={2}
            style={{ resize: "none", lineHeight: 1.5 }} />
        </div>

        <button className="btn-primary" onClick={save} disabled={!exercises.length}
          style={{ opacity: exercises.length ? 1 : 0.4 }}>
          Enregistrer la séance
        </button>
      </div>

      {/* Exercise picker modal */}
      {showExPicker && (
        <div className="modal-overlay" onClick={() => setShowExPicker(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-handle" />
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Choisir un exercice</div>

            <div className="pill-row" style={{ padding: "0 0 12px" }}>
              {Object.keys(MUSCLE_GROUPS).map(mg => (
                <button key={mg} className={`pill ${selectedMG === mg ? "active" : ""}`} onClick={() => setSelectedMG(mg)}>
                  {MG_EMOJI[mg]} {mg}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {MUSCLE_GROUPS[selectedMG].map(ex => (
                <button key={ex} className="btn-ghost" style={{ textAlign: "left", justifyContent: "flex-start" }}
                  onClick={() => addExercise(selectedMG, ex)}>
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── PROGRESS ──────────────────────────────────────────────────────────────────
function Progress({ workouts }) {
  const [mg, setMg] = useState("Chest");
  const [ex, setEx] = useState("Bench Press");
  const [view, setView] = useState("chart"); // chart | table

  const exercises = Object.keys(MUSCLE_GROUPS).reduce((a, g) => {
    MUSCLE_GROUPS[g].forEach(e => a.push({ group: g, name: e }));
    return a;
  }, []);

  // Filter data
  const mgExercises = MUSCLE_GROUPS[mg];
  useEffect(() => { setEx(mgExercises[0]); }, [mg]);

  const exData = workouts
    .filter(w => w.exercises.some(e => e.name === ex))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(w => {
      const e = w.exercises.find(x => x.name === ex);
      const best = maxW(e.sets);
      const bestSet = e.sets.reduce((b, s) => s.weight > b.weight ? s : b, e.sets[0]);
      return {
        date: w.date,
        weight: best,
        oneRM: est1RM(bestSet.weight, bestSet.reps),
        volume: vol(e.sets),
        sets: e.sets,
      };
    });

  const pr = exData.length ? Math.max(...exData.map(d => d.weight)) : 0;
  const prRM = exData.length ? Math.max(...exData.map(d => d.oneRM)) : 0;
  const avgVol = exData.length ? Math.round(exData.reduce((s, d) => s + d.volume, 0) / exData.length) : 0;

  return (
    <div>
      <div style={{ padding: "56px 20px 0" }}>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.5px", marginBottom: 16 }}>
          Progression
        </div>
      </div>

      {/* Muscle group pills */}
      <div className="pill-row" style={{ marginBottom: 16 }}>
        {Object.keys(MUSCLE_GROUPS).map(g => (
          <button key={g} className={`pill ${mg === g ? "active" : ""}`} onClick={() => setMg(g)}>
            {MG_EMOJI[g]} {g}
          </button>
        ))}
      </div>

      {/* Exercise select */}
      <div style={{ padding: "0 20px", marginBottom: 16 }}>
        <select className="input" value={ex} onChange={e => setEx(e.target.value)}>
          {MUSCLE_GROUPS[mg].map(e => <option key={e}>{e}</option>)}
        </select>
      </div>

      {/* Metrics */}
      <div style={{ padding: "0 20px", marginBottom: 16 }}>
        <div className="metric-row">
          <div className="metric-box">
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div className="metric-value">{pr}</div>
              <span style={{ fontSize: 13, color: "var(--text2)" }}>kg</span>
            </div>
            <div className="metric-label">Record personnel</div>
          </div>
          <div className="metric-box">
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div className="metric-value">{prRM}</div>
              <span style={{ fontSize: 13, color: "var(--text2)" }}>kg</span>
            </div>
            <div className="metric-label">1RM estimé</div>
          </div>
        </div>
        <div className="metric-row" style={{ marginTop: 12 }}>
          <div className="metric-box">
            <div className="metric-value">{exData.length}</div>
            <div className="metric-label">Sessions</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{avgVol}</div>
            <div className="metric-label">Volume moyen</div>
          </div>
        </div>
      </div>

      {/* View toggle */}
      <div style={{ padding: "0 20px", marginBottom: 12, display: "flex", gap: 8 }}>
        <button className={`pill ${view === "chart" ? "active" : ""}`} onClick={() => setView("chart")}>📈 Graphique</button>
        <button className={`pill ${view === "table" ? "active" : ""}`} onClick={() => setView("table")}>📋 Tableau</button>
      </div>

      {/* Chart */}
      {view === "chart" && (
        <div style={{ padding: "0 12px" }}>
          <div className="card" style={{ padding: "16px 8px 8px" }}>
            <div style={{ padding: "0 12px 12px", fontSize: 13, fontWeight: 600, color: "var(--text2)" }}>
              Poids max par séance — {ex}
            </div>
            {exData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={exData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9b5de5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#9b5de5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tickFormatter={fmtShort} tick={{ fontSize: 9, fill: "var(--text3)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "var(--text3)" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTip />} />
                  <Area type="monotone" dataKey="weight" stroke="#9b5de5" strokeWidth={2.5} fill="url(#wGrad)" dot={{ r: 4, fill: "#9b5de5", strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 160, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text3)", fontSize: 14 }}>
                Aucune donnée pour cet exercice
              </div>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      {view === "table" && (
        <div style={{ padding: "0 20px" }}>
          {exData.length === 0 && (
            <div style={{ textAlign: "center", color: "var(--text3)", padding: 32, fontSize: 14 }}>
              Aucune donnée pour cet exercice
            </div>
          )}
          {[...exData].reverse().map((d, i) => (
            <div key={i} className="card" style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{fmt(d.date)}</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{d.sets.length} séries · Vol: {d.volume}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  {d.weight === pr && exData.length > 0 && <div className="pr-crown">👑 PR</div>}
                  <div style={{ fontFamily: "var(--mono)", fontWeight: 700, fontSize: 18, marginTop: 2 }}>{d.weight}kg</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                {d.sets.map((s, j) => (
                  <div key={j} style={{ background: "var(--surface)", borderRadius: 8, padding: "8px", textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 14, fontWeight: 600 }}>{s.weight}×{s.reps}</div>
                    <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>Série {j + 1}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── SETTINGS ──────────────────────────────────────────────────────────────────
function Settings({ workouts }) {
  const total = workouts.reduce((s, w) => s + w.exercises.reduce((ss, e) => ss + e.sets.length, 0), 0);
  const totalVol = workouts.reduce((s, w) => s + w.exercises.reduce((ss, e) => ss + vol(e.sets), 0), 0);

  const rows = [
    { label: "Séances totales", val: workouts.length, icon: "🏋️" },
    { label: "Séries totales", val: total, icon: "📊" },
    { label: "Volume total (kg)", val: totalVol.toLocaleString(), icon: "⚖️" },
    { label: "Groupes musculaires", val: Object.keys(MUSCLE_GROUPS).length, icon: "💪" },
  ];

  return (
    <div style={{ padding: "56px 20px 20px" }}>
      <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.5px", marginBottom: 24 }}>
        Profil & Stats
      </div>

      {/* Avatar */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28 }}>
        <div style={{ width: 64, height: 64, borderRadius: 20, background: "linear-gradient(135deg, var(--accent), var(--accent2))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>
          🏋️
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>Mon Profil</div>
          <span className="badge badge-green" style={{ marginTop: 4 }}>● Actif</span>
        </div>
      </div>

      {/* Stats */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 12 }}>Statistiques globales</div>
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          {rows.map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderBottom: i < rows.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontSize: 22 }}>{r.icon}</div>
              <div style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{r.label}</div>
              <div style={{ fontFamily: "var(--mono)", fontWeight: 700, fontSize: 16 }}>{r.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Settings rows */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 12 }}>Préférences</div>
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          {[
            { label: "Unités", val: "Kilogrammes (kg)", icon: "⚖️" },
            { label: "Langue", val: "Français", icon: "🌍" },
            { label: "Thème", val: "Sombre", icon: "🌙" },
          ].map((r, i, arr) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontSize: 20 }}>{r.icon}</div>
              <div style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{r.label}</div>
              <div style={{ fontSize: 13, color: "var(--text2)" }}>{r.val}</div>
              <div style={{ color: "var(--text3)", fontSize: 16 }}>›</div>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="card" style={{ textAlign: "center", padding: 20 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🏋️‍♂️</div>
        <div style={{ fontWeight: 700, fontSize: 16 }}>FitTrack Pro</div>
        <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 4 }}>Version 1.0.0 · By Claude</div>
        <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 8, lineHeight: 1.6 }}>
          Suivez vos performances, visualisez vos progrès, dépassez vos limites.
        </div>
      </div>
    </div>
  );
}

// ── APP ────────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("home");
  const [logDate, setLogDate] = useState(null);
  const { workouts, addWorkout } = useWorkouts();

  const tabs = [
    { id: "home", icon: "⊞", label: "Accueil" },
    { id: "log", icon: "✚", label: "Logger" },
    { id: "progress", icon: "📈", label: "Progrès" },
    { id: "settings", icon: "◉", label: "Profil" },
  ];

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <div className="scroll-area">
          {tab === "home" && <Home workouts={workouts} setTab={setTab} setLogDate={setLogDate} />}
          {tab === "log" && <LogWorkout addWorkout={addWorkout} workouts={workouts} initDate={logDate} />}
          {tab === "progress" && <Progress workouts={workouts} />}
          {tab === "settings" && <Settings workouts={workouts} />}
        </div>

        <nav className="tab-bar">
          {tabs.map(t => (
            <button key={t.id} className={`tab-item ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
              <span className="tab-icon">{t.icon}</span>
              <span className="tab-label">{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
