import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, LayoutGrid, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import CourseSelection from "../components/registration/CourseSelection";
import WeeklyTimetable from "../components/registration/WeeklyTimetable";
import SelectedCourses from "../components/registration/SelectedCourses";

export default function Registration() {
  const [user, setUser] = useState(null);
  const [selectedBaseCode, setSelectedBaseCode] = useState(null);
  const [warning, setWarning] = useState(null);
  const [activeSchedule, setActiveSchedule] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };
    fetchUser();
  }, []);

  const { data: allCourses } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list(),
    initialData: [],
  });

  const { data: catalog } = useQuery({
    queryKey: ['catalog'],
    queryFn: () => base44.entities.CourseCatalog.filter({ created_by: user?.email }),
    enabled: !!user,
    initialData: [],
  });

  const { data: savedSchedules } = useQuery({
    queryKey: ['schedules'],
    queryFn: () => base44.entities.SavedSchedule.filter({ created_by: user?.email }),
    enabled: !!user,
    initialData: [],
  });

  const { data: registrations } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => base44.entities.Registration.filter({ created_by: user?.email }),
    enabled: !!user,
    initialData: [],
  });

  const registerMutation = useMutation({
    mutationFn: (courseData) => base44.entities.Registration.create({
      course_id: courseData.id,
      course_code: courseData.code,
      course_name: courseData.name,
      status: 'registered',
      semester: 'Fall 2024'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      setSelectedBaseCode(null);
    },
  });

  const unregisterMutation = useMutation({
    mutationFn: (registrationId) => base44.entities.Registration.delete(registrationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
    },
  });

  const removeCatalogMutation = useMutation({
    mutationFn: (catalogId) => base44.entities.CourseCatalog.delete(catalogId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });

  const setActiveScheduleMutation = useMutation({
    mutationFn: async (scheduleId) => {
      await Promise.all(
        savedSchedules.map(s =>
          base44.entities.SavedSchedule.update(s.id, { is_active: false })
        )
      );
      await base44.entities.SavedSchedule.update(scheduleId, { is_active: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (scheduleId) => base44.entities.SavedSchedule.delete(scheduleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });

  useEffect(() => {
    const active = savedSchedules.find(s => s.is_active);
    if (active) {
      setActiveSchedule(active);
    }
  }, [savedSchedules]);

  const catalogCourses = catalog
    .map(cat => allCourses.find(c => c.id === cat.course_id))
    .filter(Boolean);

  const registeredCourses = registrations
    .filter(r => r.status === 'registered')
    .map(reg => allCourses.find(c => c.id === reg.course_id))
    .filter(Boolean);

  const getAvailableSections = (baseCode) => {
    if (!baseCode) return [];
    return allCourses.filter(c =>
      c.base_code === baseCode &&
      !registrations.some(r => r.course_id === c.id && r.status === 'registered')
    );
  };

  const checkCampusConflict = (newCourse) => {
    const conflicts = [];

    newCourse.schedule.forEach(newSlot => {
      registeredCourses.forEach(existing => {
        if (existing.campus !== newCourse.campus) {
          existing.schedule.forEach(existingSlot => {
            if (existingSlot.day === newSlot.day) {
              const newStart = parseInt(newSlot.start_time.replace(':', ''));
              const newEnd = parseInt(newSlot.end_time.replace(':', ''));
              const existingStart = parseInt(existingSlot.start_time.replace(':', ''));
              const existingEnd = parseInt(existingSlot.end_time.replace(':', ''));

              const timeDiff = Math.abs(newStart - existingEnd);

              if (timeDiff < 100) {
                conflicts.push({
                  day: newSlot.day,
                  course1: existing.code,
                  course2: newCourse.code,
                  campus1: existing.campus,
                  campus2: newCourse.campus
                });
              }
            }
          });
        }
      });
    });

    return conflicts;
  };

  const handleSelectSection = (section) => {
    const conflicts = checkCampusConflict(section);

    if (conflicts.length > 0) {
      const conflict = conflicts[0];
      setWarning(
        `⚠️ Warning: ${conflict.course1} (${conflict.campus1}) and ${conflict.course2} (${conflict.campus2}) are on the same day (${conflict.day}) with less than 1 hour gap. This may be difficult to attend.`
      );
    } else {
      setWarning(null);
    }

    registerMutation.mutate(section);
  };

  const handleRemoveCourse = (course) => {
    const registration = registrations.find(r => r.course_id === course.id);
    if (registration) {
      unregisterMutation.mutate(registration.id);
    }
    setWarning(null);
  };

  const handleRemoveFromCatalog = (course) => {
    const catalogItem = catalog.find(c => c.course_id === course.id);
    if (catalogItem) {
      removeCatalogMutation.mutate(catalogItem.id);
    }
    setSelectedBaseCode(null);
  };

  const handleLoadSchedule = async (scheduleId) => {
    await setActiveScheduleMutation.mutateAsync(scheduleId);
    const schedule = savedSchedules.find(s => s.id === scheduleId);

    await Promise.all(
      registrations.map(r => unregisterMutation.mutateAsync(r.id))
    );

    if (schedule?.courses) {
      for (const courseRef of schedule.courses) {
        const course = allCourses.find(c => c.id === courseRef.course_id);
        if (course) {
          await registerMutation.mutateAsync(course);
        }
      }
    }
  };

  const handleDeleteSchedule = (scheduleId) => {
    if (confirm('Are you sure you want to delete this schedule?')) {
      deleteScheduleMutation.mutate(scheduleId);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="max-w-[1800px] mx-auto">
        <div className="mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
              Course Registration
            </h1>
            <p className="text-gray-600">Click on a course to see all available sections on the timetable</p>
          </div>

          {savedSchedules.length > 0 && (
            <div className="flex items-center gap-3">
              <LayoutGrid className="w-5 h-5 text-emerald-600" />
              <Select value={activeSchedule?.id || ""} onValueChange={handleLoadSchedule}>
                <SelectTrigger className="w-48 bg-white border-gray-200 text-gray-900">
                  <SelectValue placeholder="Select schedule" />
                </SelectTrigger>
                <SelectContent>
                  {savedSchedules.map(schedule => (
                    <SelectItem key={schedule.id} value={schedule.id}>
                      {schedule.name} {schedule.generated_by === 'auto' && '⚡'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {activeSchedule && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDeleteSchedule(activeSchedule.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}
        </div>

        {warning && (
          <Alert className="mb-4 border-2 border-amber-500 bg-amber-50">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <AlertDescription className="text-amber-800 font-medium">
              {warning}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-[300px_1fr] gap-6">
          <div className="space-y-6">
            <div className="rounded-2xl overflow-hidden border-2 border-gray-200 bg-white shadow-lg">
              <div className="p-4 border-b-2 border-gray-200 flex justify-between items-center bg-gradient-to-r from-emerald-600 to-green-600">
                <h3 className="text-lg font-bold text-white">My Catalog</h3>
                <Link to={createPageUrl("Courses")}>
                  <Button size="sm" className="bg-white text-emerald-600 hover:bg-gray-100 text-xs shadow-lg">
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
                  registeredCourseIds={registeredCourses.map(c => c.id)}
                />
              </div>
            </div>

            <SelectedCourses
              courses={registeredCourses}
              onRemove={handleRemoveCourse}
            />
          </div>

          <div>
            <WeeklyTimetable
              registeredCourses={registeredCourses}
              availableSections={selectedBaseCode ? getAvailableSections(selectedBaseCode) : []}
              onSelectSection={handleSelectSection}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
