import { useState, useEffect, useRef } from "react";

// ── Helpers ──────────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().split("T")[0];
const uid = () => Math.random().toString(36).slice(2, 9);
const isOverdue = (t) => t.deadline && t.deadline < today() && t.col !== "done";

const PRIORITY = {
  high: { label: "High", color: "#993C1D", bg: "#FAECE7" },
  med:  { label: "Medium", color: "#854F0B", bg: "#FAEEDA" },
  low:  { label: "Low",  color: "#3B6D11", bg: "#EAF3DE" },
};

const COLUMNS = [
  { id: "todo",       label: "To Do",       dot: "#378ADD" },
  { id: "inprogress", label: "In Progress", dot: "#EF9F27" },
  { id: "done",       label: "Done",        dot: "#639922" },
];

const TAG_COLORS = [
  { bg: "#E6F1FB", color: "#185FA5" },
  { bg: "#EEEDFE", color: "#534AB7" },
  { bg: "#E1F5EE", color: "#0F6E56" },
  { bg: "#FAEEDA", color: "#854F0B" },
  { bg: "#FAECE7", color: "#993C1D" },
  { bg: "#FBEAF0", color: "#993556" },
];

function tagColor(tag) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

const SAMPLE_TASKS = [
  { id: uid(), title: "Set up project repo", priority: "high", deadline: "2026-05-30", col: "done",       tags: ["setup"] },
  { id: uid(), title: "Design component architecture", priority: "high", deadline: "2026-06-03", col: "inprogress", tags: ["design", "react"] },
  { id: uid(), title: "Build drag-and-drop board",     priority: "high", deadline: "2026-06-07", col: "todo",       tags: ["react"] },
  { id: uid(), title: "Implement REST API endpoints",  priority: "med",  deadline: "2026-06-10", col: "todo",       tags: ["backend"] },
  { id: uid(), title: "Write unit tests",              priority: "low",  deadline: "2026-06-14", col: "todo",       tags: ["testing"] },
  { id: uid(), title: "Mobile responsive styles",      priority: "med",  deadline: "2026-06-05", col: "inprogress", tags: ["design", "css"] },
];

// ── Storage ───────────────────────────────────────────────────────────────────
function loadTasks() {
  try {
    const raw = localStorage.getItem("tm_tasks");
    return raw ? JSON.parse(raw) : SAMPLE_TASKS;
  } catch {
    return SAMPLE_TASKS;
  }
}

function saveTasks(tasks) {
  try { localStorage.setItem("tm_tasks", JSON.stringify(tasks)); } catch {}
}

// ── Components ────────────────────────────────────────────────────────────────
function PriorityBadge({ priority }) {
  const p = PRIORITY[priority];
  return (
    <span style={{
      fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 10,
      background: p.bg, color: p.color, whiteSpace: "nowrap", flexShrink: 0,
    }}>
      {p.label}
    </span>
  );
}

function TagPill({ tag, onRemove }) {
  const c = tagColor(tag);
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 3,
      fontSize: 10, fontWeight: 500, padding: "2px 7px", borderRadius: 10,
      background: c.bg, color: c.color,
    }}>
      {tag}
      {onRemove && (
        <button onClick={onRemove} style={{
          background: "none", border: "none", cursor: "pointer",
          color: c.color, padding: 0, lineHeight: 1, fontSize: 11,
        }}>×</button>
      )}
    </span>
  );
}

function TaskCard({ task, onMove, onDelete, onEdit, dragHandlers }) {
  const od = isOverdue(task);
  return (
    <div
      draggable
      {...dragHandlers}
      style={{
        background: "var(--card-bg, #fff)",
        border: "0.5px solid var(--border-color, #e0e0e0)",
        borderRadius: 10,
        padding: "10px 12px",
        marginBottom: 8,
        cursor: "grab",
        opacity: dragHandlers._dragging ? 0.4 : 1,
        transition: "border-color 0.15s",
        userSelect: "none",
      }}
    >
      {/* Title row */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
        <span style={{
          flex: 1, fontSize: 13, fontWeight: 500,
          lineHeight: 1.4,
          color: task.col === "done" ? "#888" : "var(--text-primary, #111)",
          textDecoration: task.col === "done" ? "line-through" : "none",
        }}>
          {task.title}
        </span>
        <PriorityBadge priority={task.priority} />
      </div>

      {/* Tags */}
      {task.tags.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
          {task.tags.map((t) => <TagPill key={t} tag={t} />)}
        </div>
      )}

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
        {task.deadline ? (
          <span style={{ fontSize: 11, color: od ? "#A32D2D" : "#888", display: "flex", alignItems: "center", gap: 4 }}>
            📅 {task.deadline}{od ? " · overdue" : ""}
          </span>
        ) : <span />}
        <div style={{ display: "flex", gap: 4 }}>
          <ActionBtn title="Edit" onClick={() => onEdit(task)}>✏️</ActionBtn>
          {task.col !== "done" && <ActionBtn title="Done" onClick={() => onMove(task.id, "done")}>✅</ActionBtn>}
          {task.col !== "todo" && <ActionBtn title="Move back" onClick={() => {
            const prev = task.col === "done" ? "inprogress" : "todo";
            onMove(task.id, prev);
          }}>↩️</ActionBtn>}
          <ActionBtn title="Delete" onClick={() => onDelete(task.id)}>🗑️</ActionBtn>
        </div>
      </div>
    </div>
  );
}

