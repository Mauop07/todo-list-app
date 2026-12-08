import { useEffect, useMemo, useState } from "react";
import "./App.css";

const STORAGE_KEY = "android_tasks_dark_v1";
const TASK_TYPES = ["Trabajo", "Casa", "Negocios"];

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((task) => task && typeof task === "object")
    .map((task) => ({
      id: typeof task.id === "string" && task.id ? task.id : createId(),
      title: typeof task.title === "string" ? task.title : "",
      description: typeof task.description === "string" ? task.description : "",
      type: TASK_TYPES.includes(task.type) ? task.type : "Trabajo",
      completed: Boolean(task.completed),
      createdAt: task.createdAt || new Date().toISOString(),
    }))
    .filter((task) => task.title.trim());
}

function loadTasks() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeTasks(JSON.parse(saved)) : [];
  } catch {
    return [];
  }
}

function Icon({ name, size = 18 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "plus") {
    return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
  }
  if (name === "back") {
    return <svg {...common}><path d="m15 18-6-6 6-6" /></svg>;
  }
  if (name === "check") {
    return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
  }
  if (name === "trash") {
    return (
      <svg {...common}>
        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
      </svg>
    );
  }
  return null;
}

function TaskRow({ task, onOpen, onToggle, onDelete }) {
  return (
    <li className={`task-row${task.completed ? " task-row-completed" : ""}`}>
      <button
        className={`task-check${task.completed ? " is-checked" : ""}`}
        type="button"
        onClick={() => onToggle(task.id)}
        aria-label={task.completed ? `Reabrir ${task.title}` : `Completar ${task.title}`}
        aria-pressed={task.completed}
      >
        {task.completed && <Icon name="check" size={16} />}
      </button>
      <button className="task-main" type="button" onClick={() => onOpen(task.id)}>
        <span className="task-name">{task.title}</span>
        <span className="task-description">{task.description}</span>
        <span className="task-type">{task.type}</span>
      </button>
      <button
        className="row-delete-btn"
        type="button"
        onClick={() => onDelete(task.id)}
        aria-label={`Eliminar ${task.title}`}
        title="Eliminar tarea"
      >
        <Icon name="trash" size={16} />
      </button>
    </li>
  );
}

