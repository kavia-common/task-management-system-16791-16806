/**
 * Task item interface for the task management system.
 */
export type TaskItem = {
  id: string;
  title: string;
  description: string;
  dueDate?: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * Internal: detect backend URL from env or use a default.
 * Note: Do not hardcode environment values; expects Vite envs (import.meta.env.VITE_API_BASE_URL).
 */
const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || "";

/**
 * Simplified fetch wrapper with JSON handling and error normalization.
 */
async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const url = API_BASE ? `${API_BASE}${path}` : path;
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return (await res.json()) as T;
}

/**
 * In-memory mock storage as a fallback when API is not configured or offline.
 */
const mockStore: { data: TaskItem[] } = {
  data: [
    {
      id: "t1",
      title: "Draft project outline",
      description: "Define scope, goals, and milestones.",
      priority: "high",
      completed: false,
      dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "t2",
      title: "Review analytics",
      description: "Identify key trends for Q3.",
      priority: "medium",
      completed: false,
      dueDate: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function isApiConfigured(): boolean {
  // API is considered configured if a base is provided and not running on server rendering for initial check.
  return !!API_BASE;
}

// PUBLIC_INTERFACE
export const taskService = {
  /**
   * List tasks from the backend. Falls back to mock data if API is not configured/available.
   */
  async list(): Promise<TaskItem[]> {
    if (isApiConfigured()) {
      try {
        return await http<TaskItem[]>("/api/tasks");
      } catch (e) {
        // Fall through to mock
      }
    }
    return mockStore.data.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },

  /**
   * Create a task. Returns the created TaskItem with id and timestamps.
   */
  async create(input: Partial<TaskItem> & { title: string; priority?: TaskItem["priority"]; completed?: boolean }): Promise<TaskItem> {
    const payload = {
      title: input.title,
      description: input.description || "",
      dueDate: input.dueDate || "",
      priority: input.priority || "medium",
      completed: !!input.completed,
    };
    if (isApiConfigured()) {
      try {
        return await http<TaskItem>("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
      } catch (e) {
        // Fall through to mock
      }
    }
    const now = new Date().toISOString();
    const item: TaskItem = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      ...payload,
    };
    mockStore.data.unshift(item);
    return item;
  },

  /**
   * Update a task by id with given fields.
   */
  async update(id: string, input: Partial<TaskItem>): Promise<TaskItem> {
    if (isApiConfigured()) {
      try {
        return await http<TaskItem>(`/api/tasks/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
      } catch (e) {
        // Fall through to mock
      }
    }
    const i = mockStore.data.findIndex((t) => t.id === id);
    if (i === -1) throw new Error("Not found");
    const updated: TaskItem = {
      ...mockStore.data[i],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    mockStore.data[i] = updated;
    return updated;
  },

  /**
   * Remove a task by id.
   */
  async remove(id: string): Promise<void> {
    if (isApiConfigured()) {
      try {
        await http<void>(`/api/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });
        return;
      } catch (e) {
        // Fall through to mock
      }
    }
    const i = mockStore.data.findIndex((t) => t.id === id);
    if (i >= 0) {
      mockStore.data.splice(i, 1);
    }
  },
};
