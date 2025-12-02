// 🚀 LOCAL-ONLY VERSION — AI REMOVED — CLEAN + OPTIMIZED

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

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


const INTEREST_OPTIONS = [
  { value: "medicine", label: "Medicine & Healthcare", icon: "🏥" },
  { value: "technology", label: "Technology & Engineering", icon: "💻" },
  { value: "business", label: "Business & Finance", icon: "💼" },
  { value: "arts", label: "Arts & Humanities", icon: "🎨" },
  { value: "sports", label: "Sports & Physical Education", icon: "⚽" },
  { value: "science", label: "Natural Sciences", icon: "🔬" },
  { value: "social", label: "Social Sciences", icon: "📚" },
  { value: "media", label: "Media & Communications", icon: "📱" },
];


export default function Generate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);
  const [step, setStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCourses, setGeneratedCourses] = useState(null);

  const [preferences, setPreferences] = useState({
    desiredCredits: 15,
    classTypes: "balanced",
    timeSelections: [],
    priorities: {},
    interests: [],
    studyIntensity: "moderate",
    careerGoals: ""
  });

  // Load local user
  useEffect(() => {
    const u = auth.me();
    setUser(u);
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
    if (step === 2 && preferences.interests.length === 0)
      return alert("Select at least 1 interest");
    if (step === 3 && preferences.timeSelections.length === 0)
      return alert("Select at least 1 time block");

    setStep(step + 1);
  };

  const handleBack = () => setStep(step - 1);

  const handleToggleInterest = (interest) => {
    setPreferences((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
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
    let currentCredits = 0;
    const selected = [];

    // Helper: Does course fit selected times?
    const fitsTime = (course) =>
      course.schedule.every((slot) =>
        preferences.timeSelections.some(
          (sel) =>
            sel.day === slot.day &&
            parseInt(slot.startHour) <= parseInt(slot.start_time) &&
            parseInt(slot.endHour) >= parseInt(slot.end_time)
        )
      );

    // Helper: Does course conflict?
    const hasConflict = (newCourse) => {
      for (const selectedCourse of selected) {
        for (const newSlot of newCourse.schedule) {
          for (const oldSlot of selectedCourse.schedule) {
            if (newSlot.day === oldSlot.day) {
              const nStart = parseInt(newSlot.start_time.replace(":", ""));
              const nEnd = parseInt(newSlot.end_time.replace(":", ""));
              const oStart = parseInt(oldSlot.start_time.replace(":", ""));
              const oEnd = parseInt(oldSlot.end_time.replace(":", ""));

              if (
                (nStart >= oStart && nStart < oEnd) ||
                (oStart >= nStart && oStart < nEnd)
              ) {
                return true;
              }
            }
          }
        }
      }
      return false;
    };

    // 3) Filter + score courses
    const scored = [];

    for (const base in groupedByBaseCode) {
      for (const section of groupedByBaseCode[base]) {
        if (fitsTime(section)) {
          scored.push({
            course: section,
            score: section.credits * 10, // simple scoring — higher credits = higher score
          });
          break; // Only take 1 best section
        }
      }
    }

    // Highest score first
    scored.sort((a, b) => b.score - a.score);

    // 4) Select best-fitting
    for (const item of scored) {
      if (currentCredits >= targetCredits) break;

      const course = item.course;

      if (hasConflict(course)) continue;

      selected.push(course);
      currentCredits += course.credits;
    }

    // 5) Finalize
    setTimeout(() => {
      if (selected.length === 0) {
        alert("⚠️ No valid schedule found. Try selecting more time slots!");
        setIsGenerating(false);
        setStep(3);
      } else {
        setGeneratedCourses(selected);
        setIsGenerating(false);
        setStep(5);
      }
    }, 1000);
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
                    min={9}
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

                {/* study intensity */}
                <div>
                  <Label>Study Intensity</Label>
                  <Select
                    value={preferences.studyIntensity}
                    onValueChange={(v) =>
                      setPreferences({ ...preferences, studyIntensity: v })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose intensity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="intensive">Intensive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

              </CardContent>
            </Card>
          )}

          {/* STEP 2 — interests */}
          {step === 2 && (
            <Card className="p-6">
              <CardHeader>
                <CardTitle>Select Interests</CardTitle>
              </CardHeader>

              <CardContent className="grid md:grid-cols-2 gap-4">
                {INTEREST_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`p-4 border rounded-lg flex items-center gap-3 cursor-pointer ${
                      preferences.interests.includes(opt.value)
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-gray-300"
                    }`}
                  >
                    <Checkbox
                      checked={preferences.interests.includes(opt.value)}
                      onCheckedChange={() => handleToggleInterest(opt.value)}
                    />
                    <span className="text-2xl">{opt.icon}</span>
                    {opt.label}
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
