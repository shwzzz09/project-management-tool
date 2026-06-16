// ============================================================
// App.jsx — Full Project Management Tool (single-file React)
// Design: Dark cosmic theme — deep navy/slate base, vivid
// violet/cyan accents, Syne display + Inter body, glassy cards
// Signature element: animated constellation background canvas
// ============================================================
import { useState, useEffect, useRef, useCallback } from "react";

const API = "http://localhost:5001/api";

// ─── Token helpers ─────────────────────────────────────────
const getToken = () => localStorage.getItem("pm_token");
const setToken = (t) => localStorage.setItem("pm_token", t);
const clearToken = () => localStorage.removeItem("pm_token");

const apiFetch = async (path, options = {}) => {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
};

// ─── Priority & Status config ──────────────────────────────
const PRIORITIES = {
  low:    { label: "Low",    color: "#22d3ee", bg: "rgba(34,211,238,0.12)" },
  medium: { label: "Medium", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  high:   { label: "High",   color: "#f43f5e", bg: "rgba(244,63,94,0.12)"  },
};
const STATUSES = {
  todo:       { label: "To Do",      color: "#94a3b8", icon: "○" },
  inprogress: { label: "In Progress",color: "#818cf8", icon: "◑" },
  done:       { label: "Done",       color: "#34d399", icon: "●" },
};
const PROJECT_COLORS = ["#6366f1","#ec4899","#f59e0b","#22d3ee","#34d399","#f43f5e","#a78bfa","#fb923c"];

// ─── Confetti Particle ─────────────────────────────────────
const ConfettiCanvas = ({ active, onDone }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = Array.from({ length: 160 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      r: Math.random() * 8 + 4,
      d: Math.random() * 160,
      color: `hsl(${Math.random() * 360},90%,65%)`,
      tilt: Math.random() * 10 - 10,
      tiltAngle: 0,
      tiltSpeed: Math.random() * 0.1 + 0.05,
    }));
    let frame;
    let elapsed = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      elapsed++;
      particles.forEach((p) => {
        p.tiltAngle += p.tiltSpeed;
        p.y += (Math.cos(p.d) + 3 + p.r / 2) * 0.8;
        p.x += Math.sin(elapsed * 0.01 + p.d);
        p.tilt = Math.sin(p.tiltAngle) * 12;
        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 4, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 4);
        ctx.stroke();
      });
      if (elapsed < 200) frame = requestAnimationFrame(draw);
      else { ctx.clearRect(0, 0, canvas.width, canvas.height); onDone(); }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={ref}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999 }}
    />
  );
};

// ─── Constellation Background ──────────────────────────────
const ConstellationBg = () => {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const stars = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      alpha: Math.random(),
    }));
    let frame;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.forEach((s) => {
        s.x = (s.x + s.vx + canvas.width) % canvas.width;
        s.y = (s.y + s.vy + canvas.height) % canvas.height;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(148,163,184,${0.3 + s.alpha * 0.5})`;
        ctx.fill();
      });
      // draw lines between close stars
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(stars[i].x, stars[i].y);
            ctx.lineTo(stars[j].x, stars[j].y);
            ctx.strokeStyle = `rgba(99,102,241,${0.12 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, []);
  return (
    <canvas
      ref={ref}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}
    />
  );
};

// ─── Toast ─────────────────────────────────────────────────
const Toast = ({ msg, type, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [msg]);
  if (!msg) return null;
  return (
    <div
      style={{
        position: "fixed", bottom: 28, right: 28, zIndex: 9998,
        background: type === "error" ? "rgba(244,63,94,0.95)" : "rgba(52,211,153,0.95)",
        color: "#fff", padding: "14px 22px", borderRadius: 14,
        fontSize: 14, fontWeight: 600, maxWidth: 340,
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        animation: "slideUp 0.3s cubic-bezier(.22,1,.36,1)",
        backdropFilter: "blur(12px)",
      }}
    >
      {type === "error" ? "⚠ " : "✓ "}{msg}
    </div>
  );
};

// ─── Modal ─────────────────────────────────────────────────
const Modal = ({ title, children, onClose }) => (
  <div
    style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(7,10,20,0.75)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      animation: "fadeIn 0.2s ease",
    }}
    onClick={(e) => e.target === e.currentTarget && onClose()}
  >
    <div
      style={{
        background: "linear-gradient(145deg, rgba(15,18,35,0.98), rgba(20,24,48,0.98))",
        border: "1px solid rgba(99,102,241,0.25)",
        borderRadius: 20, padding: 32, width: "100%", maxWidth: 480,
        boxShadow: "0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)",
        animation: "scaleIn 0.25s cubic-bezier(.22,1,.36,1)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Syne', sans-serif" }}>{title}</h2>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", fontSize: 22, cursor: "pointer", lineHeight: 1 }}>×</button>
      </div>
      {children}
    </div>
  </div>
);

