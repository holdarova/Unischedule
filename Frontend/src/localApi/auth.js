export const auth = {
  me() {
    const user = JSON.parse(localStorage.getItem("user"));
    return Promise.resolve(
      user || {
        id: "local-user",
        email: "student@skku.edu",
        full_name: "Local Student",
        major: "Computer Science",
        gpa: 3.5,
        interests: []
      }
    );
  },

  updateMe(data) {
    const user = JSON.parse(localStorage.getItem("user")) || {};
    const updated = { ...user, ...data };
    localStorage.setItem("user", JSON.stringify(updated));
    return Promise.resolve(updated);
  }
};
