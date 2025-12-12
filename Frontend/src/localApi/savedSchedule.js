import savedData from "@/Entities/SavedSchedule.json";

const STORAGE_KEY = "local_saved_schedules";

export const SavedSchedule = {
  list() {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));

    // 1. localStorage array
    if (Array.isArray(stored)) return stored;

    // 2. localStorage object
    if (stored && typeof stored === "object") return Object.values(stored);

    // 3. file is array
    if (Array.isArray(savedData)) return savedData;

    // 4. file has schedules array
    if (savedData?.schedules && Array.isArray(savedData.schedules))
      return savedData.schedules;

    // 5. file is object → convert
    if (savedData && typeof savedData === "object")
      return Object.values(savedData);

    console.warn("⚠️ SavedSchedule.json is not an array:", savedData);
    return [];
  },

  add(schedule) {
    const list = SavedSchedule.list();

    const newSchedule = {
      id: crypto.randomUUID(),
      created_date: new Date().toISOString(),
      is_active: false,
      courses: [],
      ...schedule,
    };

    const updated = [...list, newSchedule];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newSchedule;
  },

  remove(id) {
    const updated = SavedSchedule.list().filter(s => s.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  },

  activate(id) {
    const list = SavedSchedule.list().map(s => ({
      ...s,
      is_active: s.id === id,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  },
};