// ─── Input & Button helpers ────────────────────────────────
const Input = ({ label, ...props }) => (
  <div style={{ marginBottom: 16 }}>
    {label && <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 6, letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</label>}
    <input
      {...props}
      style={{
        width: "100%", boxSizing: "border-box",
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 10, padding: "11px 14px",
        color: "#e2e8f0", fontSize: 14, outline: "none",
        transition: "border-color 0.2s",
        fontFamily: "inherit",
        ...props.style,
      }}
      onFocus={(e) => { e.target.style.borderColor = "rgba(99,102,241,0.7)"; if(props.onFocus) props.onFocus(e); }}
      onBlur={(e)  => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; if(props.onBlur) props.onBlur(e); }}
    />
  </div>
);

const Textarea = ({ label, ...props }) => (
  <div style={{ marginBottom: 16 }}>
    {label && <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 6, letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</label>}
    <textarea
      {...props}
      rows={3}
      style={{
        width: "100%", boxSizing: "border-box", resize: "vertical",
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 10, padding: "11px 14px",
        color: "#e2e8f0", fontSize: 14, outline: "none",
        transition: "border-color 0.2s", fontFamily: "inherit",
        ...props.style,
      }}
      onFocus={(e) => { e.target.style.borderColor = "rgba(99,102,241,0.7)"; }}
      onBlur={(e)  => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
    />
  </div>
);

const Select = ({ label, children, ...props }) => (
  <div style={{ marginBottom: 16 }}>
    {label && <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 6, letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</label>}
    <select
      {...props}
      style={{
        width: "100%", background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 10, padding: "11px 14px",
        color: "#e2e8f0", fontSize: 14, outline: "none",
        cursor: "pointer", fontFamily: "inherit",
        ...props.style,
      }}
    >
      {children}
    </select>
  </div>
);

const Btn = ({ children, variant = "primary", loading, ...props }) => {
  const styles = {
    primary: { background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "#fff", border: "none" },
    ghost:   { background: "rgba(255,255,255,0.05)", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.08)" },
    danger:  { background: "rgba(244,63,94,0.15)",  color: "#f43f5e", border: "1px solid rgba(244,63,94,0.3)" },
  };
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      style={{
        padding: "11px 22px", borderRadius: 10, fontSize: 14, fontWeight: 600,
        cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit",
        ...styles[variant],
        ...(loading ? { opacity: 0.6 } : {}),
        ...props.style,
      }}
    >
      {loading ? "…" : children}
    </button>
  );
};

// ─── Reward Popup ──────────────────────────────────────────
const RewardPopup = ({ points, onClose }) => (
  <div
    style={{
      position: "fixed", inset: 0, zIndex: 5000,
      display: "flex", alignItems: "center", justifyContent: "center",
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        background: "linear-gradient(145deg, rgba(15,18,35,0.98), rgba(25,30,60,0.98))",
        border: "1px solid rgba(99,102,241,0.4)",
        borderRadius: 24, padding: "40px 48px", textAlign: "center",
        boxShadow: "0 0 60px rgba(99,102,241,0.3), 0 24px 80px rgba(0,0,0,0.6)",
        animation: "popIn 0.5s cubic-bezier(.22,1,.36,1)",
        pointerEvents: "all",
        maxWidth: 340,
      }}
    >
      <div style={{ fontSize: 64, marginBottom: 12, animation: "spin 0.6s ease" }}>🏆</div>
      <h2 style={{ color: "#fbbf24", fontFamily: "'Syne', sans-serif", fontSize: 26, margin: "0 0 8px" }}>
        Task Complete!
      </h2>
      <p style={{ color: "#94a3b8", fontSize: 15, margin: "0 0 16px" }}>
        Outstanding work — keep the momentum going!
      </p>
      <div
        style={{
          display: "inline-block",
          background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
          borderRadius: 40, padding: "8px 24px", marginBottom: 24,
          fontSize: 18, fontWeight: 800, color: "#fff",
        }}
      >
        +{points} pts ✨
      </div>
      <br />
      <Btn onClick={onClose}>Continue</Btn>
    </div>
  </div>
);