function ActionBtn({ onClick, title, children }) {
  return (
    <button onClick={onClick} title={title} style={{
      background: "none", border: "none", cursor: "pointer",
      fontSize: 13, padding: "2px 4px", borderRadius: 4,
      lineHeight: 1, color: "#888",
    }}>
      {children}
    </button>
  );
}

function Column({ col, tasks, onMove, onDelete, onEdit, onDrop }) {
  const [over, setOver] = useState(false);
  const dragId = useRef(null);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (dragId.current) onDrop(dragId.current, col.id); dragId.current = null; }}
      style={{
        background: over ? "var(--col-hover-bg, #f0f4ff)" : "var(--col-bg, #f7f7f8)",
        border: over ? "1.5px dashed #378ADD" : "0.5px solid transparent",
        borderRadius: 12,
        padding: 12,
        minHeight: 420,
        transition: "background 0.15s, border 0.15s",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 500, color: "#666" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: col.dot, display: "inline-block" }} />
          {col.label}
        </div>
        <span style={{
          fontSize: 11, padding: "1px 8px", borderRadius: 10,
          background: "var(--card-bg, #fff)", border: "0.5px solid var(--border-color, #e0e0e0)",
          color: "#888",
        }}>
          {tasks.length}
        </span>
      </div>

      {tasks.length === 0 ? (
        <p style={{ textAlign: "center", color: "#bbb", fontSize: 12, paddingTop: 40 }}>Drop tasks here</p>
      ) : tasks.map((t) => (
        <TaskCard
          key={t.id}
          task={t}
          onMove={onMove}
          onDelete={onDelete}
          onEdit={onEdit}
          dragHandlers={{
            onDragStart: () => { dragId.current = t.id; },
            onDragEnd: () => { dragId.current = null; },
            _dragging: false,
          }}
        />
      ))}
    </div>
  );
}

function Modal({ task, onSave, onClose }) {
  const [title, setTitle]       = useState(task?.title || "");
  const [priority, setPriority] = useState(task?.priority || "med");
  const [deadline, setDeadline] = useState(task?.deadline || "");
  const [col, setCol]           = useState(task?.col || "todo");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags]         = useState(task?.tags || []);

  function addTag() {
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, "-");
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput("");
  }

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: "var(--card-bg, #fff)", borderRadius: 14, padding: 24,
        width: "min(480px, 95vw)", boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
      }}>
        <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 20, color: "var(--text-primary, #111)" }}>
          {task ? "Edit Task" : "New Task"}
        </h3>

        <label style={labelStyle}>Title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)}
          style={inputStyle} placeholder="Task title..." maxLength={80} autoFocus />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, margin: "12px 0" }}>
          <div>
            <label style={labelStyle}>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} style={inputStyle}>
              <option value="high">High</option>
              <option value="med">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Column</label>
            <select value={col} onChange={(e) => setCol(e.target.value)} style={inputStyle}>
              {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
        </div>

        <label style={labelStyle}>Deadline</label>
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} style={{ ...inputStyle, marginBottom: 12 }} />

        <label style={labelStyle}>Tags</label>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          <input value={tagInput} onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
            style={{ ...inputStyle, flex: 1, marginBottom: 0 }}
            placeholder="Type a tag + Enter" />
          <button onClick={addTag} style={btnStyle}>Add</button>
        </div>
        {tags.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 16 }}>
            {tags.map((t) => <TagPill key={t} tag={t} onRemove={() => setTags(tags.filter((x) => x !== t))} />)}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose} style={{ ...btnStyle, background: "none", color: "#888" }}>Cancel</button>
          <button onClick={() => { if (title.trim()) onSave({ title: title.trim(), priority, deadline, col, tags }); }}
            style={{ ...btnStyle, background: "#378ADD", color: "#fff", border: "none" }}>
            {task ? "Save changes" : "Create task"}
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 11, fontWeight: 500, color: "#888", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" };
const inputStyle = { width: "100%", padding: "8px 10px", fontSize: 13, borderRadius: 8, border: "0.5px solid var(--border-color, #ddd)", background: "var(--input-bg, #fafafa)", color: "var(--text-primary, #111)", outline: "none", marginBottom: 0 };
const btnStyle  = { padding: "7px 14px", fontSize: 13, borderRadius: 8, border: "0.5px solid var(--border-color, #ddd)", cursor: "pointer", fontWeight: 500, background: "var(--card-bg, #fff)", color: "var(--text-primary, #111)" };

