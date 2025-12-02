import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { AlertTriangle, LayoutGrid, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import { Catalog } from "@/localApi/catalog";
import { Course } from "@/localApi/courses";
import { Registration } from "@/localApi/registration";
import { SavedSchedule } from "@/localApi/savedSchedule";
import { Preference } from "@/localApi/preferences";

import CourseSelection from "../components/registration/CourseSelection";
import WeeklyTimetable from "../components/registration/WeeklyTimetable";
import SelectedCourses from "../components/registration/SelectedCourses";

export default function RegistrationPage() {
  const [user] = useState({ email: "local@test.com" }); // mock user since no backend
  const [selectedBaseCode, setSelectedBaseCode] = useState(null);
  const [warning, setWarning] = useState(null);
  const [activeSchedule, setActiveSchedule] = useState(null);

  const queryClient = useQueryClient();

  /** -------------------------
   *   LOAD ALL LOCAL DATA
   *  ------------------------- */

  const { data: allCourses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: () => Course.list(),
  });

  const { data: catalog = [] } = useQuery({
    queryKey: ["catalog"],
    queryFn: () => Catalog.list(),
  });

  const { data: savedSchedules = [] } = useQuery({
    queryKey: ["savedSchedules"],
    queryFn: () => SavedSchedule.list(),
  });

  const safeSavedSchedules = Array.isArray(savedSchedules)
  ? savedSchedules
  : Object.values(savedSchedules || {});

  const { data: registrations = [] } = useQuery({
    queryKey: ["registrations"],
    queryFn: () => Registration.list(),
  });

  /** -------------------------
   *   MUTATIONS (LOCAL CRUD)
   *  ------------------------- */

  const registerMutation = useMutation({
    mutationFn: (course) =>
      Registration.add({
        course_id: course.id,
        course_code: course.code,
        course_name: course.name,
        status: "registered",
      }),
    onSuccess: () => queryClient.invalidateQueries(["registrations"]),
  });

  const unregisterMutation = useMutation({
    mutationFn: (id) => Registration.remove(id),
    onSuccess: () => queryClient.invalidateQueries(["registrations"]),
  });

  const removeCatalogMutation = useMutation({
    mutationFn: (id) => Catalog.remove(id),
    onSuccess: () => queryClient.invalidateQueries(["catalog"]),
  });

  const activateScheduleMutation = useMutation({
    mutationFn: (scheduleId) => SavedSchedule.activate(scheduleId),
    onSuccess: () => queryClient.invalidateQueries(["savedSchedules"]),
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (scheduleId) => SavedSchedule.remove(scheduleId),
    onSuccess: () => queryClient.invalidateQueries(["savedSchedules"]),
  });

  /** -------------------------
   *  ACTIVE SCHEDULE HANDLING
   *  ------------------------- */

  useEffect(() => {
    setActiveSchedule(savedSchedules.find((s) => s.is_active) || null);
  }, [savedSchedules]);

  /** -------------------------
   *  COURSE LISTS
   *  ------------------------- */

  const catalogCourses = catalog
    .map((c) => allCourses.find((course) => course.id === c.course_id))
    .filter(Boolean);

  const registeredCourses = registrations
    .filter((r) => r.status === "registered")
    .map((r) => allCourses.find((c) => c.id === r.course_id))
    .filter(Boolean);

  const getAvailableSections = (baseCode) => {
    if (!baseCode) return [];
    return allCourses.filter(
      (c) =>
        c.base_code === baseCode &&
        !registrations.some((r) => r.course_id === c.id && r.status === "registered")
    );
  };

  /** -------------------------
   *   CAMPUS CONFLICT CHECKER
   *  ------------------------- */

  const checkCampusConflict = (newCourse) => {
    const conflicts = [];

    newCourse.schedule.forEach((newSlot) => {
      registeredCourses.forEach((existing) => {
        if (existing.campus !== newCourse.campus) {
          existing.schedule.forEach((oldSlot) => {
            if (oldSlot.day === newSlot.day) {
              const newStart = parseInt(newSlot.start_time.replace(":", ""));
              const oldEnd = parseInt(oldSlot.end_time.replace(":", ""));

              if (Math.abs(newStart - oldEnd) < 100) {
                conflicts.push({
                  day: newSlot.day,
                  course1: existing.code,
                  course2: newCourse.code,
                  campus1: existing.campus,
                  campus2: newCourse.campus,
                });
              }
            }
          });
        }
      });
    });

    return conflicts;
  };

  /** -------------------------
   *   USER ACTION HANDLERS
   *  ------------------------- */

  const handleSelectSection = (course) => {
    const conflicts = checkCampusConflict(course);

    if (conflicts.length > 0) {
      const c = conflicts[0];
      setWarning(
        `⚠️ Warning: ${c.course1} (${c.campus1}) and ${c.course2} (${c.campus2}) on ${c.day} are too close together.`
      );
    } else {
      setWarning(null);
    }

    registerMutation.mutate(course);
  };

  const handleRemoveCourse = (course) => {
    const reg = registrations.find((r) => r.course_id === course.id);
    if (reg) unregisterMutation.mutate(reg.id);
  };

  const handleRemoveFromCatalog = (course) => {
    const item = catalog.find((c) => c.course_id === course.id);
    if (item) removeCatalogMutation.mutate(item.id);
    setSelectedBaseCode(null);
  };

  const handleLoadSchedule = async (scheduleId) => {
    await activateScheduleMutation.mutateAsync(scheduleId);

    // Clear current registrations
    registrations.forEach((r) => unregisterMutation.mutate(r.id));

    const selected = savedSchedules.find((s) => s.id === scheduleId);

    if (selected?.courses) {
      selected.courses.forEach((c) => {
        const course = allCourses.find((k) => k.id === c.course_id);
        if (course) registerMutation.mutate(course);
      });
    }
  };

  /** -------------------------
   *           UI
   *  ------------------------- */

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="max-w-[1800px] mx-auto">
        {/* HEADER */}
        <div className="mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
              Course Registration
            </h1>
            <p className="text-gray-600">
              Click a course to view all available sections.
            </p>
          </div>

          {savedSchedules.length > 0 && (
            <div className="flex items-center gap-3">
              <LayoutGrid className="w-5 h-5 text-emerald-600" />

              <Select
                value={activeSchedule?.id || ""}
                onValueChange={handleLoadSchedule}
              >
                <SelectTrigger className="w-48 bg-white border-gray-200 text-gray-900">
                  <SelectValue placeholder="Select schedule" />
                </SelectTrigger>
                <SelectContent>
                  {savedSchedules.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {activeSchedule && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteScheduleMutation.mutate(activeSchedule.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}
        </div>

        {/* WARNING */}
        {warning && (
          <Alert className="mb-4 border-2 border-amber-500 bg-amber-50">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <AlertDescription className="text-amber-800 font-medium">
              {warning}
            </AlertDescription>
          </Alert>
        )}

        {/* MAIN GRID */}
        <div className="grid lg:grid-cols-[300px_1fr] gap-6">
          {/* LEFT PANEL */}
          <div className="space-y-6">
            {/* Catalog */}
            <div className="rounded-2xl border-2 border-gray-200 bg-white shadow-lg">
              <div className="p-4 border-b-2 border-gray-200 flex justify-between items-center bg-emerald-600">
                <h3 className="text-lg font-bold text-white">My Catalog</h3>
                <Link to={createPageUrl("Courses")}>
                  <Button size="sm" className="bg-white text-emerald-600 text-xs">
                    Browse +
                  </Button>
                </Link>
              </div>

              <div className="p-4 max-h-[400px] overflow-y-auto">
                <CourseSelection
                  catalogCourses={catalogCourses}
                  selectedBaseCode={selectedBaseCode}
                  onSelectBaseCode={setSelectedBaseCode}
                  onRemoveFromCatalog={handleRemoveFromCatalog}
                  registeredCourseIds={registeredCourses.map((c) => c.id)}
                />
              </div>
            </div>

            {/* Registered list */}
            <SelectedCourses
              courses={registeredCourses}
              onRemove={handleRemoveCourse}
            />
          </div>

          {/* RIGHT PANEL — TIMETABLE */}
          <WeeklyTimetable
            registeredCourses={registeredCourses}
            availableSections={
              selectedBaseCode ? getAvailableSections(selectedBaseCode) : []
            }
            onSelectSection={handleSelectSection}
          />
        </div>
      </div>
    </div>
  );
}