// ─── Progress Bar ──────────────────────────────────────────
const ProgressBar = ({ value, color = "#6366f1" }) => (
  <div style={{ height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 6, overflow: "hidden" }}>
    <div
      style={{
        height: "100%", width: `${value}%`, borderRadius: 6,
        background: `linear-gradient(90deg, ${color}, ${color}cc)`,
        transition: "width 0.8s cubic-bezier(.22,1,.36,1)",
        boxShadow: `0 0 8px ${color}66`,
      }}
    />
  </div>
);

// ─── Auth Screen ───────────────────────────────────────────
const AuthScreen = ({ onLogin }) => {
  const [mode, setMode] = useState("login"); // login | register
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const body = mode === "login"
        ? { email: form.email, password: form.password }
        : form;
      const data = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(body) });
      setToken(data.token);
      onLogin(data.user);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, position: "relative", zIndex: 10 }}>
      <div
        style={{
          width: "100%", maxWidth: 420,
          background: "linear-gradient(145deg, rgba(15,18,35,0.97), rgba(20,24,50,0.97))",
          border: "1px solid rgba(99,102,241,0.2)",
          borderRadius: 24, padding: 40,
          boxShadow: "0 24px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03)",
          animation: "scaleIn 0.4s cubic-bezier(.22,1,.36,1)",
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>🚀</div>
          <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: 28, fontWeight: 800, margin: 0, color: "#e2e8f0" }}>
            Project<span style={{ color: "#818cf8" }}>Orbit</span>
          </h1>
          <p style={{ color: "#64748b", fontSize: 14, marginTop: 6, marginBottom: 0 }}>
            {mode === "login" ? "Sign in to your workspace" : "Create your workspace"}
          </p>
        </div>

        <form onSubmit={submit}>
          {mode === "register" && (
            <Input label="Full Name" placeholder="Jane Smith" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          )}
          <Input label="Email" type="email" placeholder="you@example.com" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label="Password" type="password" placeholder="••••••••" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          {error && <p style={{ color: "#f43f5e", fontSize: 13, marginTop: -8, marginBottom: 12 }}>{error}</p>}
          <Btn type="submit" loading={loading} style={{ width: "100%", padding: "13px", marginTop: 4, fontSize: 15 }}>
            {mode === "login" ? "Sign In" : "Create Account"}
          </Btn>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "#64748b" }}>
          {mode === "login" ? "New here? " : "Already have an account? "}
          <span
            style={{ color: "#818cf8", cursor: "pointer", fontWeight: 600 }}
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </span>
        </p>
      </div>
    </div>
  );
};

// ─── Task Card ─────────────────────────────────────────────
const TaskCard = ({ task, onStatusChange, onDelete, onEdit, projectColor }) => {
  const [hovered, setHovered] = useState(false);
  const s = STATUSES[task.status];
  const p = PRIORITIES[task.priority];
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered
          ? "rgba(255,255,255,0.055)"
          : "rgba(255,255,255,0.03)",
        border: "1px solid",
        borderColor: task.status === "done"
          ? "rgba(52,211,153,0.2)"
          : hovered ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.06)",
        borderRadius: 14, padding: "16px 18px",
        transition: "all 0.2s",
        transform: hovered ? "translateY(-2px)" : "none",
        boxShadow: hovered ? "0 8px 32px rgba(0,0,0,0.25)" : "none",
        cursor: "default",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            margin: "0 0 8px", fontSize: 14, fontWeight: 600, color: "#e2e8f0",
            textDecoration: task.status === "done" ? "line-through" : "none",
            opacity: task.status === "done" ? 0.6 : 1,
            wordBreak: "break-word",
          }}>{task.title}</p>
          {task.description && (
            <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>{task.description}</p>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {/* Priority badge */}
            <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 20, background: p.bg, color: p.color, letterSpacing: "0.04em" }}>
              {p.label}
            </span>
            {/* Assignee */}
            {task.assignee && (
              <span style={{ fontSize: 11, color: "#64748b" }}>👤 {task.assignee}</span>
            )}
            {/* Due date */}
            {task.dueDate && (
              <span style={{ fontSize: 11, color: isOverdue ? "#f43f5e" : "#64748b" }}>
                {isOverdue ? "⚠ " : "📅 "}
                {new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            )}
          </div>
        </div>
        {/* Actions */}
        <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
          <button onClick={() => onEdit(task)}
            style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 14, padding: 4, borderRadius: 6, transition: "color 0.2s" }}
            title="Edit"
          >✎</button>
          <button onClick={() => onDelete(task._id)}
            style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 14, padding: 4, borderRadius: 6, transition: "color 0.2s" }}
            title="Delete"
          >✕</button>
        </div>
      </div>

      {/* Status selector */}
      <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
        {Object.entries(STATUSES).map(([key, val]) => (
          <button
            key={key}
            onClick={() => onStatusChange(task._id, key)}
            style={{
              fontSize: 11, padding: "4px 11px", borderRadius: 20, cursor: "pointer",
              fontWeight: 600, fontFamily: "inherit", transition: "all 0.15s",
              background: task.status === key ? `${val.color}22` : "rgba(255,255,255,0.04)",
              color: task.status === key ? val.color : "#475569",
              border: task.status === key ? `1px solid ${val.color}55` : "1px solid rgba(255,255,255,0.06)",
            }}
          >
            {val.icon} {val.label}
          </button>
        ))}
      </div>
    </div>
  );
};

