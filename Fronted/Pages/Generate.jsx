import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { ChevronRight, ChevronLeft, Sparkles, Loader2, Brain } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Checkbox } from "@/components/ui/checkbox";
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
  { value: "media", label: "Media & Communications", icon: "📱" }
];

export default function Generate() {
  const [user, setUser] = useState(null);
  const [step, setStep] = useState(1);
  const [preferences, setPreferences] = useState({
    desiredCredits: 15,
    classTypes: "balanced",
    timeSelections: [],
    priorities: {},
    interests: [],
    studyIntensity: "moderate",
    careerGoals: ""
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCourses, setGeneratedCourses] = useState(null);
  const [aiRecommendations, setAiRecommendations] = useState(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        if (userData.interests) {
          setPreferences(prev => ({ ...prev, interests: userData.interests }));
        }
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

  const { data: registrations } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => base44.entities.Registration.filter({ created_by: user?.email }),
    enabled: !!user,
    initialData: [],
  });

  const saveMutation = useMutation({
    mutationFn: (preferenceData) => base44.entities.SchedulePreference.create(preferenceData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
    },
  });

  const saveScheduleMutation = useMutation({
    mutationFn: (scheduleData) => base44.entities.SavedSchedule.create(scheduleData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });

  const { data: savedSchedules } = useQuery({
    queryKey: ['schedules'],
    queryFn: () => base44.entities.SavedSchedule.filter({ created_by: user?.email }),
    enabled: !!user,
    initialData: [],
  });

  const handleNext = () => {
    if (step === 1 && (!preferences.desiredCredits || !preferences.classTypes)) {
      alert("Please complete all fields");
      return;
    }
    if (step === 2 && preferences.interests.length === 0) {
      alert("Please select at least one interest");
      return;
    }
    if (step === 3 && preferences.timeSelections.length === 0) {
      alert("Please select at least one time block");
      return;
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleToggleInterest = (interest) => {
    setPreferences(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const getAIRecommendations = async () => {
    try {
      const registeredCourses = registrations
        .filter(r => r.status === 'registered')
        .map(reg => allCourses.find(c => c.id === reg.course_id))
        .filter(Boolean);

      const courseList = allCourses.map(c =>
        `${c.code} - ${c.name} (${c.department}, ${c.credits} credits)`
      ).join('\n');

      const prompt = `You are an academic advisor AI. Analyze the student's profile and recommend optimal courses.

Student Profile:
- Major: ${user?.major || "Not specified"}
- Year: ${user?.year || "Not specified"}
- Current GPA: ${user?.gpa || "Not specified"}
- Interests: ${preferences.interests.join(", ")}
- Career Goals: ${preferences.careerGoals || "Not specified"}
- Study Intensity Preference: ${preferences.studyIntensity}
- Target Credits: ${preferences.desiredCredits}

Currently Registered Courses:
${registeredCourses.map(c => `- ${c.code}: ${c.name}`).join('\n') || "None"}

Available Courses:
${courseList}

Provide a JSON response with:
1. recommended_courses: Array of 5-7 course codes that best match their profile
2. reasoning: Brief explanation of why these courses fit
3. workload_assessment: Assessment of whether target credits is appropriate
4. degree_path_suggestions: Suggestions for their academic path

Return ONLY valid JSON, no other text.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        add_context_from_internet: false,
        response_json_schema: {
          type: "object",
          properties: {
            recommended_courses: { type: "array", items: { type: "string" } },
            reasoning: { type: "string" },
            workload_assessment: { type: "string" },
            degree_path_suggestions: { type: "string" }
          }
        }
      });

      setAiRecommendations(response);
      return response;
    } catch (error) {
      console.error("AI recommendation error:", error);
      return null;
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);

    const aiRecs = await getAIRecommendations();

    const timePriorities = Object.entries(preferences.priorities)
      .filter(([_, priority]) => priority !== null)
      .map(([key, priority]) => {
        const [day, hour] = key.split('-');
        return {
          time_slot: `${hour}:00-${parseInt(hour) + 1}:00`,
          day: day,
          priority: priority
        };
      });

    await saveMutation.mutateAsync({
      available_days: [...new Set(preferences.timeSelections.map(s => s.day))],
      time_priorities: timePriorities,
      preferences: {
        desired_credits: preferences.desiredCredits,
        class_types: preferences.classTypes,
        interests: preferences.interests,
        study_intensity: preferences.studyIntensity
      },
      semester: 'Fall 2024'
    });

    if (user) {
      await base44.auth.updateMe({ interests: preferences.interests });
    }

    const coursesByBaseCode = {};
    allCourses.forEach(course => {
      if (!coursesByBaseCode[course.base_code]) {
        coursesByBaseCode[course.base_code] = [];
      }
      coursesByBaseCode[course.base_code].push(course);
    });

    const targetCredits = parseInt(preferences.desiredCredits);
    const selectedCourses = [];
    let currentCredits = 0;

    const fitsInTimeBlocks = (course) => {
      return course.schedule.every(slot => {
        const slotHour = parseInt(slot.start_time.split(':')[0]);
        return preferences.timeSelections.some(sel =>
          sel.day === slot.day &&
          slotHour >= sel.startHour &&
          slotHour <= sel.endHour
        );
      });
    };

    const hasConflict = (newCourse) => {
      for (const selected of selectedCourses) {
        for (const newSlot of newCourse.schedule) {
          for (const existingSlot of selected.schedule) {
            if (newSlot.day === existingSlot.day) {
              const newStart = parseInt(newSlot.start_time.replace(':', ''));
              const newEnd = parseInt(newSlot.end_time.replace(':', ''));
              const existingStart = parseInt(existingSlot.start_time.replace(':', ''));
              const existingEnd = parseInt(existingSlot.end_time.replace(':', ''));

              if ((newStart >= existingStart && newStart < existingEnd) ||
                  (existingStart >= newStart && existingStart < newEnd)) {
                return true;
              }
            }
          }
        }
      }
      return false;
    };

    const scoreCourse = (course) => {
      let score = 0;

      course.schedule.forEach(slot => {
        const slotHour = parseInt(slot.start_time.split(':')[0]);
        const key = `${slot.day}-${slotHour}`;
        const priority = preferences.priorities[key];
        if (priority === 1) score += 10;
        else if (priority === 0) score += 5;
        else score += 1;
      });

      if (aiRecs?.recommended_courses?.includes(course.code)) {
        score += 50;
      }

      const interestKeywords = {
        medicine: ['biology', 'health', 'medical', 'anatomy', 'physiology'],
        technology: ['computer', 'programming', 'software', 'data', 'engineering'],
        business: ['business', 'economics', 'finance', 'accounting', 'management'],
        arts: ['art', 'music', 'literature', 'history', 'philosophy'],
        sports: ['physical', 'sport', 'fitness', 'kinesiology'],
        science: ['chemistry', 'physics', 'mathematics', 'biology'],
        social: ['psychology', 'sociology', 'anthropology', 'political'],
        media: ['media', 'communication', 'journalism', 'film']
      };

      preferences.interests.forEach(interest => {
        const keywords = interestKeywords[interest] || [];
        const courseName = course.name.toLowerCase();
        const dept = course.department.toLowerCase();
        if (keywords.some(kw => courseName.includes(kw) || dept.includes(kw))) {
          score += 20;
        }
      });

      return score;
    };

    const validCourses = [];
    for (const [baseCode, sections] of Object.entries(coursesByBaseCode)) {
      for (const section of sections) {
        if (fitsInTimeBlocks(section)) {
          validCourses.push({
            course: section,
            score: scoreCourse(section),
            baseCode: baseCode
          });
          break;
        }
      }
    }

    validCourses.sort((a, b) => b.score - a.score);

    for (const item of validCourses) {
      if (currentCredits >= targetCredits) break;

      const course = item.course;
      if (hasConflict(course)) continue;

      selectedCourses.push(course);
      currentCredits += course.credits;

      if (currentCredits >= targetCredits - 1) break;
    }

    setTimeout(() => {
      if (selectedCourses.length === 0) {
        alert("❌ Could not generate a schedule!\n\nTry selecting MORE time blocks.");
        setIsGenerating(false);
        setStep(3);
      } else {
        setGeneratedCourses(selectedCourses);
        setIsGenerating(false);
        setStep(5);
      }
    }, 2000);
  };

  const handleSaveSchedule = async () => {
    const nextOption = savedSchedules.length + 1;

    await saveScheduleMutation.mutateAsync({
      name: `Option ${nextOption}`,
      courses: generatedCourses.map(c => ({
        course_id: c.id,
        course_code: c.code,
        course_name: c.name
      })),
      is_active: true,
      semester: 'Fall 2024',
      generated_by: 'auto',
      total_credits: generatedCourses.reduce((sum, c) => sum + c.credits, 0)
    });

    alert(`✅ Schedule saved!\n\nRedirecting to Registration...`);
    navigate(createPageUrl("Registration"));
  };

  const handleRegenerate = () => {
    setStep(1);
    setGeneratedCourses(null);
    setAiRecommendations(null);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center">
          <div className="inline-block p-4 rounded-2xl mb-4 bg-gradient-to-r from-emerald-600 to-green-600">
            <Brain className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            AI-Powered Schedule Generator
          </h1>
          <p className="text-gray-600">Answer a few questions and let AI build your perfect schedule</p>
        </div>

        {step < 5 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2 text-sm font-medium text-gray-600">
              <span>Step {step} of 4</span>
              <span>{Math.round((step / 4) * 100)}%</span>
            </div>
            <Progress value={(step / 4) * 100} className="h-2" />
          </div>
        )}

        <div className="mb-8">
          {step === 1 && (
            <Card className="border-2 border-emerald-200 bg-white shadow-lg">
              <CardHeader className="border-b border-gray-100 bg-gray-50">
                <CardTitle className="text-2xl text-gray-900">Basic Preferences</CardTitle>
                <p className="text-sm text-gray-600 mt-2">Tell us about your academic goals</p>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="credits" className="text-gray-900">How many credits do you want to take?</Label>
                  <Input
                    id="credits"
                    type="number"
                    min="9"
                    max="21"
                    value={preferences.desiredCredits}
                    onChange={(e) => setPreferences({...preferences, desiredCredits: parseInt(e.target.value)})}
                    className="bg-white border-gray-300 text-gray-900"
                  />
                  <p className="text-xs text-gray-500">Typical: 12-15 credits per semester</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="intensity" className="text-gray-900">Study Intensity</Label>
                  <Select
                    value={preferences.studyIntensity}
                    onValueChange={(value) => setPreferences({...preferences, studyIntensity: value})}
                  >
                    <SelectTrigger className="bg-white border-gray-300 text-gray-900">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light (More free time, easier courses)</SelectItem>
                      <SelectItem value="moderate">Moderate (Balanced workload)</SelectItem>
                      <SelectItem value="intensive">Intensive (Challenging courses, heavy workload)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="classTypes" className="text-gray-900">Schedule Distribution</Label>
                  <Select
                    value={preferences.classTypes}
                    onValueChange={(value) => setPreferences({...preferences, classTypes: value})}
                  >
                    <SelectTrigger className="bg-white border-gray-300 text-gray-900">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="concentrated">Concentrated (Fewer days, longer sessions)</SelectItem>
                      <SelectItem value="balanced">Balanced (Spread throughout week)</SelectItem>
                      <SelectItem value="distributed">Distributed (More days, shorter sessions)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goals" className="text-gray-900">Career Goals (Optional)</Label>
                  <Input
                    id="goals"
                    placeholder="e.g., Software Engineer, Doctor, Business Analyst..."
                    value={preferences.careerGoals}
                    onChange={(e) => setPreferences({...preferences, careerGoals: e.target.value})}
                    className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {step === 2 && (
            <Card className="border-2 border-emerald-200 bg-white shadow-lg">
              <CardHeader className="border-b border-gray-100 bg-gray-50">
                <CardTitle className="text-2xl text-gray-900">What are your interests?</CardTitle>
                <p className="text-sm text-gray-600 mt-2">Select areas you're passionate about (AI will recommend relevant courses)</p>
              </CardHeader>
              <CardContent className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {INTEREST_OPTIONS.map(interest => (
                    <label
                      key={interest.value}
                      className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                        preferences.interests.includes(interest.value)
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <Checkbox
                        checked={preferences.interests.includes(interest.value)}
                        onCheckedChange={() => handleToggleInterest(interest.value)}
                      />
                      <span className="text-3xl">{interest.icon}</span>
                      <span className="font-medium text-gray-900">{interest.label}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {step === 3 && (
            <Card className="border-2 border-emerald-200 bg-white shadow-lg">
              <CardHeader className="border-b border-gray-100 bg-gray-50">
                <CardTitle className="text-2xl text-gray-900">When are you available?</CardTitle>
                <p className="text-sm text-gray-600 mt-2">Click and drag to select time blocks</p>
              </CardHeader>
              <CardContent className="p-8">
                <CalendarTimeSelector
                  selections={preferences.timeSelections}
                  onSelectionsChange={(selections) => setPreferences({...preferences, timeSelections: selections})}
                />
              </CardContent>
            </Card>
          )}

          {step === 4 && (
            <Card className="border-2 border-emerald-200 bg-white shadow-lg">
              <CardHeader className="border-b border-gray-100 bg-gray-50">
                <CardTitle className="text-2xl text-gray-900">Prioritize Your Times</CardTitle>
                <p className="text-sm text-gray-600 mt-2">Click and drag to mark preferred times</p>
              </CardHeader>
              <CardContent className="p-8">
                <PrioritySelector
                  selections={preferences.timeSelections}
                  priorities={preferences.priorities}
                  onPriorityChange={(priorities) => setPreferences({...preferences, priorities})}
                />
              </CardContent>
            </Card>
          )}

          {step === 5 && generatedCourses && (
            <div className="space-y-6">
              {aiRecommendations && (
                <Card className="border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 shadow-lg">
                  <CardHeader className="border-b border-emerald-200">
                    <CardTitle className="text-xl text-gray-900 flex items-center gap-2">
                      <Brain className="w-5 h-5 text-emerald-600" />
                      AI Advisor Insights
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <h4 className="font-semibold text-emerald-700 mb-2">Why These Courses?</h4>
                      <p className="text-gray-700 text-sm">{aiRecommendations.reasoning}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-700 mb-2">Workload Assessment</h4>
                      <p className="text-gray-700 text-sm">{aiRecommendations.workload_assessment}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-700 mb-2">Degree Path Suggestions</h4>
                      <p className="text-gray-700 text-sm">{aiRecommendations.degree_path_suggestions}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              <GeneratedSchedule
                courses={generatedCourses}
                onSave={handleSaveSchedule}
                onRegenerate={handleRegenerate}
              />
            </div>
          )}
        </div>

        {step < 5 && (
          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={step === 1}
              className="border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>

            {step < 4 ? (
              <Button
                onClick={handleNext}
                className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white shadow-lg"
              >
                Next Step
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white shadow-lg"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    AI is analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate with AI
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
