import React, { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertTriangle, LayoutGrid, Trash2, X, GripVertical, MapPin, User, Award, Clock, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Catalog } from "@/localApi/catalog";
import { Course } from "@/localApi/courses";
import { Registration } from "@/localApi/registration";
import { SavedSchedule } from "@/localApi/savedSchedule";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const START_HOUR = 9;
const END_HOUR = 18;
const TIME_SLOTS = [];

for (let h = START_HOUR; h <= END_HOUR; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, "0")}:00`);
  if (h < END_HOUR || h === 18) {
    TIME_SLOTS.push(`${String(h).padStart(2, "0")}:30`);
  }
}

const timeToMinutes = (t) => {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const slotMatches = (slot, time) => {
  const slotMinutes = timeToMinutes(slot.start_time);
  const timeMinutes = timeToMinutes(time);
  return slotMinutes === timeMinutes;
};

function CourseSelection({
  catalogCourses,
  selectedBaseCode,
  onSelectBaseCode,
  onRemoveFromCatalog,
  registeredCourseIds,
  onDragStart,
  onDragEnd,
}) {
  if (!catalogCourses || catalogCourses.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-3 font-medium">Your catalog is empty</p>
        <p className="text-sm text-gray-400">Go to Courses page to add courses</p>
      </div>
    );
  }

  const grouped = {};
  catalogCourses.forEach((c) => {
    if (!grouped[c.base_code]) grouped[c.base_code] = [];
    grouped[c.base_code].push(c);
  });

  const groups = Object.entries(grouped);

  return (
    <div className="space-y-3">
      {groups.map(([baseCode, courseGroup]) => {
        const first = courseGroup[0];
        const isSelected = selectedBaseCode === baseCode;
        const isRegistered = courseGroup.some((c) =>
          registeredCourseIds.includes(c.code)
        );

        return (
          <div
            key={baseCode}
            draggable={!isRegistered}
            onDragStart={() => {
              if (!isRegistered) {
                onDragStart?.(first);
              }
            }}
            onDragEnd={() => {
              if (!isRegistered) {
                onDragEnd?.();
              }
            }}
          >
            <Card
              onClick={() =>
                !isRegistered &&
                onSelectBaseCode(isSelected ? null : baseCode)
              }
              className={`p-4 border-2 transition-all relative rounded-2xl group hover:shadow-lg ${
                isSelected
                  ? "border-emerald-500 bg-emerald-50 shadow-md"
                  : isRegistered
                  ? "opacity-50 border-gray-300 cursor-not-allowed bg-gray-50"
                  : "border-emerald-300 hover:border-emerald-500 cursor-grab active:cursor-grabbing bg-white"
              }`}
            >
              <div className="flex items-start gap-3">
                {!isRegistered && <GripVertical className="w-5 h-5 text-emerald-600 mt-1 group-hover:text-emerald-700" />}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-gray-900 text-base">
                      {first.base_code}
                    </h3>
                    <Badge className="text-xs bg-gradient-to-r from-emerald-500 to-green-500 text-white border-0 font-semibold">
                      {courseGroup.length} section{courseGroup.length > 1 ? "s" : ""}
                    </Badge>
                  </div>

                  <p className="text-sm text-gray-600 line-clamp-2">
                    {first.name}
                  </p>
                </div>
              </div>

              <Button
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 text-gray-400 hover:text-red-600 hover:bg-red-50 w-8 h-8 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveFromCatalog?.(first);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </Card>
          </div>
        );
      })}
    </div>
  );
}

function SelectedCourses({ courses, onRemove }) {
  return (
    <div className="rounded-3xl overflow-hidden border-2 border-purple-600 shadow-lg bg-white">
      <div className="p-5 border-b-2 border-purple-700 bg-gradient-to-r from-purple-600 to-pink-600">
        <h3 className="text-lg font-bold text-white flex items-center justify-between">
          <span>Selected Courses</span>
          <Badge className="bg-black text-purple-600 font-bold px-3 py-1">
            {courses.length}
          </Badge>
        </h3>
      </div>

      <div className="p-4 space-y-3 max-h-[700px] overflow-y-auto">
        {courses.length === 0 ? (
          <p className="text-gray-500 text-center py-12 font-medium">No courses selected yet</p>
        ) : (
          courses.map(course => (
            <Card
              key={course.code}
              className="p-4 border-2 border-gray-200 rounded-2xl hover:border-purple-400 transition-all hover:shadow-md bg-white group"
            >
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-bold text-gray-900 text-base">{course.code}</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{course.name}</p>

                  <div className="space-y-2 mb-3">
                    {course.schedule?.map((slot, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-gray-600 bg-gradient-to-r from-purple-50 to-pink-50 px-3 py-2 rounded-xl border border-purple-200">
                        <Clock className="w-3 h-3 text-purple-600" />
                        <span className="font-semibold text-gray-900">{slot.day.substring(0, 3)}</span>
                        <span className="text-purple-600 font-bold">{slot.start_time}-{slot.end_time}</span>
                        <span className="text-gray-500">• Room {slot.room}</span>
                      </div>
                    ))}
                  </div>

                  <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 font-semibold">
                    <MapPin className="w-3 h-3 mr-1" />
                    {course.campus}
                  </Badge>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => onRemove(course)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function WeeklyTimetable({
  registeredCourses = [],
  highlightedSections = [],
  onDropSection,
  onCourseClick,
}) {
  const [dragOverSlot, setDragOverSlot] = useState(null);

  const getRegisteredForSlot = (day, time) => {
    return registeredCourses.find((course) =>
      course.schedule?.some((s) => s.day === day && slotMatches(s, time))
    );
  };

  const getHighlightedForSlot = (day, time) => {
    return highlightedSections.find((course) =>
      course.schedule?.some((s) => s.day === day && slotMatches(s, time))
    );
  };

  return (
    <div className="rounded-3xl overflow-hidden border-2 border-gray-200 bg-white shadow-xl">
      <div className="p-6 border-b-2 border-gray-100 bg-gradient-to-r from-emerald-600 to-green-600">
        <h2 className="text-3xl font-bold text-white">Weekly Timetable</h2>
        <p className="text-sm text-emerald-50 mt-2 font-medium">
          Drag from catalog → drop on highlighted slots to register
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[1200px] p-4">
          {/* Header Row */}
          <div className="grid grid-cols-[100px_repeat(6,1fr)] gap-3 mb-3">
            <div className="p-3 font-bold text-gray-500 text-sm">Time</div>
            {DAYS.map((day) => (
              <div
                key={day}
                className="text-center p-3 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200"
              >
                <div className="font-bold text-gray-900 text-base">{day.slice(0, 3)}</div>
                <div className="text-xs text-gray-500 font-medium">{day}</div>
              </div>
            ))}
          </div>

          {/* Time Slots */}
          {TIME_SLOTS.map((time) => {
            const hour = parseInt(time.split(':')[0]);
            const isLunchTime = hour === 12;

            return (
              <div key={time} className="grid grid-cols-[100px_repeat(6,1fr)] gap-3 mb-3">
                <div className={`p-3 text-sm font-semibold rounded-xl flex items-center ${isLunchTime ? 'bg-amber-50 text-amber-700' : 'text-gray-600'}`}>
                  <div>
                    {time}
                    {isLunchTime && <div className="text-xs font-normal text-amber-600 mt-1">Lunch</div>}
                  </div>
                </div>

                {DAYS.map((day) => {
                  const registered = getRegisteredForSlot(day, time);
                  const highlighted = getHighlightedForSlot(day, time);
                  const isDragOver = dragOverSlot === `${day}-${time}`;

                  return (
                    <div
                      key={`${day}-${time}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (highlighted) {
                          setDragOverSlot(`${day}-${time}`);
                        }
                      }}
                      onDragLeave={() => {
                        setDragOverSlot(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverSlot(null);

                        if (highlighted) {
                          onDropSection?.(highlighted);
                        }
                      }}
                      className={`min-h-[64px] rounded-2xl border-2 transition-all flex items-center justify-center ${
                        registered
                          ? "bg-gradient-to-br from-emerald-500 to-green-600 border-emerald-600 cursor-pointer hover:shadow-lg hover:scale-[1.02]"
                          : isDragOver && highlighted
                          ? "bg-emerald-400 border-emerald-500 shadow-xl scale-105"
                          : highlighted
                          ? "bg-emerald-100 border-emerald-400 border-dashed animate-pulse cursor-pointer"
                          : "bg-gray-50 border-gray-200 hover:bg-gray-100"
                      }`}
                      onClick={() => {
                        if (registered) {
                          onCourseClick?.(registered);
                        } else if (!registered && highlighted) {
                          onDropSection?.(highlighted);
                        }
                      }}
                    >
                      {registered && (
                        <div className="text-white text-center px-3 py-2">
                          <p className="font-bold text-sm mb-1">{registered.code}</p>
                          <p className="text-xs text-emerald-100 mb-1">
                            {registered.schedule?.find((s) => s.day === day)?.room}
                          </p>
                          <Badge className="bg-white/20 text-white border-white/30 text-[10px] font-semibold">
                            <MapPin className="w-2 h-2 mr-1" />
                            {registered.campus}
                          </Badge>
                        </div>
                      )}

                      {!registered && highlighted && (
                        <div className="text-emerald-700 font-bold text-xs text-center px-2">
                          <div className="mb-1">{highlighted.code}</div>
                          <div className="text-[10px] text-emerald-600">
                            Drop here
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function RegistrationPage() {
  const queryClient = useQueryClient();
  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

  const [selectedBaseCode, setSelectedBaseCode] = useState(null);
  const [warning, setWarning] = useState(null);
  const [activeSchedule, setActiveSchedule] = useState(null);
  const [draggedCatalogCourse, setDraggedCatalogCourse] = useState(null);
  const [selectedCourseDetail, setSelectedCourseDetail] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  const { data: allCourses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const response = await fetch(`${baseUrl}/courses/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          searchTerm: "",
          category: null,
          collegeId: null,
          majorId: null,
          courseLanguage: null,
          credits: 0,
          daysOfWeek: [],
          campus: 0,
          timeOfDay: "ALL",
        }),
      });

      if (!response.ok) throw new Error(`Failed to load courses`);

      const data = await response.json();
      const flattened = Object.values(data || {}).flat();

      const CAMPUS_LOOKUP = { 1: "HSSC", 2: "NSC", 3: "iCampus" };

      return flattened.map((course) => {
        const code = course.courseCode;
        const shortCode = course.shortCourseCode;
        const placements = course.timeRoomPlacements || [];

        const schedule = placements.map((slot) => ({
          day: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][
            (slot.day_of_week - 1 ?? 0)
          ] || "Monday",
          start_time: (slot.start_time ?? "").toString().slice(0, 5),
          end_time: (slot.end_time ?? "").toString().slice(0, 5),
          room: slot.classroom || "TBD",
        }));

        return {
          id: course.id || code,
          code,
          base_code: shortCode,
          name: course.name_english || course.name_korean || code,
          description: course.description_english || course.description_korean || "",
          campus: CAMPUS_LOOKUP[course.campus] || "Unknown",
          credits: Number(course.credits) || 0,
          schedule,
          instructor:
            (course.instructor && course.instructor.instructor_name) ||
            (course.instructor_id ? `Instructor ${course.instructor_id}` : "TBD"),
        };
      });
    },
  });

  const { data: catalog = [] } = useQuery({
    queryKey: ["catalog"],
    queryFn: () => Catalog.list(),
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ["registrations"],
    queryFn: () => Registration.list(),
  });

  const { data: savedSchedules = [] } = useQuery({
    queryKey: ["savedSchedules"],
    queryFn: () => SavedSchedule.list(),
  });

  useEffect(() => {
    setActiveSchedule(savedSchedules.find((s) => s.is_active) || null);
  }, [savedSchedules]);

  const catalogCourses = useMemo(() => {
    return catalog.map((c) => ({
      id: c.course_code,
      code: c.course_code,
      name: c.course_name,
      base_code: c.base_code,
    }));
  }, [catalog]);

  const registeredCourses = useMemo(() => {
    return registrations
      .filter((r) => r.status === "registered")
      .map((r) => allCourses.find((c) => c.code === r.course_code))
      .filter(Boolean);
  }, [registrations, allCourses]);

  const highlightedSections = useMemo(() => {
    if (!draggedCatalogCourse) return [];

    return allCourses.filter(
      (c) =>
        c.base_code === draggedCatalogCourse.base_code &&
        !registrations.some(
          (r) => r.course_code === c.code && r.status === "registered"
        )
    );
  }, [draggedCatalogCourse, allCourses, registrations]);

  const registerMutation = useMutation({
    mutationFn: (course) =>
      Registration.add({
        course_code: course.code,
        course_name: course.name,
        status: "registered",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries(["registrations"]);
      setDraggedCatalogCourse(null);
    },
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
    mutationFn: (id) => SavedSchedule.activate(id),
    onSuccess: () => queryClient.invalidateQueries(["savedSchedules"]),
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (id) => SavedSchedule.remove(id),
    onSuccess: () => queryClient.invalidateQueries(["savedSchedules"]),
  });

  const checkCampusConflict = (newCourse) => {
    const conflicts = [];

    newCourse.schedule?.forEach((newSlot) => {
      registeredCourses.forEach((existing) => {
        if (existing.campus !== newCourse.campus) {
          existing.schedule?.forEach((oldSlot) => {
            if (oldSlot.day === newSlot.day) {
              const newStart = parseInt(newSlot.start_time.replace(":", ""), 10);
              const oldEnd = parseInt(oldSlot.end_time.replace(":", ""), 10);
              if (Math.abs(newStart - oldEnd) < 100) {
                conflicts.push({
                  day: newSlot.day,
                  a: existing.code,
                  b: newCourse.code,
                });
              }
            }
          });
        }
      });
    });

    return conflicts;
  };

  const handleSelectSection = (course) => {
    const conflicts = checkCampusConflict(course);
    if (conflicts.length > 0) {
      setWarning(
        `⚠️ ${conflicts[0].a} and ${conflicts[0].b} are too close on ${conflicts[0].day}`
      );
    } else {
      setWarning(null);
    }
    registerMutation.mutate(course);
  };

  const handleDropSection = (course) => {
    const exists = registrations.some(
      (r) => r.course_code === course.code && r.status === "registered"
    );
    if (exists) return;
    handleSelectSection(course);
  };

  const handleRemoveCourse = (course) => {
    const reg = registrations.find((r) => r.course_code === course.code);
    if (reg) unregisterMutation.mutate(reg.id);
  };

  const handleRemoveFromCatalog = (course) => {
    const item = catalog.find((c) => c.course_code === course.code);
    if (item) removeCatalogMutation.mutate(item.id);
    setSelectedBaseCode(null);
  };

  const handleLoadSchedule = async (id) => {
    try {
      if (activeSchedule?.id === id) return;

      const schedule = savedSchedules.find((s) => String(s.id) === String(id));

      if (!schedule?.courses) {
        alert("Schedule not found or has no courses");
        return;
      }

      const currentRegs = [...registrations];
      for (const r of currentRegs) {
        await unregisterMutation.mutateAsync(r.id);
      }

      await queryClient.invalidateQueries(["registrations"]);
      await new Promise(resolve => setTimeout(resolve, 200));

      for (const c of schedule.courses) {
        const existsInCatalog = catalog.some(
          (cat) => cat.course_code === c.code
        );

        if (!existsInCatalog) {
          await Catalog.add({
            course_code: c.code,
            course_name: c.name,
            base_code: c.base_code,
          });
        }
      }

      await queryClient.invalidateQueries(["catalog"]);
      await new Promise(resolve => setTimeout(resolve, 200));

      for (const c of schedule.courses) {
        const course = allCourses.find((k) => k.code === c.code);
        if (course) {
          await registerMutation.mutateAsync(course);
        }
      }

      await activateScheduleMutation.mutateAsync(id);

    } catch (error) {
      console.error("Error loading schedule:", error);
      alert("Failed to load schedule. Please try again.");
    }
  };

  const handleDragStart = (course) => {
    setDraggedCatalogCourse(course);
    setSelectedBaseCode(course.base_code);
  };

  const handleDragEnd = () => {
    setDraggedCatalogCourse(null);
  };

  const handleCreateNewOption = async () => {
    const nextName = `Option ${savedSchedules.length + 1}`;

    try {
      await SavedSchedule.add({
        name: nextName,
        created_by: "local_user",
        semester: "Fall 2024",
        is_active: false,
        courses: [],
        total_credits: 0,
        created_date: new Date().toISOString()
      });

      await queryClient.invalidateQueries(["savedSchedules"]);
      alert(`✅ ${nextName} created! You can now add courses to it.`);
    } catch (error) {
      console.error("Error creating schedule:", error);
      alert("Failed to create schedule. Please try again.");
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="max-w-[1800px] mx-auto">
        <div className="mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Course Registration
            </h1>
            <p className="text-gray-600 text-lg mt-1">
              Drag from catalog → drop on timetable
            </p>
          </div>

          <div className="flex items-center gap-3">
            {savedSchedules.length > 0 && (
              <>
                <Select
                  value={activeSchedule?.id || ""}
                  onValueChange={handleLoadSchedule}
                >
                  <SelectTrigger className="w-52 h-12 rounded-2xl border-2">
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
                    variant="ghost"
                    onClick={() =>
                      deleteScheduleMutation.mutate(activeSchedule.id)
                    }
                    className="text-red-600 hover:bg-red-50 h-12 w-12 p-0 rounded-2xl"
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                )}
              </>
            )}

            <Link to={createPageUrl("Generate")}>
              <Button className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white h-12 px-6 rounded-2xl shadow-lg font-semibold">
                <LayoutGrid className="w-5 h-3 mr-2" />
                Generate Schedule
              </Button>
            </Link>

            <Button
              onClick={handleCreateNewOption}
              variant="outline"
              className="border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 h-12 px-6 rounded-2xl font-semibold"
            >
              <Plus className="w-5 h-2.5 mr-2" />
              New Option
            </Button>
          </div>
        </div>

        {warning && (
          <Alert className="border-2 border-amber-500 bg-amber-50 rounded-2xl">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <AlertDescription className="text-amber-900 font-medium">{warning}</AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-[360px_1fr] gap-6">
          <div className="space-y-6">
            <div className="rounded-3xl border-2 border-emerald-600 bg-white shadow-lg overflow-hidden">
              <div className="p-5 border-b-2 border-emerald-700 flex justify-between bg-gradient-to-r from-emerald-600 to-green-600">
                <h3 className="text-white font-bold text-lg">Course Catalog</h3>
                <Link to={createPageUrl("Courses")}>
                  <Button size="sm" className="bg-black text-emerald-600 hover:bg-emerald-50 font-semibold rounded-2xl shadow-sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Browse
                  </Button>
                </Link>
              </div>

              <div className="p-4 max-h-[600px] overflow-y-auto">
                <CourseSelection
                  catalogCourses={catalogCourses}
                  selectedBaseCode={selectedBaseCode}
                  onSelectBaseCode={setSelectedBaseCode}
                  onRemoveFromCatalog={handleRemoveFromCatalog}
                  registeredCourseIds={registeredCourses.map((c) => c.code)}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                />
              </div>
            </div>

            <SelectedCourses
              courses={registeredCourses}
              onRemove={handleRemoveCourse}
            />
          </div>

          <WeeklyTimetable
            registeredCourses={registeredCourses}
            highlightedSections={highlightedSections}
            onDropSection={handleDropSection}
            onCourseClick={(course) => {
              setSelectedCourseDetail(course);
              setDetailDialogOpen(true);
            }}
          />
        </div>
      </div>

      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="bg-white max-w-2xl rounded-3xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                {selectedCourseDetail?.code}
                <Badge className="bg-gradient-to-r from-emerald-500 to-green-500 text-white text-base px-4 py-1">
                  {selectedCourseDetail?.credits} Credits
                </Badge>
              </DialogTitle>

              <Button
                onClick={() => {
                  handleRemoveCourse(selectedCourseDetail);
                  setDetailDialogOpen(false);
                }}
                className="bg-red-600 hover:bg-red-700 rounded-2xl"
              >
                <X className="w-4 h-4 mr-2" />
                Remove
              </Button>
            </div>
          </DialogHeader>

          {selectedCourseDetail && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{selectedCourseDetail.name}</h3>
                <p className="text-gray-600">{selectedCourseDetail.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 border-2 border-gray-200 rounded-2xl hover:border-emerald-500 transition-colors">
                  <div className="flex items-center gap-2 text-emerald-600 mb-2">
                    <User className="w-5 h-5" />
                    <span className="text-sm font-bold">Instructor</span>
                  </div>
                  <p className="text-gray-900 font-semibold text-lg">{selectedCourseDetail.instructor}</p>
                </Card>

                <Card className="p-4 border-2 border-gray-200 rounded-2xl hover:border-emerald-500 transition-colors">
                  <div className="flex items-center gap-2 text-emerald-600 mb-2">
                    <MapPin className="w-5 h-5" />
                    <span className="text-sm font-bold">Campus</span>
                  </div>
                  <p className="text-gray-900 font-semibold text-lg">{selectedCourseDetail.campus}</p>
                </Card>

                <Card className="p-4 border-2 border-gray-200 rounded-2xl hover:border-emerald-500 transition-colors">
                  <div className="flex items-center gap-2 text-emerald-600 mb-2">
                    <Award className="w-5 h-5" />
                    <span className="text-sm font-bold">Credits</span>
                  </div>
                  <p className="text-gray-900 font-semibold text-lg">{selectedCourseDetail.credits}</p>
                </Card>

                <Card className="p-4 border-2 border-gray-200 rounded-2xl hover:border-emerald-500 transition-colors">
                  <div className="flex items-center gap-2 text-emerald-600 mb-2">
                    <Clock className="w-5 h-5" />
                    <span className="text-sm font-bold">Course Code</span>
                  </div>
                  <p className="text-gray-900 font-semibold text-lg">{selectedCourseDetail.base_code}</p>
                </Card>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 mb-3 text-lg">Schedule</h4>
                <div className="space-y-3">
                  {selectedCourseDetail.schedule?.map((slot, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl border-2 border-gray-200 bg-gradient-to-r from-emerald-50 to-green-50 flex justify-between items-center hover:border-emerald-500 transition-colors"
                    >
                      <span className="text-gray-900 font-bold text-lg">{slot.day}</span>
                      <span className="text-emerald-600 font-bold">{slot.start_time} - {slot.end_time}</span>
                      <span className="text-gray-600 font-medium">Room {slot.room}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
