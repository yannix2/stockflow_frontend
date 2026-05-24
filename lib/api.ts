import axios from "axios";

const api = axios.create({
  baseURL:         process.env.NEXT_PUBLIC_API_URL ?? "",
  withCredentials: true,
  headers:         { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    // ✅ Token d'authentification
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Token ${token}`;
    }

    // CSRF
    const csrfToken = document.cookie
      .split("; ")
      .find((row) => row.startsWith("csrftoken="))
      ?.split("=")[1];
    if (csrfToken) config.headers["X-CSRFToken"] = csrfToken;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status    = error.response?.status;
    const url       = error.config?.url ?? "";
    const isAuthUrl = url.includes("/users/login") || url.includes("/users/token");

    if (status === 401 && !isAuthUrl && typeof window !== "undefined") {
      if (!window.location.pathname.startsWith("/auth")) {
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;