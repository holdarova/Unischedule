import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Users, BookOpen, Award, X, Brain, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";

export default function CourseDetailDialog({ course, open, onOpenChange, allCourses }) {
  const [studyGuide, setStudyGuide] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateStudyGuide = async () => {
    if (studyGuide || loading || !course) return;

    setLoading(true);
    try {
      const prompt = `You are an academic advisor AI. Create a concise study guide preview for this course.

Course: ${course.code} - ${course.name}
Department: ${course.department}
Description: ${course.description}
Credits: ${course.credits}

Provide a JSON response with:
1. key_concepts: Array of 4-5 main topics/concepts (just topic names, one short phrase each)
2. difficulty_level: "Beginner", "Intermediate", or "Advanced"
3. study_tip: ONE sentence of advice for succeeding in this course
4. prerequisite_knowledge: ONE sentence about what students should know before taking this

Keep it concise and actionable. Return ONLY valid JSON.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        add_context_from_internet: false,
        response_json_schema: {
          type: "object",
          properties: {
            key_concepts: { type: "array", items: { type: "string" } },
            difficulty_level: { type: "string" },
            study_tip: { type: "string" },
            prerequisite_knowledge: { type: "string" }
          }
        }
      });

      setStudyGuide(response);
    } catch (error) {
      console.error("Error generating study guide:", error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (open && course && !studyGuide && !loading) {
      generateStudyGuide();
    }
  }, [open, course]);

  if (!course) return null;

  const getPrerequisites = () => {
    // Simple logic: courses from same department with lower numbers are prerequisites
    const courseNumber = parseInt(course.code.match(/\d+/)?.[0] || '999');
    return allCourses.filter(c =>
      c.department === course.department &&
      parseInt(c.code.match(/\d+/)?.[0] || '999') < courseNumber &&
      Math.abs(parseInt(c.code.match(/\d+/)?.[0] || '999') - courseNumber) <= 100
    ).slice(0, 3);
  };

  const prerequisites = getPrerequisites();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white border-2 border-emerald-600">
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
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Course Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border-2 border-emerald-600 bg-emerald-50">
              <div className="flex items-center gap-2 text-emerald-700 mb-1">
                <Award className="w-4 h-4" />
                <span className="text-xs font-medium">Credits</span>
              </div>
              <p className="text-gray-900 font-bold text-lg">{course.credits}</p>
            </div>

            <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <MapPin className="w-4 h-4" />
                <span className="text-xs font-medium">Campus</span>
              </div>
              <p className="text-gray-900 font-bold text-sm">{course.campus === "Main Campus" ? "Main" : "North"}</p>
            </div>

            <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-xs font-medium">Capacity</span>
              </div>
              <p className="text-gray-900 font-bold text-sm">{course.enrolled}/{course.capacity}</p>
            </div>

            <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <BookOpen className="w-4 h-4" />
                <span className="text-xs font-medium">Department</span>
              </div>
              <p className="text-gray-900 font-bold text-xs">{course.department}</p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Course Description</h4>
            <p className="text-gray-700 text-sm leading-relaxed">{course.description}</p>
          </div>

          {/* AI Study Guide */}
          <div className="border-2 border-emerald-600 rounded-lg bg-gradient-to-br from-emerald-50 to-green-50 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-emerald-600" />
              <h4 className="font-bold text-gray-900">AI Study Guide Preview</h4>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                <span className="ml-2 text-gray-600">Generating insights...</span>
              </div>
            ) : studyGuide ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 mb-2">KEY CONCEPTS</p>
                  <div className="flex flex-wrap gap-2">
                    {studyGuide.key_concepts?.map((concept, idx) => (
                      <Badge key={idx} className="bg-emerald-600 text-white">
                        {concept}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-white border border-emerald-200">
                    <p className="text-xs font-semibold text-emerald-700 mb-1">DIFFICULTY</p>
                    <p className="text-gray-900 font-medium">{studyGuide.difficulty_level}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-white border border-emerald-200">
                    <p className="text-xs font-semibold text-emerald-700 mb-1">STUDY TIP</p>
                    <p className="text-gray-700 text-sm">{studyGuide.study_tip}</p>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-white border border-emerald-200">
                  <p className="text-xs font-semibold text-emerald-700 mb-1">PREREQUISITE KNOWLEDGE</p>
                  <p className="text-gray-700 text-sm">{studyGuide.prerequisite_knowledge}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-600 text-sm">Study guide unavailable</p>
            )}
          </div>

          {/* Prerequisites */}
          {prerequisites.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Recommended Prerequisites</h4>
              <div className="space-y-2">
                {prerequisites.map((prereq, idx) => (
                  <div key={idx} className="p-3 rounded-lg border-2 border-gray-300 bg-gray-50 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{prereq.code}</p>
                      <p className="text-sm text-gray-600">{prereq.name}</p>
                    </div>
                    <Badge variant="outline" className="border-emerald-600 text-emerald-700">
                      {prereq.credits} Credits
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Schedule */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Class Schedule</h4>
            <div className="space-y-2">
              {course.schedule?.map((slot, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg border-2 border-emerald-600 bg-emerald-50 flex justify-between items-center"
                >
                  <span className="text-gray-900 font-medium">{slot.day}</span>
                  <span className="text-gray-700">{slot.start_time} - {slot.end_time}</span>
                  <span className="text-gray-600 text-sm">Room {slot.room}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Instructor */}
          <div className="p-4 rounded-lg border-2 border-gray-300 bg-gray-50">
            <p className="text-xs font-semibold text-gray-600 mb-1">INSTRUCTOR</p>
            <p className="text-gray-900 font-bold">{course.instructor}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
