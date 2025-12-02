import prefData from "@/Entities/SchedulePreference.json";

const STORAGE_KEY = "local_preferences";

export const Preference = {
  list() {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored || prefData;
  },

  save(prefs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    return prefs;
  },

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  }
};
