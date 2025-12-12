import prefData from "@/Entities/SchedulePreference.json";

const STORAGE_KEY = "local_preferences";

export const SchedulePreference = {
  list() {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored || prefData;
  },

  add(pref) {
    const list = SchedulePreference.list();

    const newPref = {
      id: crypto.randomUUID(),
      created_date: new Date().toISOString(),
      ...pref,
    };

    //const updated = [...list, newPref];
    const updated = [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newPref;
  },

  remove(id) {
    const updated = SchedulePreference.list().filter(p => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  }
};
