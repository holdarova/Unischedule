// src/api/localApi.js

import coursesData from "@/data/Course.json";
import catalogData from "@/Entities/CourseCatalog.json";
import registrationData from "@/Entities/Registration.json";
import reviewData from "@/Entities/CourseReview.json";
import savedScheduleData from "@/Entities/SavedSchedule.json";
import schedulePrefData from "@/Entities/SchedulePreference.json";

// -------------------------------
// Helpers
// -------------------------------
function load(key, fallback) {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : fallback;
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// -------------------------------
// AUTH MOCK
// -------------------------------
export const auth = {
  me() {
    return Promise.resolve({
      full_name: "Local User",
      email: "local@example.com",
      major: "Computer Science",
      gpa: 3.7,
      interests: ["technology", "media"]
    });
  },

  updateMe(data) {
    console.log("Mock update user:", data);
    return Promise.resolve(true);
  }
};

// -------------------------------
// ENTITIES
// -------------------------------
export const entities = {
  // ---- COURSES ----
  Course: {
    list() {
      return Promise.resolve(coursesData);
    }
  },

  // ---- COURSE CATALOG ----
  CourseCatalog: {
    list() {
      return Promise.resolve(load("local_catalog", catalogData));
    },

    filter({ created_by }) {
      const list = load("local_catalog", catalogData);
      return Promise.resolve(list);
    },

    create(item) {
      const list = load("local_catalog", catalogData);
      const newItem = {
        id: crypto.randomUUID(),
        created_date: new Date().toISOString(),
        ...item,
      };
      const updated = [...list, newItem];
      save("local_catalog", updated);
      return Promise.resolve(newItem);
    },

    delete(id) {
      const updated = load("local_catalog", catalogData).filter(c => c.id !== id);
      save("local_catalog", updated);
      return Promise.resolve(true);
    }
  },

  // ---- REGISTRATIONS ----
  Registration: {
    list() {
      return Promise.resolve(load("local_registrations", registrationData));
    },

    filter({ created_by }) {
      const list = load("local_registrations", registrationData);
      return Promise.resolve(list);
    },

    create(item) {
      const list = load("local_registrations", registrationData);
      const newItem = {
        id: crypto.randomUUID(),
        created_date: new Date().toISOString(),
        status: "registered",
        ...item,
      };
      save("local_registrations", [...list, newItem]);
      return Promise.resolve(newItem);
    },

    delete(id) {
      const updated = load("local_registrations", registrationData)
        .filter(r => r.id !== id);
      save("local_registrations", updated);
      return Promise.resolve(true);
    }
  },

  // ---- COURSE REVIEWS ----
  CourseReview: {
    list() {
      return Promise.resolve(load("local_reviews", reviewData));
    },

    create(review) {
      const list = load("local_reviews", reviewData);
      const newReview = {
        id: crypto.randomUUID(),
        created_date: new Date().toISOString(),
        ...review
      };
      save("local_reviews", [...list, newReview]);
      return Promise.resolve(newReview);
    }
  },

  // ---- SAVED SCHEDULES ----
  SavedSchedule: {
    list() {
      return Promise.resolve(load("local_saved_schedules", savedScheduleData));
    },

    filter({ created_by }) {
      return Promise.resolve(load("local_saved_schedules", savedScheduleData));
    },

    create(schedule) {
      const list = load("local_saved_schedules", savedScheduleData);
      const newItem = {
        id: crypto.randomUUID(),
        created_date: new Date().toISOString(),
        ...schedule
      };
      save("local_saved_schedules", [...list, newItem]);
      return Promise.resolve(newItem);
    }
  },

  // ---- SCHEDULE PREFERENCES ----
  SchedulePreference: {
    list() {
      return Promise.resolve(load("local_schedule_pref", schedulePrefData));
    },

    filter({ created_by }) {
      return Promise.resolve(load("local_schedule_pref", schedulePrefData));
    },

    create(pref) {
      const list = load("local_schedule_pref", schedulePrefData);
      const newItem = {
        id: crypto.randomUUID(),
        created_date: new Date().toISOString(),
        ...pref
      };
      save("local_schedule_pref", [...list, newItem]);
      return Promise.resolve(newItem);
    }
  },
};

// -------------------------------
// EXPORT AS localApi (like base44)
// -------------------------------
export const localApi = {
  auth,
  entities,
  integrations: {
    Core: {
      // Replace AI with dummy offline stub
      InvokeLLM: async () => {
        return Promise.resolve({
          recommended_courses: [],
          reasoning: "AI offline mode: No reasoning available.",
          workload_assessment: "AI offline mode.",
          degree_path_suggestions: "AI offline mode."
        });
      }
    }
  }
};

export default localApi;
