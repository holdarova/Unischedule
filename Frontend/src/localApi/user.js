// src/localApi/user.js
const STORAGE_KEY = "local_user";

const defaultUser = {
  full_name: "Student User",
  email: "student@example.com",
  role: "student",
  created_date: new Date().toISOString(),
};

export const UserApi = {
  me() {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultUser));
      return defaultUser;
    }
    return stored;
  },

  update(data) {
    const user = UserApi.me();
    const updated = { ...user, ...data };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  },

  logout() {
    localStorage.removeItem(STORAGE_KEY);
    window.location.href = "/";
  },
};