// ─── Project Card ──────────────────────────────────────────
const ProjectCard = ({ project, taskCount, doneCount, onClick, onDelete, onEdit }) => {
  const [hovered, setHovered] = useState(false);
  const pct = taskCount > 0 ? Math.round((doneCount / taskCount) * 100) : 0;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid",
        borderColor: hovered ? `${project.color}44` : "rgba(255,255,255,0.07)",
        borderRadius: 18, padding: 24, cursor: "pointer",
        transition: "all 0.25s",
        transform: hovered ? "translateY(-4px) scale(1.01)" : "none",
        boxShadow: hovered ? `0 12px 40px rgba(0,0,0,0.35), 0 0 0 1px ${project.color}22` : "none",
        position: "relative", overflow: "hidden",
      }}
    >
      {/* Color glow top-right */}
      <div style={{
        position: "absolute", top: -30, right: -30, width: 100, height: 100,
        background: `radial-gradient(circle, ${project.color}28, transparent 70%)`,
        pointerEvents: "none",
      }} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: project.color, boxShadow: `0 0 8px ${project.color}` }} />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Syne', sans-serif" }}>{project.name}</h3>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <button onClick={(e) => { e.stopPropagation(); onEdit(project); }}
            style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 14, padding: 4, borderRadius: 6 }}>✎</button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(project._id); }}
            style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 14, padding: 4, borderRadius: 6 }}>✕</button>
        </div>
      </div>

      {project.description && (
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b", lineHeight: 1.5 }}>{project.description}</p>
      )}

      {/* Task stats */}
      <div style={{ display: "flex", gap: 16, marginBottom: 14 }}>
        {[
          { label: "Total", value: taskCount, color: "#94a3b8" },
          { label: "Done", value: doneCount, color: "#34d399" },
          { label: "Left", value: taskCount - doneCount, color: "#818cf8" },
        ].map((s) => (
          <div key={s.label} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: s.color, fontFamily: "'Syne', sans-serif" }}>{s.value}</div>
            <div style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.05em" }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Progress</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: project.color }}>{pct}%</span>
      </div>
      <ProgressBar value={pct} color={project.color} />

      {pct === 100 && taskCount > 0 && (
        <div style={{ marginTop: 12, textAlign: "center", fontSize: 12, color: "#34d399", fontWeight: 700 }}>
          🎉 Project Complete!
        </div>
      )}

      <button
        onClick={onClick}
        style={{
          marginTop: 16, width: "100%", padding: "10px",
          background: `${project.color}15`,
          border: `1px solid ${project.color}33`,
          color: project.color, borderRadius: 10,
          fontSize: 13, fontWeight: 600, cursor: "pointer",
          fontFamily: "inherit", transition: "all 0.2s",
        }}
        onMouseEnter={(e) => { e.target.style.background = `${project.color}25`; }}
        onMouseLeave={(e) => { e.target.style.background = `${project.color}15`; }}
      >
        Open Project →
      </button>
    </div>
  );
};

