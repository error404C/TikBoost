import { apiRequest } from "./queryClient";

export const api = {
  updateAdminSettings: async (settings: any) => {
    return apiRequest("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    });
  },

  createTask: async (task: any) => {
    return apiRequest("/api/tasks", {
      method: "POST",
      body: JSON.stringify(task),
    });
  },

  deleteTask: async (taskId: string) => {
    return apiRequest(`/api/tasks/${taskId}`, {
      method: "DELETE",
    });
  },
};