// ── Main App ──────────────────────────────────────────────────────────────────
export default function TaskManager() {
  const [tasks, setTasks]       = useState(loadTasks);
  const [search, setSearch]     = useState("");
  const [filter, setFilter]     = useState("all");
  const [modal, setModal]       = useState(null); // null | "new" | task object

  useEffect(() => saveTasks(tasks), [tasks]);

  function addTask(data) {
    setTasks([...tasks, { id: uid(), ...data }]);
    setModal(null);
  }

  function updateTask(id, data) {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, ...data } : t)));
    setModal(null);
  }

  function deleteTask(id) {
    setTasks(tasks.filter((t) => t.id !== id));
  }

  function moveTask(id, col) {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, col } : t)));
  }

  function filtered(col) {
    return tasks.filter((t) => {
      if (t.col !== col) return false;
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) &&
          !t.tags.some((tag) => tag.includes(search.toLowerCase()))) return false;
      if (filter === "high" && t.priority !== "high") return false;
      if (filter === "overdue" && !isOverdue(t)) return false;
      return true;
    });
  }

  const totalDone   = tasks.filter((t) => t.col === "done").length;
  const totalOverdue = tasks.filter(isOverdue).length;
  const progress    = tasks.length ? Math.round((totalDone / tasks.length) * 100) : 0;

  return (
    <div style={{ padding: "1.5rem 1rem", fontFamily: "system-ui, sans-serif", maxWidth: 1100, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--text-primary, #111)", marginBottom: 2 }}>Task Board</h1>
          <p style={{ fontSize: 13, color: "#888" }}>Sanjay Philip — React Task Manager</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {[
            { label: "Total", val: tasks.length },
            { label: "Done", val: totalDone },
            ...(totalOverdue > 0 ? [{ label: "Overdue", val: totalOverdue, warn: true }] : []),
          ].map(({ label, val, warn }) => (
            <div key={label} style={{ background: "#f7f7f8", borderRadius: 8, padding: "6px 12px", fontSize: 12, color: "#888" }}>
              {label} <strong style={{ color: warn ? "#A32D2D" : "#111" }}>{val}</strong>
            </div>
          ))}
          <button onClick={() => setModal("new")} style={{
            padding: "7px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8,
            background: "#378ADD", color: "#fff", border: "none", cursor: "pointer",
          }}>
            + New Task
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ background: "#f0f0f0", borderRadius: 6, height: 4, marginBottom: "1.5rem", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${progress}%`, background: "#639922", borderRadius: 6, transition: "width 0.4s" }} />
      </div>

      {/* Search + filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: "1rem", flexWrap: "wrap", alignItems: "center" }}>
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks or tags..."
          style={{ flex: 1, minWidth: 200, padding: "7px 12px", fontSize: 13, borderRadius: 8, border: "0.5px solid #ddd", outline: "none" }}
        />
        {[
          { id: "all", label: "All" },
          { id: "high", label: "High priority" },
          { id: "overdue", label: "Overdue" },
        ].map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{
            fontSize: 12, padding: "5px 12px", borderRadius: 10, cursor: "pointer",
            border: "0.5px solid",
            borderColor: filter === f.id ? "#378ADD" : "#ddd",
            background: filter === f.id ? "#E6F1FB" : "#fff",
            color: filter === f.id ? "#185FA5" : "#888",
            fontWeight: filter === f.id ? 500 : 400,
          }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Board */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        {COLUMNS.map((col) => (
          <Column
            key={col.id}
            col={col}
            tasks={filtered(col.id)}
            onMove={moveTask}
            onDelete={deleteTask}
            onEdit={(t) => setModal(t)}
            onDrop={(id, targetCol) => moveTask(id, targetCol)}
          />
        ))}
      </div>

      {/* Modals */}
      {modal === "new" && (
        <Modal onSave={addTask} onClose={() => setModal(null)} />
      )}
      {modal && modal !== "new" && (
        <Modal
          task={modal}
          onSave={(data) => updateTask(modal.id, data)}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
