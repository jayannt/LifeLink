import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:5001/api" });

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem("lifelink_user");
  if (stored) {
    const user = JSON.parse(stored);
    if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

// Centralised 401 handler — logs the user out and bounces to /login.
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error?.response?.status === 401) {
      // Only clear if the token really is invalid (handled by message)
      const msg = error.response.data?.message || "";
      if (/not authorized|token failed|no token|session expired/i.test(msg)) {
        localStorage.removeItem("lifelink_user");
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login?expired=1";
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
