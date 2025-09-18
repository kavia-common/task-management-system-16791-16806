import { component$, $, useSignal, useVisibleTask$, useStore } from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";
import { taskService } from "~/services/tasks";

// Types for UI state
type TaskDraft = {
  id?: string;
  title: string;
  description: string;
  dueDate?: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
};

// PUBLIC_INTERFACE
export default component$(() => {
  // App state
  const tasks = useStore<{ items: TaskDraft[]; loading: boolean; error?: string | null }>({
    items: [],
    loading: true,
    error: null,
  });

  const draft = useStore<TaskDraft>({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium",
    completed: false,
  });

  const editingId = useSignal<string | null>(null);
  const filter = useStore<{ q: string; status: "all" | "active" | "completed" }>({
    q: "",
    status: "all",
  });

  // Load tasks on mount
  useVisibleTask$(async () => {
    try {
      tasks.loading = true;
      const data = await taskService.list();
      tasks.items = data;
    } catch (e) {
      tasks.error = "Failed to load tasks. Using local cache.";
    } finally {
      tasks.loading = false;
    }
  });

  const resetDraft = $(() => {
    draft.title = "";
    draft.description = "";
    draft.dueDate = "";
    draft.priority = "medium";
    draft.completed = false;
    editingId.value = null;
  });

  const onSubmit = $(async () => {
    if (!draft.title.trim()) {
      tasks.error = "Title is required.";
      return;
    }
    tasks.error = null;

    try {
      if (editingId.value) {
        const updated = await taskService.update(editingId.value, { ...draft });
        tasks.items = tasks.items.map((t) => (t.id === updated.id ? updated : t));
      } else {
        const created = await taskService.create({ ...draft });
        tasks.items = [created, ...tasks.items];
      }
      await resetDraft();
    } catch (e) {
      tasks.error = "Failed to save task.";
    }
  });

  const onEdit = $((t: TaskDraft) => {
    editingId.value = t.id ?? null;
    draft.title = t.title;
    draft.description = t.description;
    draft.dueDate = t.dueDate || "";
    draft.priority = t.priority;
    draft.completed = t.completed;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const onDelete = $(async (id: string) => {
    try {
      await taskService.remove(id);
      tasks.items = tasks.items.filter((t) => t.id !== id);
      if (editingId.value === id) await resetDraft();
    } catch (e) {
      tasks.error = "Failed to delete task.";
    }
  });

  const onToggleComplete = $(async (id: string, completed: boolean) => {
    try {
      const found = tasks.items.find((t) => t.id === id);
      if (!found) return;
      const updated = await taskService.update(id, { ...found, completed });
      tasks.items = tasks.items.map((t) => (t.id === updated.id ? updated : t));
    } catch {
      tasks.error = "Failed to update task.";
    }
  });

  const filtered = () => {
    const q = filter.q.trim().toLowerCase();
    return tasks.items.filter((t) => {
      const matchesQ = !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
      const matchesStatus =
        filter.status === "all" ? true : filter.status === "completed" ? t.completed : !t.completed;
      return matchesQ && matchesStatus;
    });
  };

  return (
    <>
      {/* Navbar */}
      <nav class="navbar">
        <div class="navbar-inner">
          <div class="brand">
            <div class="brand-badge">Ω</div>
            <div>
              <div style="font-weight:900; letter-spacing:-0.02em;">Ocean Tasks</div>
              <div style="font-size:12px; opacity:.8;">Bold productivity</div>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:center;">
            <button class="btn btn-ghost" onClick$={() => (filter.status = "all")}>All</button>
            <button class="btn btn-ghost" onClick$={() => (filter.status = "active")}>Active</button>
            <button class="btn btn-ghost" onClick$={() => (filter.status = "completed")}>Done</button>
          </div>
        </div>
      </nav>

      {/* Page container */}
      <div class="container stack">
        {/* Hero header */}
        <section class="hero">
          <h1 class="hero-title">Command your day</h1>
          <p class="hero-subtitle">Create, prioritize, and complete tasks with a crisp, modern interface.</p>
        </section>

        {/* Add/Edit form */}
        <section class="card" style="padding:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:10px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <span class="badge badge-primary">{editingId.value ? "Editing" : "New task"}</span>
              {editingId.value && (
                <button class="btn btn-ghost" onClick$={resetDraft}>Cancel</button>
              )}
            </div>
            <div style="display:flex; gap:10px;">
              <button class="btn btn-secondary" onClick$={onSubmit}>{editingId.value ? "Update" : "Add"} Task</button>
            </div>
          </div>
          <div style="display:grid; gap:12px;">
            <input
              class="input"
              type="text"
              placeholder="Task title (e.g., Prepare quarterly report)"
              value={draft.title}
              onInput$={(e) => (draft.title = (e.target as HTMLInputElement).value)}
            />
            <textarea
              class="textarea"
              placeholder="Description or notes"
              value={draft.description}
              onInput$={(e) => (draft.description = (e.target as HTMLTextAreaElement).value)}
            />
            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:12px;">
              <input
                class="input"
                type="date"
                value={draft.dueDate}
                onInput$={(e) => (draft.dueDate = (e.target as HTMLInputElement).value)}
              />
              <select
                class="select"
                value={draft.priority}
                onInput$={(e) => (draft.priority = (e.target as HTMLSelectElement).value as TaskDraft["priority"])}
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
              <label style="display:flex; align-items:center; gap:10px;">
                <input
                  class="checkbox"
                  type="checkbox"
                  checked={draft.completed}
                  onChange$={(e) => (draft.completed = (e.target as HTMLInputElement).checked)}
                />
                <span style="font-weight:700;">Mark completed</span>
              </label>
            </div>
          </div>
          {tasks.error && (
            <div style="margin-top:12px; padding:10px; border-radius:10px; border:1px solid rgba(239,68,68,0.45); background: rgba(239,68,68,0.08); color:#fecaca;">
              {tasks.error}
            </div>
          )}
        </section>

        {/* Search and filters */}
        <section class="card" style="padding:12px;">
          <div style="display:flex; gap:12px; align-items:center; justify-content:space-between; flex-wrap:wrap;">
            <input
              class="input"
              style="max-width:420px;"
              type="text"
              placeholder="Search tasks..."
              value={filter.q}
              onInput$={(e) => (filter.q = (e.target as HTMLInputElement).value)}
            />
            <div style="display:flex; gap:10px;">
              <span class="badge">Total: {tasks.items.length}</span>
              <span class="badge badge-secondary">Showing: {filtered().length}</span>
            </div>
          </div>
        </section>

        {/* Task list */}
        <section class="card" style="padding:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
            <h2 style="margin:0; font-size:18px; font-weight:900; letter-spacing:-0.01em;">Tasks</h2>
            <hr class="divider" style="flex:1; margin-left:12px;" />
          </div>

          {tasks.loading ? (
            <div style="padding:16px; opacity:.85;">Loading tasks...</div>
          ) : filtered().length === 0 ? (
            <div style="padding:16px; opacity:.85;">No tasks match the current filter.</div>
          ) : (
            <div class="stack">
              {filtered().map((t) => (
                <div key={t.id} class="task-item">
                  <input
                    class="checkbox"
                    type="checkbox"
                    checked={t.completed}
                    onChange$={(e) => onToggleComplete(t.id!, (e.target as HTMLInputElement).checked)}
                  />
                  <div>
                    <div class="task-title" style={t.completed ? "text-decoration: line-through; opacity:.7;" : ""}>
                      {t.title}
                    </div>
                    <div class="task-meta">
                      {t.priority === "high" && <span class="badge badge-primary">High</span>}
                      {t.priority === "medium" && <span class="badge">Medium</span>}
                      {t.priority === "low" && <span class="badge">Low</span>}
                      {t.dueDate && <span style="margin-left:8px;">Due: {t.dueDate}</span>}
                    </div>
                    {t.description && (
                      <div style="margin-top:6px; color: rgba(255,255,255,0.85);">
                        {t.description}
                      </div>
                    )}
                  </div>
                  <div style="display:flex; gap:8px;">
                    <button class="btn btn-secondary" onClick$={() => onEdit(t)}>Edit</button>
                    <button class="btn btn-ghost" onClick$={() => onDelete(t.id!)} aria-label="Delete task">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
});

export const head: DocumentHead = {
  title: "Ocean Tasks - Bold Qwik To-Do",
  meta: [
    {
      name: "description",
      content: "Create, manage, and track tasks with a bold, high-contrast Qwik interface.",
    },
    {
      name: "theme-color",
      content: "#000000",
    },
  ],
};
