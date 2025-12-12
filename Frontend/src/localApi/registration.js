import registrationData from "@/Entities/Registration.json";

const STORAGE_KEY = "local_registrations";

export const Registration = {
  list() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));

      // ⬇️ ALWAYS return an array
      if (Array.isArray(stored)) return stored;

      // JSON file is `{ registrations: [...] }`
      if (registrationData && Array.isArray(registrationData.registrations))
        return registrationData.registrations;

      // JSON file is `[...]`
      if (Array.isArray(registrationData)) return registrationData;

      return []; // fallback
    } catch (e) {
      return []; // corrupted localStorage
    }
  },

  add(reg) {
    const list = Registration.list();

    const newReg = {
      id: crypto.randomUUID(),
      created_date: new Date().toISOString(),
      ...reg,
    };

    const updated = [...list, newReg];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newReg;
  },

  remove(id) {
    const list = Registration.list();
    const updated = list.filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  },
};
