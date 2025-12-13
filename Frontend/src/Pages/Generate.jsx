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
  Friday: 5
};

const buildTimeIntervals = (selections, priorities) =>
  selections.map((sel) => {
    const perHourPrefs = [];
    for (let hour = sel.startHour; hour <= sel.endHour; hour += 1) {
      const val = priorities?.[`${sel.day}-${hour}`];
      if (val !== null && val !== undefined) {
        perHourPrefs.push(val);
      }
    }
    const preference = perHourPrefs.length ? Math.max(...perHourPrefs) : 1;

    return {
      dayOfWeek: DAY_TO_INDEX[sel.day] ?? 0,
      startTime: `${String(sel.startHour).padStart(2, "0")}:00`,
      endTime: `${String(sel.endHour + 1).padStart(2, "0")}:00`,
      preference
    };
  });

const formatCategoryPreferences = (categories) =>
  categories.map((category) => ({
    category,
    preference: 1
  }));

const DAY_LOOKUP = {
  "-1": "Online",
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
export default function Generate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

  const [user, setUser] = useState(null);
  const [step, setStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCourses, setGeneratedCourses] = useState(null);

  const [preferences, setPreferences] = useState({
    desiredCredits: 15,
    desiredMajorCredits: 12,
    classTypes: "balanced",
    timeSelections: [],
    priorities: {},
    categories: [],
  });

  // Load local user
  useEffect(() => {
    const u = auth.me();
    setUser(u);
  }, []);
  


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
    if (step === 1 && !preferences.desiredCredits) return alert("Enter credits");
    if (step === 2 && preferences.categories.length === 0)
      return alert("Select at least 1 category");
    if (step === 3 && preferences.timeSelections.length === 0)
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
      time_interval_preferences: buildTimeIntervals(preferences.timeSelections, preferences.priorities),
      timeslot_weight: 1,
      category_preferences: formatCategoryPreferences(preferences.categories),
      subject_weight: 1,
      professor_preferences: [],
      campus_preference: 0,
      maximum_courses_per_day: 10,
      language_preference: 0,
      course_exclusion_list: [],
      major: "Computer Science and Engineering"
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
              day: DAY_LOOKUP[slot.day_of_week] || "Online",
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
                  selections={preferences.timeSelections}
                  onSelectionsChange={(s) =>
                    setPreferences({ ...preferences, timeSelections: s })
                  }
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
                  selections={preferences.timeSelections}
                  priorities={preferences.priorities}
                  onPriorityChange={(p) =>
                    setPreferences({ ...preferences, priorities: p })
                  }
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
