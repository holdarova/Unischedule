import catalogData from "@/Entities/CourseCatalog.json";

const STORAGE_KEY = "local_catalog";

export const Catalog = {
  list() {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));

    // 1. localStorage array
    if (Array.isArray(stored)) return stored;

    // 2. localStorage object → convert to array
    if (stored && typeof stored === "object") return Object.values(stored);

    // 3. file is array
    if (Array.isArray(catalogData)) return catalogData;

    // 4. file has `catalog:` array
    if (catalogData?.catalog && Array.isArray(catalogData.catalog))
      return catalogData.catalog;

    // 5. file is object → convert
    if (catalogData && typeof catalogData === "object")
      return Object.values(catalogData);

    console.warn("⚠️ Catalog.json is not an array:", catalogData);
    return [];
  },

  add(item) {
    const list = Catalog.list();
    const newItem = {
      id: crypto.randomUUID(),
      created_date: new Date().toISOString(),
      ...item,
    };

    const updated = [...list, newItem];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newItem;
  },

  remove(id) {
    const updated = Catalog.list().filter((c) => c.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  },
};
