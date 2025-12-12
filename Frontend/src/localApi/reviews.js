import reviewData from "@/Entities/CourseReview.json";

const STORAGE_KEY = "local_reviews";

export const Reviews = {
  list() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));

      // ALWAYS return an array
      if (Array.isArray(stored)) return stored;

      // If JSON file has "reviews": [] structure
      if (reviewData && Array.isArray(reviewData.reviews))
        return reviewData.reviews;

      // If JSON file itself is an array
      if (Array.isArray(reviewData)) return reviewData;

      return []; // Fallback safety
    } catch (e) {
      return []; // If localStorage is corrupted
    }
  },

  add(review) {
    const list = Reviews.list();

    const newReview = {
      id: crypto.randomUUID(),
      created_date: new Date().toISOString(),
      ...review,
    };

    const updated = [...list, newReview];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newReview;
  }
};
