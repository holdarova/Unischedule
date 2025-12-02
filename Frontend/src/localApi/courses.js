import coursesData from "@/Entities/Course.json";


export const Course = {
  list() {
    return Promise.resolve(coursesData);
  }
};
