import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from 'axios';

import { auth } from "@/localApi/auth";
import { Course } from "@/localApi/courses";
import { Registration } from "@/localApi/registration";
import { SchedulePreference } from "@/localApi/schedulePreference";
import { SavedSchedule } from "@/localApi/savedSchedule";

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectItem, SelectContent, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

import { ChevronLeft, ChevronRight, Sparkles, Loader2 } from "lucide-react";
import CalendarTimeSelector from "../components/generate/CalendarTimeSelector";
import PrioritySelector from "../components/generate/PrioritySelector";
import GeneratedSchedule from "../components/generate/GeneratedSchedule";

const DAY_TO_INDEX = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
};

// Put the fixed buildTimeIntervals here
const buildTimeIntervals = (slots = {}) => {
  const entries = Object.entries(slots)
    .map(([key, preference]) => {
      const parts = key.split("-");
      const day = parts[0];
      const hourStr = parts[1];

      // Handle both formats: "Monday-9" (old) and "Monday-9-30" (new)
      const minuteStr = parts[2];
      const minute = minuteStr !== undefined ? Number(minuteStr) : 0;

      return {
        day,
        hour: Number(hourStr),
        minute,
        preference
      };
    })
    .filter(({ preference }) => preference > 0);

  const groupedByDay = entries.reduce((acc, cur) => {
    if (!acc[cur.day]) acc[cur.day] = [];
    acc[cur.day].push(cur);
    return acc;
  }, {});

  const intervals = [];

  Object.entries(groupedByDay).forEach(([day, items]) => {
    const sorted = items.sort((a, b) => {
      if (a.hour !== b.hour) return a.hour - b.hour;
      return a.minute - b.minute;
    });

    let startHour = sorted[0].hour;
    let startMinute = sorted[0].minute;
    let endHour = sorted[0].hour;
    let endMinute = sorted[0].minute;
    let preference = sorted[0].preference;

    for (let i = 1; i < sorted.length; i += 1) {
      const { hour, minute, preference: pref } = sorted[i];

      // Check if consecutive and same preference
      // Handle both 30-min slots (new) and 60-min slots (old)
      const prevTotalMinutes = endHour * 60 + endMinute;
      const currTotalMinutes = hour * 60 + minute;
      const timeDiff = currTotalMinutes - prevTotalMinutes;

      const isConsecutive = (timeDiff === 30 || timeDiff === 60) && pref === preference;

      if (isConsecutive) {
        endHour = hour;
        endMinute = minute;
      } else {
        // Calculate end time
        const slotDuration = endMinute === 30 ? 30 : 60;
        const finalEndMinutes = endHour * 60 + endMinute + slotDuration;
        const finalEndHour = Math.floor(finalEndMinutes / 60);
        const finalEndMin = finalEndMinutes % 60;

        intervals.push({
          dayOfWeek: DAY_TO_INDEX[day] ?? 0,
          startTime: `${String(startHour).padStart(2, "0")}:${String(startMinute).padStart(2, "0")}`,
          endTime: `${String(finalEndHour).padStart(2, "0")}:${String(finalEndMin).padStart(2, "0")}`,
          preference
        });

        startHour = hour;
        startMinute = minute;
        endHour = hour;
        endMinute = minute;
        preference = pref;
      }
    }

    // Push final interval
    const slotDuration = endMinute === 30 ? 30 : 60;
    const finalEndMinutes = endHour * 60 + endMinute + slotDuration;
    const finalEndHour = Math.floor(finalEndMinutes / 60);
    const finalEndMin = finalEndMinutes % 60;

    intervals.push({
      dayOfWeek: DAY_TO_INDEX[day] ?? 0,
      startTime: `${String(startHour).padStart(2, "0")}:${String(startMinute).padStart(2, "0")}`,
      endTime: `${String(finalEndHour).padStart(2, "0")}:${String(finalEndMin).padStart(2, "0")}`,
      preference
    });
  });

  return intervals;
};



const formatCategoryPreferences = (categories) =>
  categories.map((category) => ({
    category,
    preference: 1
  }));