export default function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [view, setView] = useState("home");
  const [selectedId, setSelectedId] = useState(null);
  const [status, setStatus] = useState("pending");
  const [category, setCategory] = useState("Todas");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", type: "Trabajo" });
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Sin almacenamiento local disponible.
    }
  }, [tasks]);

  const pendingCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.length - pendingCount;
  const selectedTask = tasks.find((task) => task.id === selectedId) || null;

  const visibleTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus = status === "pending" ? !task.completed : task.completed;
      const matchesCategory = category === "Todas" || task.type === category;
      return matchesStatus && matchesCategory;
    });
  }, [tasks, status, category]);

  function openNewTask() {
    setForm({ title: "", description: "", type: "Trabajo" });
    setEditingId(null);
    setError("");
    setView("form");
  }

  function openEditTask() {
    if (!selectedTask) return;
    setForm({
      title: selectedTask.title,
      description: selectedTask.description,
      type: selectedTask.type,
    });
    setEditingId(selectedTask.id);
    setError("");
    setView("form");
  }

  function goBack() {
    setError("");
    if (view === "form" && editingId) {
      setView("detail");
    } else if (view === "detail") {
      setView("list");
    } else {
      setView("home");
      setEditingId(null);
    }
  }

  function saveTask(event) {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();

    if (!title || !description || !TASK_TYPES.includes(form.type)) {
      setError("Completa el nombre, la descripción y el tipo.");
      return;
    }

    if (editingId) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingId ? { ...task, title, description, type: form.type } : task
        )
      );
      setSelectedId(editingId);
      setView("detail");
    } else {
      const newTask = {
        id: createId(),
        title,
        description,
        type: form.type,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setTasks((current) => [newTask, ...current]);
      setStatus("pending");
      setCategory("Todas");
      setView("list");
    }
    setEditingId(null);
    setError("");
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task))
    );
  }

  function deleteTaskById(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const confirmed = window.confirm(`¿Eliminar la tarea "${target.title}"?`);
    if (!confirmed) return;
    setTasks((current) => current.filter((task) => task.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setView("list");
    }
  }

  function openDetail(id) {
    setSelectedId(id);
    setView("detail");
  }

  const pageTitle =
    view === "form"
      ? editingId
        ? "Editar tarea"
        : "Agregar tarea"
      : view === "detail"
      ? "Detalles de tarea"
      : view === "list"
      ? "Lista de tareas"
      : "Inicio";

  return (
    <div className="app-shell">
      <header className="app-header">
        {view === "home" ? (
          <div className="header-content">
            <div>
              <h1>To-Do List</h1>
              <p className="task-summary">
                <span>{pendingCount} {pendingCount === 1 ? "pendiente" : "pendientes"}</span>
                <span className="summary-separator">·</span>
                <span>{completedCount} {completedCount === 1 ? "completada" : "completadas"}</span>
              </p>
            </div>
            <button className="add-button" type="button" onClick={openNewTask}>
              <Icon name="plus" size={17} />
              <span>Agregar</span>
            </button>
          </div>
        ) : (
          <div className="sub-header">
            <button className="back-button" type="button" onClick={goBack}>
              <Icon name="back" size={19} />
              <span>Volver</span>
            </button>
            <h1>{pageTitle}</h1>
          </div>
        )}
      </header>

      <main className="main-content">
        {view === "home" && (
          <section className="home-view" aria-label="Resumen de tareas">
            <div className="summary-grid">
              <button
                type="button"
                className="summary-card"
                onClick={() => {
                  setStatus("pending");
                  setView("list");
                }}
              >
                <span className="summary-value is-pending">{pendingCount}</span>
                <span className="summary-label">Tareas pendientes</span>
              </button>

              <button
                type="button"
                className="summary-card"
                onClick={() => {
                  setStatus("completed");
                  setView("list");
                }}
              >
                <span className="summary-value is-done">{completedCount}</span>
                <span className="summary-label">Tareas completadas</span>
              </button>
            </div>

            <div className="category-breakdown">
              <h2 className="section-heading">Pendientes por tipo</h2>
              <ul className="breakdown-list">
                {TASK_TYPES.map((type) => {
                  const count = tasks.filter((t) => !t.completed && t.type === type).length;
                  return (
                    <li key={type}>
                      <span>{type}</span>
                      <strong>{count}</strong>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="home-actions">
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setStatus("pending");
                  setView("list");
                }}
              >
                Ver lista de tareas
              </button>
              <button className="secondary-button" type="button" onClick={openNewTask}>
                Agregar nueva tarea
              </button>
            </div>
          </section>
        )}

        {view === "list" && (
          <section aria-label="Lista de tareas">
            <div className="list-toolbar">
              <div className="status-tabs" role="tablist" aria-label="Estado de las tareas">
                <button
                  type="button"
                  role="tab"
                  aria-selected={status === "pending"}
                  className={status === "pending" ? "active" : ""}
                  onClick={() => setStatus("pending")}
                >
                  Pendientes <span>{pendingCount}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={status === "completed"}
                  className={status === "completed" ? "active" : ""}
                  onClick={() => setStatus("completed")}
                >
                  Completadas <span>{completedCount}</span>
                </button>
              </div>
              <label className="category-select-label">
                <span className="sr-only">Filtrar por tipo</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="Todas">Todos los tipos</option>
                  {TASK_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
            </div>

            {visibleTasks.length > 0 ? (
              <ul className="task-list">
                {visibleTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onOpen={openDetail}
                    onToggle={toggleTask}
                    onDelete={deleteTaskById}
                  />
                ))}
              </ul>
            ) : (
              <p className="empty-state">
                {status === "pending" ? "No hay tareas pendientes." : "No hay tareas completadas."}
              </p>
            )}
          </section>
        )}

        {view === "form" && (
          <form className="task-form" onSubmit={saveTask} noValidate>
            <div className="field">
              <label htmlFor="task-title">Nombre</label>
              <input
                id="task-title"
                type="text"
                value={form.title}
                maxLength={90}
                autoFocus
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                aria-invalid={Boolean(error && !form.title.trim())}
              />
            </div>

            <div className="field">
              <label htmlFor="task-description">Descripción</label>
              <textarea
                id="task-description"
                value={form.description}
                rows={4}
                maxLength={500}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                aria-invalid={Boolean(error && !form.description.trim())}
              />
            </div>

            <div className="field">
              <label htmlFor="task-type">Tipo</label>
              <select
                id="task-type"
                value={form.type}
                onChange={(event) =>
                  setForm((current) => ({ ...current, type: event.target.value }))
                }
              >
                {TASK_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <div className="form-actions">
              <button className="primary-button" type="submit">Guardar</button>
              <button className="plain-button" type="button" onClick={goBack}>Cancelar</button>
            </div>
          </form>
        )}

        {view === "detail" &&
          (selectedTask ? (
            <section className="detail-view">
              <div className="detail-meta">
                <span>{selectedTask.type}</span>
                <span className="detail-status">
                  {selectedTask.completed ? "Completada" : "Pendiente"}
                </span>
              </div>
              <h2>{selectedTask.title}</h2>
              <p className="detail-description">{selectedTask.description}</p>

              <div className="detail-actions">
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => toggleTask(selectedTask.id)}
                >
                  {selectedTask.completed ? "Marcar como pendiente" : "Marcar como completada"}
                </button>
                <button className="secondary-button" type="button" onClick={openEditTask}>
                  Editar
                </button>
                <button
                  className="delete-button"
                  type="button"
                  onClick={() => deleteTaskById(selectedTask.id)}
                >
                  Eliminar tarea
                </button>
              </div>
            </section>
          ) : (
            <p className="empty-state">Esta tarea ya no está disponible.</p>
          ))}
      </main>
    </div>
  );
}