// ─── Project Detail View ───────────────────────────────────
const ProjectDetail = ({ project, tasks, onBack, onAddTask, onStatusChange, onDeleteTask, onEditTask }) => {
  const columns = ["todo", "inprogress", "done"];
  const byStatus = (s) => tasks.filter((t) => t.status === s);
  const pct = tasks.length > 0 ? Math.round((byStatus("done").length / tasks.length) * 100) : 0;

  return (
    <div style={{ position: "relative", zIndex: 10 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28, flexWrap: "wrap" }}>
        <button
          onClick={onBack}
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#94a3b8", padding: "9px 16px", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" }}
        >← Back</button>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: project.color, boxShadow: `0 0 10px ${project.color}` }} />
            <h2 style={{ margin: 0, fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800, color: "#e2e8f0" }}>{project.name}</h2>
          </div>
          {project.description && <p style={{ margin: "4px 0 0 22px", fontSize: 13, color: "#64748b" }}>{project.description}</p>}
        </div>
        <Btn onClick={onAddTask} style={{ flexShrink: 0 }}>+ Add Task</Btn>
      </div>

      {/* Progress summary */}
      <div
        style={{
          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: 16, padding: "20px 24px", marginBottom: 28,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8" }}>
            {byStatus("done").length} of {tasks.length} tasks complete
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: project.color }}>{pct}%</span>
        </div>
        <ProgressBar value={pct} color={project.color} />
        <div style={{ display: "flex", gap: 20, marginTop: 14, flexWrap: "wrap" }}>
          {columns.map((s) => (
            <div key={s} style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: STATUSES[s].color }} />
              <span style={{ fontSize: 12, color: "#64748b" }}>{STATUSES[s].label}: <strong style={{ color: "#94a3b8" }}>{byStatus(s).length}</strong></span>
            </div>
          ))}
        </div>
      </div>

      {/* Kanban columns */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20 }}>
        {columns.map((col) => (
          <div key={col}>
            <div style={{
              display: "flex", alignItems: "center", gap: 8, marginBottom: 14,
              padding: "8px 14px",
              background: `${STATUSES[col].color}10`,
              border: `1px solid ${STATUSES[col].color}22`,
              borderRadius: 10,
            }}>
              <span style={{ fontSize: 14 }}>{STATUSES[col].icon}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: STATUSES[col].color, fontFamily: "'Syne', sans-serif" }}>{STATUSES[col].label}</span>
              <span style={{
                marginLeft: "auto", fontSize: 11, fontWeight: 700,
                background: `${STATUSES[col].color}20`, color: STATUSES[col].color,
                padding: "2px 8px", borderRadius: 20,
              }}>{byStatus(col).length}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {byStatus(col).length === 0 ? (
                <div style={{ textAlign: "center", padding: "32px 16px", border: "1px dashed rgba(255,255,255,0.07)", borderRadius: 12, color: "#334155", fontSize: 13 }}>
                  No tasks here
                </div>
              ) : byStatus(col).map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  projectColor={project.color}
                  onStatusChange={onStatusChange}
                  onDelete={onDeleteTask}
                  onEdit={onEditTask}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Main App ──────────────────────────────────────────────
export default function App() {
  const [user, setUser]           = useState(null);
  const [projects, setProjects]   = useState([]);
  const [taskMap, setTaskMap]     = useState({}); // projectId → tasks[]
  const [view, setView]           = useState("dashboard"); // dashboard | project
  const [activeProject, setActiveProject] = useState(null);
  const [loading, setLoading]     = useState(true);

  // Modals
  const [showNewProject, setShowNewProject]   = useState(false);
  const [showEditProject, setShowEditProject] = useState(null);
  const [showNewTask, setShowNewTask]         = useState(false);
  const [showEditTask, setShowEditTask]       = useState(null);

  // Reward / confetti
  const [reward, setReward]       = useState(null); // { points }
  const [confetti, setConfetti]   = useState(false);

  // Toast
  const [toast, setToast]         = useState({ msg: "", type: "ok" });
  const showToast = (msg, type = "ok") => setToast({ msg, type });

  // ── Bootstrap ────────────────────────────────────────────
  useEffect(() => {
    const token = getToken();
    if (!token) { setLoading(false); return; }
    apiFetch("/auth/me")
      .then((u) => { setUser(u); return apiFetch("/projects"); })
      .then(loadProjects)
      .catch(() => { clearToken(); setLoading(false); });
  }, []);

  const loadProjects = async (list) => {
    setProjects(list);
    const entries = await Promise.all(
      list.map(async (p) => {
        const tasks = await apiFetch(`/projects/${p._id}/tasks`);
        return [p._id, tasks];
      })
    );
    setTaskMap(Object.fromEntries(entries));
    setLoading(false);
  };

  const refreshProjects = async () => {
    const list = await apiFetch("/projects");
    await loadProjects(list);
  };

  // ── Auth ─────────────────────────────────────────────────
  const handleLogin = async (u) => {
    setUser(u);
    const list = await apiFetch("/projects");
    await loadProjects(list);
  };

  const logout = () => { clearToken(); setUser(null); setProjects([]); setTaskMap({}); setView("dashboard"); };

  // ── Projects ─────────────────────────────────────────────
  const createProject = async (data) => {
    const p = await apiFetch("/projects", { method: "POST", body: JSON.stringify(data) });
    setProjects((prev) => [p, ...prev]);
    setTaskMap((prev) => ({ ...prev, [p._id]: [] }));
    setShowNewProject(false);
    showToast("Project created!");
  };

  const updateProject = async (data) => {
    const p = await apiFetch(`/projects/${showEditProject._id}`, { method: "PUT", body: JSON.stringify(data) });
    setProjects((prev) => prev.map((x) => x._id === p._id ? p : x));
    if (activeProject?._id === p._id) setActiveProject(p);
    setShowEditProject(null);
    showToast("Project updated!");
  };

  const deleteProject = async (id) => {
    if (!confirm("Delete this project and all its tasks?")) return;
    await apiFetch(`/projects/${id}`, { method: "DELETE" });
    setProjects((prev) => prev.filter((p) => p._id !== id));
    setTaskMap((prev) => { const n = { ...prev }; delete n[id]; return n; });
    if (activeProject?._id === id) { setView("dashboard"); setActiveProject(null); }
    showToast("Project deleted!");
  };

  // ── Tasks ─────────────────────────────────────────────────
  const createTask = async (data) => {
    const task = await apiFetch(`/projects/${activeProject._id}/tasks`, {
      method: "POST", body: JSON.stringify(data),
    });
    setTaskMap((prev) => ({ ...prev, [activeProject._id]: [...(prev[activeProject._id] || []), task] }));
    setShowNewTask(false);
    showToast("Task added!");
  };

  const updateTask = async (data) => {
    const { task } = await apiFetch(`/tasks/${showEditTask._id}`, {
      method: "PUT", body: JSON.stringify(data),
    });
    setTaskMap((prev) => ({
      ...prev,
      [activeProject._id]: prev[activeProject._id].map((t) => t._id === task._id ? task : t),
    }));
    setShowEditTask(null);
    showToast("Task updated!");
  };

  const changeStatus = async (taskId, newStatus) => {
    const { task, pointsAwarded } = await apiFetch(`/tasks/${taskId}`, {
      method: "PUT", body: JSON.stringify({ status: newStatus }),
    });
    setTaskMap((prev) => ({
      ...prev,
      [activeProject._id]: prev[activeProject._id].map((t) => t._id === taskId ? task : t),
    }));
    if (pointsAwarded > 0) {
      setUser((u) => ({ ...u, points: (u.points || 0) + pointsAwarded }));
      setReward({ points: pointsAwarded });
      setConfetti(true);
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm("Delete this task?")) return;
    await apiFetch(`/tasks/${taskId}`, { method: "DELETE" });
    setTaskMap((prev) => ({
      ...prev,
      [activeProject._id]: prev[activeProject._id].filter((t) => t._id !== taskId),
    }));
    showToast("Task deleted!");
  };

  // ── Project form state ────────────────────────────────────
  const [projForm, setProjForm] = useState({ name: "", description: "", color: "#6366f1" });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", priority: "medium", assignee: "", dueDate: "" });

  const openNewProject = () => { setProjForm({ name: "", description: "", color: "#6366f1" }); setShowNewProject(true); };
  const openEditProject = (p) => { setProjForm({ name: p.name, description: p.description, color: p.color }); setShowEditProject(p); };
  const openEditTask = (t) => {
    setTaskForm({ title: t.title, description: t.description, priority: t.priority, assignee: t.assignee || "", dueDate: t.dueDate ? t.dueDate.split("T")[0] : "" });
    setShowEditTask(t);
  };
  const openNewTask = () => { setTaskForm({ title: "", description: "", priority: "medium", assignee: "", dueDate: "" }); setShowNewTask(true); };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b", fontSize: 16, position: "relative", zIndex: 10 }}>
      <span style={{ animation: "pulse 1.2s ease infinite" }}>Loading workspace…</span>
    </div>
  );

  if (!user) return (
    <>
      <ConstellationBg />
      <AuthScreen onLogin={handleLogin} />
    </>
  );

  const tasks = activeProject ? (taskMap[activeProject._id] || []) : [];

  return (
    <>
      {/* Global styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; background: #070a14; font-family: 'Inter', sans-serif; color: #e2e8f0; -webkit-font-smoothing: antialiased; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.3); border-radius: 6px; }
        select option { background: #0f1223; color: #e2e8f0; }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.94) } to { opacity: 1; transform: scale(1) } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.7) } to { opacity: 1; transform: scale(1) } }
        @keyframes spin { from { transform: rotate(-20deg) scale(0.8) } to { transform: rotate(0) scale(1) } }
        @keyframes pulse { 0%,100% { opacity: 0.5 } 50% { opacity: 1 } }
        @keyframes glow { 0%,100% { box-shadow: 0 0 8px rgba(99,102,241,0.3) } 50% { box-shadow: 0 0 20px rgba(99,102,241,0.6) } }
      `}</style>

      <ConstellationBg />
      <ConfettiCanvas active={confetti} onDone={() => setConfetti(false)} />
      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "" })} />

      {reward && (
        <RewardPopup
          points={reward.points}
          onClose={() => setReward(null)}
        />
      )}

      {/* ── Layout ───────────────────────────────────────── */}
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative", zIndex: 10 }}>
        {/* Nav */}
        <nav style={{
          padding: "0 28px", height: 62,
          background: "rgba(7,10,20,0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          position: "sticky", top: 0, zIndex: 200,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22 }}>🚀</span>
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: "#e2e8f0" }}>
              Project<span style={{ color: "#818cf8" }}>Orbit</span>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.2)",
              borderRadius: 20, padding: "5px 12px", animation: "glow 2s ease infinite",
            }}>
              <span style={{ fontSize: 14 }}>⭐</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#fbbf24" }}>{user.points || 0} pts</span>
            </div>
            <div style={{ fontSize: 13, color: "#64748b" }}>👤 {user.name}</div>
            <button onClick={logout} style={{ background: "none", border: "1px solid rgba(255,255,255,0.08)", color: "#64748b", padding: "6px 14px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>
              Sign out
            </button>
          </div>
        </nav>

        {/* Main content */}
        <main style={{ flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto", padding: "32px 24px" }}>
          {view === "dashboard" ? (
            <>
              {/* Dashboard header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
                <div>
                  <h1 style={{ margin: 0, fontFamily: "'Syne', sans-serif", fontSize: 32, fontWeight: 800, color: "#e2e8f0" }}>
                    Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"},&nbsp;
                    <span style={{ background: "linear-gradient(135deg, #818cf8, #e879f9)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                      {user.name.split(" ")[0]}
                    </span>
                    <span> 👋</span>
                  </h1>
                  <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 14 }}>
                    {projects.length} project{projects.length !== 1 ? "s" : ""} · {Object.values(taskMap).flat().length} total tasks
                  </p>
                </div>
                <Btn onClick={openNewProject} style={{ fontSize: 14, padding: "12px 24px" }}>
                  + New Project
                </Btn>
              </div>

              {/* Stats bar */}
              {projects.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 14, marginBottom: 32 }}>
                  {[
                    { label: "Projects",     value: projects.length,                                                        icon: "📁", color: "#818cf8" },
                    { label: "Total Tasks",  value: Object.values(taskMap).flat().length,                                    icon: "📋", color: "#22d3ee" },
                    { label: "Completed",    value: Object.values(taskMap).flat().filter((t) => t.status === "done").length, icon: "✅", color: "#34d399" },
                    { label: "In Progress",  value: Object.values(taskMap).flat().filter((t) => t.status === "inprogress").length, icon: "⚡", color: "#f59e0b" },
                  ].map((s) => (
                    <div key={s.label} style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      borderRadius: 14, padding: "16px 20px",
                    }}>
                      <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: s.color, fontFamily: "'Syne', sans-serif" }}>{s.value}</div>
                      <div style={{ fontSize: 12, color: "#475569", fontWeight: 600, marginTop: 2 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Projects grid */}
              {projects.length === 0 ? (
                <div style={{
                  textAlign: "center", padding: "80px 20px",
                  border: "1px dashed rgba(99,102,241,0.2)", borderRadius: 20,
                  animation: "fadeIn 0.5s ease",
                }}>
                  <div style={{ fontSize: 56, marginBottom: 16 }}>🪐</div>
                  <h2 style={{ fontFamily: "'Syne', sans-serif", color: "#475569", fontWeight: 700, fontSize: 22 }}>No projects yet</h2>
                  <p style={{ color: "#334155", marginBottom: 24 }}>Launch your first project to get started.</p>
                  <Btn onClick={openNewProject}>+ Create your first project</Btn>
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
                  {projects.map((p) => {
                    const ptasks = taskMap[p._id] || [];
                    return (
                      <ProjectCard
                        key={p._id}
                        project={p}
                        taskCount={ptasks.length}
                        doneCount={ptasks.filter((t) => t.status === "done").length}
                        onClick={() => { setActiveProject(p); setView("project"); }}
                        onDelete={deleteProject}
                        onEdit={openEditProject}
                      />
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <ProjectDetail
              project={activeProject}
              tasks={tasks}
              onBack={() => { setView("dashboard"); setActiveProject(null); }}
              onAddTask={openNewTask}
              onStatusChange={changeStatus}
              onDeleteTask={deleteTask}
              onEditTask={openEditTask}
            />
          )}
        </main>
      </div>

      {/* ── Modals ───────────────────────────────────────── */}
      {/* New Project */}
      {showNewProject && (
        <Modal title="New Project" onClose={() => setShowNewProject(false)}>
          <form onSubmit={(e) => { e.preventDefault(); createProject(projForm); }}>
            <Input label="Project Name" placeholder="e.g. Website Redesign" value={projForm.name}
              onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} required />
            <Textarea label="Description" placeholder="What's this project about?" value={projForm.description}
              onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} />
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 8, letterSpacing: "0.06em", textTransform: "uppercase" }}>Color</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {PROJECT_COLORS.map((c) => (
                  <div key={c} onClick={() => setProjForm({ ...projForm, color: c })}
                    style={{ width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer",
                      outline: projForm.color === c ? `3px solid ${c}` : "none",
                      outlineOffset: 3, transition: "outline 0.15s", boxShadow: `0 0 8px ${c}66` }} />
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" type="button" onClick={() => setShowNewProject(false)}>Cancel</Btn>
              <Btn type="submit">Create Project</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Project */}
      {showEditProject && (
        <Modal title="Edit Project" onClose={() => setShowEditProject(null)}>
          <form onSubmit={(e) => { e.preventDefault(); updateProject(projForm); }}>
            <Input label="Project Name" value={projForm.name}
              onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} required />
            <Textarea label="Description" value={projForm.description}
              onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} />
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 8, letterSpacing: "0.06em", textTransform: "uppercase" }}>Color</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {PROJECT_COLORS.map((c) => (
                  <div key={c} onClick={() => setProjForm({ ...projForm, color: c })}
                    style={{ width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer",
                      outline: projForm.color === c ? `3px solid ${c}` : "none",
                      outlineOffset: 3, transition: "outline 0.15s", boxShadow: `0 0 8px ${c}66` }} />
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" type="button" onClick={() => setShowEditProject(null)}>Cancel</Btn>
              <Btn type="submit">Save Changes</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* New Task */}
      {showNewTask && (
        <Modal title="Add Task" onClose={() => setShowNewTask(false)}>
          <form onSubmit={(e) => { e.preventDefault(); createTask(taskForm); }}>
            <Input label="Task Title" placeholder="e.g. Design landing page" value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
            <Textarea label="Description" placeholder="Optional details…" value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Select label="Priority" value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
              <Input label="Assignee" placeholder="Name" value={taskForm.assignee}
                onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })} />
            </div>
            <Input label="Due Date" type="date" value={taskForm.dueDate}
              onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" type="button" onClick={() => setShowNewTask(false)}>Cancel</Btn>
              <Btn type="submit">Add Task</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Task */}
      {showEditTask && (
        <Modal title="Edit Task" onClose={() => setShowEditTask(null)}>
          <form onSubmit={(e) => { e.preventDefault(); updateTask(taskForm); }}>
            <Input label="Task Title" value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
            <Textarea label="Description" value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Select label="Priority" value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
              <Input label="Assignee" value={taskForm.assignee}
                onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })} />
            </div>
            <Input label="Due Date" type="date" value={taskForm.dueDate}
              onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" type="button" onClick={() => setShowEditTask(null)}>Cancel</Btn>
              <Btn type="submit">Save Changes</Btn>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}