import api from "./axios";

export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

export const authApi = {
  me: () => api.get("/auth/me"),
  login: (email: string, password: string) => api.post("/auth/login", { email, password }),
  logout: () => api.post("/auth/logout"),
};

export const dashboardApi = {
  stats: () => api.get("/dashboard/stats"),
  revenue: (period = "week") => api.get(`/dashboard/revenue?period=${period}`),
  activity: () => api.get("/dashboard/vehicle-activity"),
  occupancy: () => api.get("/dashboard/occupancy"),
  recentActivity: () => api.get("/dashboard/activity-log"),
  recentEntries: () => api.get("/dashboard/recent-entries"),
};

export const slotsApi = {
  list: (params?: Record<string, string | number>) => api.get("/parking-slots", { params }),
  layout: () => api.get("/parking-slots/layout"),
  create: (body: unknown) => api.post("/parking-slots", body),
  update: (id: string, body: unknown) => api.put(`/parking-slots/${id}`, body),
  remove: (id: string) => api.delete(`/parking-slots/${id}`),
};

export const vehiclesApi = {
  list: (params?: Record<string, string | number>) => api.get("/vehicles", { params }),
  get: (id: string) => api.get(`/vehicles/${id}`),
  create: (body: unknown) => api.post("/vehicles", body),
  update: (id: string, body: unknown) => api.put(`/vehicles/${id}`, body),
  remove: (id: string) => api.delete(`/vehicles/${id}`),
  history: (id: string) => api.get(`/vehicles/${id}/history`),
};

export const sessionsApi = {
  list: (params?: Record<string, string | number>) => api.get("/parking-sessions", { params }),
  active: () => api.get("/parking-sessions/active"),
  entry: (body: unknown) => api.post("/parking-sessions/entry", body),
  exit: (id: string, body: { paymentMethod: string; transactionRef?: string }) =>
    api.post(`/parking-sessions/${id}/exit`, body),
  preview: (id: string) => api.get(`/parking-sessions/${id}/preview`),
  get: (id: string) => api.get(`/parking-sessions/${id}`),
};

export const paymentsApi = {
  list: (params?: Record<string, string | number>) => api.get("/payments", { params }),
  updateStatus: (id: string, status: string) => api.put(`/payments/${id}/status`, { status }),
};

export const ratesApi = {
  list: () => api.get("/rates"),
  update: (id: string, body: unknown) => api.put(`/rates/${id}`, body),
  create: (body: unknown) => api.post("/rates", body),
};

export const usersApi = {
  list: (params?: Record<string, string | number>) => api.get("/users", { params }),
  create: (body: unknown) => api.post("/users", body),
  update: (id: string, body: unknown) => api.put(`/users/${id}`, body),
  resetPassword: (id: string, newPassword: string) => api.post(`/users/${id}/reset-password`, { newPassword }),
};

export const settingsApi = {
  get: () => api.get("/settings"),
  update: (body: unknown) => api.put("/settings", body),
};

export const reportsApi = {
  daily: (date: string) => api.get(`/reports/daily?date=${date}`),
  monthly: (month: string) => api.get(`/reports/monthly?month=${month}`),
  revenue: (from: string, to: string) => api.get(`/reports/revenue?from=${from}&to=${to}`),
  occupancy: () => api.get("/reports/occupancy"),
  vehicles: () => api.get("/reports/vehicles"),
};
