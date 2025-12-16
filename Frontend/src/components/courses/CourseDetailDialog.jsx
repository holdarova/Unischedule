import React from "react";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Users,
  BookOpen,
  Award,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function CourseDetailDialog({
  course,
  open,
  onOpenChange,
  allCourses,
}) {
  if (!course) return null;

  // simple prerequisite finder: lower course numbers in same department
  const getPrerequisites = () => {
    const num = parseInt(course.code.match(/\d+/)?.[0] || "999", 10);

    return allCourses
      .filter((c) => {
        const cNum = parseInt(c.code.match(/\d+/)?.[0] || "999", 10);
        return (
          c.department === course.department &&
          cNum < num &&
          num - cNum <= 100
        );
      })
      .slice(0, 3);
  };

  const prerequisites = getPrerequisites();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* ✅ FIX 1: dialog itself does NOT scroll */}
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden bg-white border-2 border-emerald-600">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                {course.code}
              </DialogTitle>
              <h3 className="text-xl text-gray-700">{course.name}</h3>
            </div>

            <button
              onClick={() => onOpenChange(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader>

        {/* ✅ FIX 2: ONLY this section scrolls */}
        <div className="space-y-6 mt-4 overflow-y-auto max-h-[70vh] pr-2">
          {/* Course Info Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border-2 border-emerald-600 bg-emerald-50">
              <div className="flex items-center gap-2 text-emerald-700 mb-1">
                <Award className="w-4 h-4" />
                <span className="text-xs font-medium">Credits</span>
              </div>
              <p className="text-gray-900 font-bold text-lg">
                {course.credits}
              </p>
            </div>

            <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <MapPin className="w-4 h-4" />
                <span className="text-xs font-medium">Campus</span>
              </div>
              <p className="text-gray-900 font-bold text-sm">
                {course.campus}
              </p>
            </div>

            <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-xs font-medium">Capacity</span>
              </div>
              <p className="text-gray-900 font-bold text-sm">
                {course.enrolled}/{course.capacity}
              </p>
            </div>

            <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <BookOpen className="w-4 h-4" />
                <span className="text-xs font-medium">Department</span>
              </div>
              <p className="text-gray-900 font-bold text-xs">
                {course.department}
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">
              Course Description
            </h4>
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
              {course.description}
            </p>
          </div>

          {/* Prerequisites */}
          {prerequisites.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                Recommended Prerequisites
              </h4>

              <div className="space-y-2">
                {prerequisites.map((pr, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border-2 border-gray-300 bg-gray-50 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{pr.code}</p>
                      <p className="text-sm text-gray-600">{pr.name}</p>
                    </div>
                    <Badge
                      className="border-emerald-600 text-emerald-700"
                      variant="outline"
                    >
                      {pr.credits} Credits
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Schedule */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">
              Class Schedule
            </h4>
            <div className="space-y-2">
              {course.schedule?.map((slot, i) => (
                <div
                  key={i}
                  className="p-4 rounded-lg border-2 border-emerald-600 bg-emerald-50 flex justify-between flex-wrap gap-2"
                >
                  <span className="text-gray-900 font-medium">
                    {slot.day}
                  </span>
                  <span className="text-gray-700">
                    {slot.start_time} – {slot.end_time}
                  </span>
                  <span className="text-gray-600 text-sm">
                    Room {slot.room}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Instructor */}
          <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
            <p className="text-xs font-semibold text-gray-600 mb-1">
              INSTRUCTOR
            </p>
            <p className="text-gray-900 font-bold">
              {course.instructor}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