const DAY_LOOKUP = {
  "1": "Monday",
  "2": "Tuesday",
  "3": "Wednesday",
  "4": "Thursday",
  "5": "Friday",
  "6": "Saturday",
  "7": "Sunday",
};

const CAMPUS_LOOKUP = {
  1: "HSSC",
  2: "NSC",
  3: "iCampus",
};

const LANGUAGE_OPTIONS = [
  { label: "Any", value: "any" },
  { label: "English", value: "english" },
  { label: "Korean", value: "korean" },
];

const CAMPUS_OPTIONS = [
  { label: "Any", value: 0 },
  { label: "HSSC", value: 1 },
  { label: "NSC", value: 2 },
  { label: "iCampus", value: 3 },
  { label: "Any but HSSC", value: -1 },
  { label: "Any but NSC", value: -2 },
  { label: "Any but iCampus", value: -3 },
];

export default function Generate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

  const [user, setUser] = useState(null);
  const [step, setStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [allGeneratedSchedules, setAllGeneratedSchedules] = useState([]); // Store all 3 options
  const [selectedScheduleIndex, setSelectedScheduleIndex] = useState(0); // Which option is currently displayed
  const [majorsList, setMajorsList] = useState([]);
  const [majorQuery, setMajorQuery] = useState("");
  const [showMajorSuggestions, setShowMajorSuggestions] = useState(false);

  const [preferences, setPreferences] = useState({
    desiredCredits: 15,
    desiredMajorCredits: 12,
    classTypes: "balanced",
    timeSelections: {},
    categories: [],
    languagePreference: "any",
    campusPreference: 0,
    major: "",
  });

  // Load local user
  useEffect(() => {
    const u = auth.me();
    setUser(u);
  }, []);

  useEffect(() => {
    const fetchMajors = async () => {
      try {
        const res = await axios.get(`${baseUrl}/courses/majors`, {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        });
        setMajorsList(res.data || []);
      } catch (err) {
        console.error("Error fetching majors", err);
      }
    };

    fetchMajors();
  }, [baseUrl]);

  const [categoryList, setCategoryList] = useState([]);

  useEffect(() => {
    axios.get(
      `${baseUrl}/courses/categories`,
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    ).then((response) => {
      setCategoryList(response.data);
      console.log(response.data);
    }).catch((error) => {
      console.error("Error retrieving categories", error);
    });
  }, [baseUrl]);

  // Load all Courses
  const { data: allCourses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: () => Course.list()
  });

  // Load existing registrations
  const { data: registrations = [] } = useQuery({
    queryKey: ["registrations"],
    queryFn: () => Registration.list()
  });

  // Load saved schedules
  const { data: savedSchedules = [] } = useQuery({
    queryKey: ["savedSchedules"],
    queryFn: () => SavedSchedule.list()
  });

  // Save user preferences
  const savePreferenceMutation = useMutation({
    mutationFn: (data) => SchedulePreference.add(data),
    onSuccess: () => queryClient.invalidateQueries(["preferences"])
  });

  // Save generated schedule
  const saveScheduleMutation = useMutation({
    mutationFn: (data) => SavedSchedule.add(data),
    onSuccess: () => queryClient.invalidateQueries(["savedSchedules"])
  });

  // Next step validation
  const handleNext = () => {
    const hasAvailability = Object.values(preferences.timeSelections || {}).some((v) => v > 0);

    if (step === 1 && !preferences.desiredCredits) return alert("Enter credits");
    if (step === 2 && preferences.categories.length === 0)
      return alert("Select at least 1 category");
    if (step === 3 && !hasAvailability)
      return alert("Select at least 1 time block");

    setStep(step + 1);
  };

  const handleBack = () => setStep(step - 1);

  const handleToggleCategory = (category) => {
    console.log("Toggling category:", category);
    setPreferences((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((c) => c !== category)
        : [...prev.categories, category],
    }));
  };

  const updateTimeSelections = (next) => {
    setPreferences((prev) => {
      const nextSelections =
        typeof next === "function" ? next(prev.timeSelections || {}) : next;
      return { ...prev, timeSelections: nextSelections };
    });
  };

  // -----------------------------
  // SCHEDULE GENERATION
  // -----------------------------
  const handleGenerate = async () => {
    setIsGenerating(true);

    // 1) Save preferences locally
    await savePreferenceMutation.mutateAsync({
      created_by: user?.email || "local_user",
      preferences,
      semester: "Fall 2024",
      created_date: new Date().toISOString()
    });

    const targetCredits = preferences.desiredCredits;
    const payload = {
      credits: targetCredits,
      major_credits: preferences.desiredMajorCredits,
      time_interval_preferences: buildTimeIntervals(preferences.timeSelections),
      timeslot_weight: 1,
      category_preferences: formatCategoryPreferences(preferences.categories),
      subject_weight: 0.2,
      professor_preferences: [],
      campus_preference: Number(preferences.campusPreference) || 0,
      maximum_courses_per_day: 10,
      language_preference:
        preferences.languagePreference === "korean"
          ? 1
          : preferences.languagePreference === "english"
          ? 2
          : 0,
      course_exclusion_list: [],
      major_id: preferences.major || 0
    };

    // 🔥 DEBUG: Log what we're sending
    console.log("📤 Sent to backend:", payload);
    console.log("📤 Time intervals:", payload.time_interval_preferences);
    console.log("📤 Categories:", payload.category_preferences);

    try {
      const response = await axios.post(
        `${baseUrl}/courses/generate`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        }
      );

      // 🔥 DEBUG: Log what we received
      console.log("📥 Backend response:", response.data);
      console.log("📥 Response type:", typeof response.data);
      console.log("📥 Is array?:", Array.isArray(response.data));
      console.log("📥 First item:", response.data?.[0]);

      const normalizeSchedules = (rawSchedules = []) =>
        rawSchedules.map((schedule = []) =>
          schedule.map((course) => {
            const courseCode = course.courseCode;
            const placements = course.timeRoomPlacements || [];

            const normalizedSchedule = placements.map((slot) => ({
              day: DAY_LOOKUP[slot.day_of_week] || "Monday",
              start_time: (slot.start_time ?? "").toString().slice(0, 5),
              end_time: (slot.end_time ?? "").toString().slice(0, 5),
              room: slot.classroom || "N/A",
            }));

            return {
              id: course.id,
              code: courseCode,
              base_code: course.short_course_code || courseCode,
              name: course.name_english || course.name_korean || courseCode,
              description: course.description_english || course.description_korean || "",
              campus: CAMPUS_LOOKUP[course.campus] || "Unknown",
              credits: Number(course.credits) || 0,
              schedule: normalizedSchedule,
              instructor: course.instructor_name || (course.instructor_id ? `Instructor ${course.instructor_id}` : "TBD"),
              majors: (course.majors || []).map((m) => m.major_name || m.major_code),
            };
          })
        );

      const normalized = normalizeSchedules(response.data);
      console.log("✅ Normalized schedules:", normalized);
      console.log("✅ First schedule:", normalized[0]);

      if (!normalized.length || !normalized[0].length) {
        console.error("❌ Empty schedule received");

        // Provide helpful feedback based on what was sent
        const categoryCount = payload.category_preferences.length;
        const timeSlotCount = payload.time_interval_preferences.length;

        let message = "⚠️ No valid schedule found.\n\n";

        if (categoryCount > 20) {
          message += "💡 Try selecting fewer categories (10-15 is optimal).\n";
        }
        if (timeSlotCount > 50) {
          message += "💡 Try selecting fewer time slots or larger time blocks.\n";
        }
        if (categoryCount < 3) {
          message += "💡 Try selecting more categories to give more options.\n";
        }
        if (timeSlotCount < 10) {
          message += "💡 Try selecting more time slots for flexibility.\n";
        }

        message += "\n✨ Recommendation: Select 8-15 categories and paint broad time blocks (morning/afternoon).";

        alert(message);
        setStep(3);
      } else {
        console.log("✅ Generated", normalized.length, "schedule options");
        setAllGeneratedSchedules(normalized); // Save all options
        setSelectedScheduleIndex(0); // Start with first option
        setStep(5);
      }
    } catch (error) {
      console.error("❌ Error generating schedule:", error);
      console.error("❌ Error response:", error.response?.data);
      console.error("❌ Error status:", error.response?.status);
      alert(`Error generating schedule: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveSchedule = async () => {
    const currentSchedule = allGeneratedSchedules[selectedScheduleIndex];
    const nextName = `Option ${savedSchedules.length + 1}`;

    await saveScheduleMutation.mutateAsync({
      name: nextName,
      created_by: user?.email || "local_user",
      semester: "Fall 2024",
      is_active: savedSchedules.length === 0, // First saved schedule is active
      courses: currentSchedule,
      total_credits: currentSchedule.reduce((sum, c) => sum + c.credits, 0),
      created_date: new Date().toISOString()
    });

    alert(`✅ ${nextName} saved successfully!`);
    navigate("/Registration");
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-5xl mx-auto">

        {/* HEADER */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Schedule Generator
          </h1>
          <p className="text-gray-600">Build a schedule that matches your preferences</p>
        </div>

        {/* PROGRESS */}
        {step < 5 && (
          <div className="mb-6">
            <div className="flex justify-between">
              <span className="text-sm text-gray-700">Step {step} of 4</span>
              <span className="text-sm text-gray-700">
                {Math.round((step / 4) * 100)}%
              </span>
            </div>
            <Progress value={(step / 4) * 100} />
          </div>
        )}

        {/* STEP CONTENT */}
        <div className="mb-8">
          {/* STEP 1 */}
          {step === 1 && (
            <Card className="p-6">
              <CardHeader>
                <CardTitle>Basic Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">

                {/* credits */}
                <div>
                  <Label>Desired Credits</Label>
                  <Input
                    type="number"
                    min={1}
                    max={21}
                    value={preferences.desiredCredits}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        desiredCredits: parseInt(e.target.value),
                      })
                    }
                  />
                </div>

                {/* major credits */}
                <div>
                  <Label>Desired Major credits</Label>
                  <Input
                    type="number"
                    min={1}
                    max={21}
                    value={preferences.desiredMajorCredits}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        desiredMajorCredits: parseInt(e.target.value),
                      })
                    }
                  />
                </div>

                {/* language preference */}
                <div>
                  <Label>Preferred Language</Label>
                  <Select
                    value={preferences.languagePreference}
                    onValueChange={(v) =>
                      setPreferences({ ...preferences, languagePreference: v })
                    }
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* campus preference */}
                <div>
                  <Label>Preferred Campus</Label>
                  <Select
                    value={String(preferences.campusPreference)}
                    onValueChange={(v) =>
                      setPreferences({ ...preferences, campusPreference: Number(v) })
                    }
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      {CAMPUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={String(opt.value)}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* major */}
                <div className="relative">
                  <Label>Major</Label>
                  <Input
                    value={majorQuery}
                    placeholder="Type to search majors"
                    onChange={(e) => {
                      const val = e.target.value;
                      setMajorQuery(val);
                      setPreferences({ ...preferences, major: val });
                      setShowMajorSuggestions(true);
                    }}
                    onFocus={() => setShowMajorSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowMajorSuggestions(false), 120)}
                    className="rounded-xl"
                  />
                  {showMajorSuggestions && majorQuery.length >= 0 && (
                    <div className="absolute z-10 mt-1 w-full rounded-xl border bg-white shadow-lg max-h-60 overflow-y-auto">
                      {majorsList
                        .filter((m) =>
                          (m.name || m.major_name || m.majorName || "")
                            .toLowerCase()
                            .includes(majorQuery.toLowerCase())
                        )
                        .map((m) => {
                          const label = m.name || m.major_name || m.majorName;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              className="w-full text-left px-3 py-2 hover:bg-emerald-50"
                              onMouseDown={() => {
                                setPreferences({ ...preferences, major: m.id });
                                setMajorQuery(label);
                                setShowMajorSuggestions(false);
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      {majorsList.length === 0 && (
                        <div className="px-3 py-2 text-sm text-gray-500">No majors available</div>
                      )}
                    </div>
                  )}
                </div>

              </CardContent>
            </Card>
          )}

          {/* STEP 2 — Categories */}
          {step === 2 && (
            <Card className="p-6">
              <CardHeader>
                <CardTitle>Select Categories</CardTitle>
                <p className="text-sm text-gray-600 mt-2">
                  💡 <strong>Tip:</strong> Select 8-15 categories for best results. Too many may prevent finding a valid schedule.
                </p>
              </CardHeader>

              <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryList.map((category) => (
                  <div
                    key={category}
                    className={`p-4 border rounded-lg flex items-center gap-3 cursor-pointer ${
                      preferences.categories.includes(category)
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-gray-300"
                    }`}
                    onClick={() => handleToggleCategory(category)}
                  >
                    <Checkbox
                      checked={preferences.categories.includes(category)}
                    />
                    {category}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* STEP 3 — time blocks */}
          {step === 3 && (
            <Card className="p-6">
              <CardHeader>
                <CardTitle>Select Your Available Times</CardTitle>
                <p className="text-sm text-gray-600 mt-2">
                  💡 <strong>Tip:</strong> Paint broad time blocks (e.g., entire mornings/afternoons) for better results. Too specific may prevent finding schedules.
                </p>
              </CardHeader>
              <CardContent>
                <CalendarTimeSelector
                  slotValues={preferences.timeSelections}
                  onSlotsChange={updateTimeSelections}
                />
              </CardContent>
            </Card>
          )}

          {/* STEP 4 — priorities */}
          {step === 4 && (
            <Card className="p-6">
              <CardHeader>
                <CardTitle>Set Priorities</CardTitle>
              </CardHeader>
              <CardContent>
                <PrioritySelector
                  slotValues={preferences.timeSelections}
                  onSlotsChange={updateTimeSelections}
                />
              </CardContent>
            </Card>
          )}

          {/* STEP 5 — show results */}
          {step === 5 && allGeneratedSchedules.length > 0 && (
            <div className="space-y-6">
              {/* Schedule Options Switcher */}
              <Card className="p-6 bg-gradient-to-r from-emerald-50 to-green-50 border-2 border-emerald-600">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Generated Schedule Options
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      We found {allGeneratedSchedules.length} optimal schedules. Select one to view details.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {allGeneratedSchedules.map((_, index) => (
                      <Button
                        key={index}
                        onClick={() => setSelectedScheduleIndex(index)}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all ${
                          selectedScheduleIndex === index
                            ? "bg-emerald-600 text-white shadow-lg scale-105"
                            : "bg-white text-emerald-600 border-2 border-emerald-600 hover:bg-emerald-50"
                        }`}
                      >
                        Option {index + 1}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Schedule Stats */}
                <div className="mt-4 flex gap-4">
                  <div className="bg-white rounded-lg px-4 py-2 border border-emerald-200">
                    <p className="text-xs text-gray-600">Total Courses</p>
                    <p className="text-xl font-bold text-emerald-600">
                      {allGeneratedSchedules[selectedScheduleIndex].length}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg px-4 py-2 border border-emerald-200">
                    <p className="text-xs text-gray-600">Total Credits</p>
                    <p className="text-xl font-bold text-emerald-600">
                      {allGeneratedSchedules[selectedScheduleIndex].reduce((sum, c) => sum + c.credits, 0)}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Generated Schedule Display */}
              <GeneratedSchedule
                courses={allGeneratedSchedules[selectedScheduleIndex]}
                onSave={handleSaveSchedule}
                onRegenerate={() => {
                  setAllGeneratedSchedules([]);
                  setSelectedScheduleIndex(0);
                  setStep(1);
                }}
              />
            </div>
          )}
        </div>

        {/* NAVIGATION BUTTONS */}
        {step < 5 && (
          <div className="flex justify-between">
            <Button variant="outline" disabled={step === 1} onClick={handleBack}>
              <ChevronLeft size={16} className="mr-1" /> Back
            </Button>

            {step < 4 ? (
              <Button onClick={handleNext}>
                Next <ChevronRight size={16} className="ml-1" />
              </Button>
            ) : (
              <Button onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} className="mr-2" />
                    Generate Schedule
                  </>
                )}
              </Button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
