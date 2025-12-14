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


const CATEGORY_OPTIONS = [
  { value: "medicine", label: "Medicine & Healthcare", icon: "🏥" },
  { value: "technology", label: "Technology & Engineering", icon: "💻" },
  { value: "business", label: "Business & Finance", icon: "💼" },
  { value: "arts", label: "Arts & Humanities", icon: "🎨" },
  { value: "sports", label: "Sports & Physical Education", icon: "⚽" },
  { value: "science", label: "Natural Sciences", icon: "🔬" },
  { value: "social", label: "Social Sciences", icon: "📚" },
  { value: "media", label: "Media & Communications", icon: "📱" },
];


const DAY_TO_INDEX = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
};

const buildTimeIntervals = (slots = {}) => {
  const entries = Object.entries(slots)
    .map(([key, preference]) => {
      const [day, hourStr] = key.split("-");
      return { day, hour: Number(hourStr), preference };
    })
    .filter(({ preference }) => preference > 0);

  const groupedByDay = entries.reduce((acc, cur) => {
    if (!acc[cur.day]) acc[cur.day] = [];
    acc[cur.day].push(cur);
    return acc;
  }, {});

  const intervals = [];

  Object.entries(groupedByDay).forEach(([day, items]) => {
    const sorted = items.sort((a, b) => a.hour - b.hour);

    let startHour = sorted[0].hour;
    let endHour = sorted[0].hour;
    let preference = sorted[0].preference;

    for (let i = 1; i < sorted.length; i += 1) {
      const { hour, preference: pref } = sorted[i];
      const isConsecutive = hour === endHour + 1 && pref === preference;

      if (isConsecutive) {
        endHour = hour;
      } else {
        intervals.push({
          dayOfWeek: DAY_TO_INDEX[day] ?? 0,
          startTime: `${String(startHour).padStart(2, "0")}:00`,
          endTime: `${String(endHour + 1).padStart(2, "0")}:00`,
          preference
        });

        startHour = hour;
        endHour = hour;
        preference = pref;
      }
    }

    intervals.push({
      dayOfWeek: DAY_TO_INDEX[day] ?? 0,
      startTime: `${String(startHour).padStart(2, "0")}:00`,
      endTime: `${String(endHour + 1).padStart(2, "0")}:00`,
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
  const [generatedCourses, setGeneratedCourses] = useState(null);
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
  }, []);
  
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
  // SCHEDULE GENERATION (NO AI)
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

    // 2) Organize courses by base_code
    const groupedByBaseCode = {};
    allCourses.forEach((course) => {
      if (!groupedByBaseCode[course.base_code]) {
        groupedByBaseCode[course.base_code] = [];
      }
      groupedByBaseCode[course.base_code].push(course);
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
      major: preferences.major || "Computer Science and Engineering"
    };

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

      const normalizeSchedules = (rawSchedules = []) =>
        rawSchedules.map((schedule = []) =>
          schedule.map((course) => {
            const courseCode = course.courseCode;
            const placements =
              course.timeRoomPlacements ||
              [];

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
      const firstSchedule = normalized[0] || [];

      if (!firstSchedule.length) {
        alert("?s???? No valid schedule found. Try selecting more time slots!");
        setStep(3);
      } else {
        setGeneratedCourses(firstSchedule);
        setStep(5);
      }
    } catch (error) {
      console.error("Error generating schedule", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveSchedule = async () => {
    const nextName = `Option ${savedSchedules.length + 1}`;

    await saveScheduleMutation.mutateAsync({
      name: nextName,
      created_by: user?.email || "local_user",
      semester: "Fall 2024",
      is_active: true,
      courses: generatedCourses,
      total_credits: generatedCourses.reduce((sum, c) => sum + c.credits, 0),
      created_date: new Date().toISOString()
    });

    alert("✅ Schedule saved!");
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
                {/* credits */}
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
                                setPreferences({ ...preferences, major: label });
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
              </CardHeader>

              <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryList.map((category) => (
                  <label
                    key={category.value}
                    className={`p-4 border rounded-lg flex items-center gap-3 cursor-pointer ${
                      preferences.categories.includes(category)
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-gray-300"
                    }`}
                  >
                    <Checkbox
                      checked={preferences.categories.includes(category)}
                      onChange={() => handleToggleCategory(category)}
                    />
                    {category}
                  </label>
                ))}
              </CardContent>
            </Card>
          )}

          {/* STEP 3 — time blocks */}
          {step === 3 && (
            <Card className="p-6">
              <CardHeader>
                <CardTitle>Select Your Available Times</CardTitle>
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
          {step === 5 && generatedCourses && (
            <GeneratedSchedule
              courses={generatedCourses}
              onSave={handleSaveSchedule}
              onRegenerate={() => {
                setGeneratedCourses(null);
                setStep(1);
              }}
            />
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
