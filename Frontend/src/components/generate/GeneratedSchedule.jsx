import React, { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Catalog } from "@/localApi/catalog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, User, Award, Plus, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIME_SLOTS = Array.from({ length: 12 }, (_, i) => i + 8);

export default function GeneratedSchedule({ courses, onSave, onRegenerate }) {
  const [selectedCourse, setSelectedCourse] = useState(null);
  const queryClient = useQueryClient();

  // Load catalog to check if course is already added
  const { data: catalog = [] } = useQuery({
    queryKey: ["catalog"],
    queryFn: () => Catalog.list(),
  });

  const addToCatalogMutation = useMutation({
    mutationFn: (course) =>
      Catalog.add({
        course_code: course.code,
        course_name: course.name,
        base_code: course.base_code,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries(["catalog"]);
    },
  });

  const isInCatalog = (courseCode) => {
    return catalog.some((c) => c.course_code === courseCode);
  };

  const handleAddToCatalog = (course) => {
    if (isInCatalog(course.code)) return;
    addToCatalogMutation.mutate(course);
  };

  const getCourseForSlot = (day, hour) => {
    return courses.find(course => {
      if (!course.schedule) return false;
      return course.schedule.some(slot => {
        if (slot.day !== day) return false;
        const slotHour = parseInt(slot.start_time.split(":")[0]);
        return slotHour === hour;
      });
    });
  };

  const totalCredits = courses.reduce((sum, c) => sum + (c.credits || 0), 0);

  return (
    <>
      <Card className="border-2 border-[#025737] overflow-hidden" style={{ backgroundColor: '#01150e' }}>
        <div className="p-6 border-b-2 border-[#025737]" style={{ backgroundColor: '#013220' }}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">Generated Schedule</h2>
              <p className="text-sm text-emerald-300 mt-1">
                {courses.length} courses • {totalCredits} credits
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onRegenerate}
                className="border-2 border-emerald-600 text-emerald-400 hover:bg-emerald-950"
              >
                Regenerate
              </Button>
              <Button
                onClick={onSave}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Save This Schedule
              </Button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <div className="grid grid-cols-[80px_repeat(6,1fr)] gap-2 p-4">
              {/* Header */}
              <div className="sticky left-0 z-10" style={{ backgroundColor: '#01150e' }}></div>
              {DAYS.map(day => (
                <div
                  key={day}
                  className="text-center font-bold text-white py-3 rounded-lg border border-[#025737]"
                  style={{ backgroundColor: '#013220' }}
                >
                  {day.substring(0, 3)}
                </div>
              ))}

              {/* Time slots */}
              {TIME_SLOTS.map(hour => (
                <React.Fragment key={hour}>
                  <div
                    className="sticky left-0 z-10 text-sm font-medium text-emerald-300 py-2 flex items-center justify-end pr-3"
                    style={{ backgroundColor: '#01150e' }}
                  >
                    {hour}:00
                  </div>
                  {DAYS.map(day => {
                    const course = getCourseForSlot(day, hour);
                    const slotData = course?.schedule?.find(s =>
                      s.day === day && parseInt(s.start_time.split(":")[0]) === hour
                    );

                    return (
                      <div
                        key={`${day}-${hour}`}
                        className={`relative h-16 rounded-lg border-2 transition-all duration-200 ${
                          course
                            ? 'border-[#025737] cursor-pointer hover:border-emerald-400'
                            : 'border-[#01281a]'
                        }`}
                        style={{
                          backgroundColor: course ? '#025737' : '#01150e'
                        }}
                        onClick={() => course && setSelectedCourse(course)}
                      >
                        {course && (
                          <div className="h-full p-2 flex flex-col justify-between">
                            <div>
                              <p className="font-bold text-sm text-white leading-tight">{course.code}</p>
                              <p className="text-xs text-emerald-200">{slotData?.room}</p>
                            </div>
                            <Badge className="text-[10px] w-fit bg-emerald-700 text-white border-emerald-600">
                              <MapPin className="w-2 h-2 mr-1" />
                              {course.campus}
                            </Badge>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Course Details Dialog */}
      <Dialog open={!!selectedCourse} onOpenChange={() => setSelectedCourse(null)}>
        <DialogContent className="bg-[#01150e] border-2 border-[#025737] text-white max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-2xl font-bold text-white flex items-center gap-2">
                {selectedCourse?.code}
                <Badge className="bg-emerald-700">
                  {selectedCourse?.credits} Credits
                </Badge>
              </DialogTitle>

              {selectedCourse && (
                <Button
                  onClick={() => handleAddToCatalog(selectedCourse)}
                  disabled={isInCatalog(selectedCourse.code)}
                  className={`${
                    isInCatalog(selectedCourse.code)
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  } text-white`}
                >
                  {isInCatalog(selectedCourse.code) ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Added to Catalog
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Add to Catalog
                    </>
                  )}
                </Button>
              )}
            </div>
          </DialogHeader>

          {selectedCourse && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-emerald-200">{selectedCourse.name}</h3>
                <p className="text-sm text-emerald-400 mt-1">{selectedCourse.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg border border-[#025737]" style={{ backgroundColor: '#013220' }}>
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <User className="w-4 h-4" />
                    <span className="text-xs font-medium">Instructor</span>
                  </div>
                  <p className="text-white font-semibold">{selectedCourse.instructor}</p>
                </div>

                <div className="p-3 rounded-lg border border-[#025737]" style={{ backgroundColor: '#013220' }}>
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <MapPin className="w-4 h-4" />
                    <span className="text-xs font-medium">Campus</span>
                  </div>
                  <p className="text-white font-semibold">{selectedCourse.campus}</p>
                </div>

                <div className="p-3 rounded-lg border border-[#025737]" style={{ backgroundColor: '#013220' }}>
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <Award className="w-4 h-4" />
                    <span className="text-xs font-medium">Credits</span>
                  </div>
                  <p className="text-white font-semibold">{selectedCourse.credits}</p>
                </div>

                <div className="p-3 rounded-lg border border-[#025737]" style={{ backgroundColor: '#013220' }}>
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-medium">Base Code</span>
                  </div>
                  <p className="text-white font-semibold">{selectedCourse.base_code}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-emerald-300 mb-2">Schedule</h4>
                <div className="space-y-2">
                  {selectedCourse.schedule?.map((slot, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-[#025737] flex justify-between items-center"
                      style={{ backgroundColor: '#013220' }}
                    >
                      <span className="text-white font-medium">{slot.day}</span>
                      <span className="text-emerald-300">{slot.start_time} - {slot.end_time}</span>
                      <span className="text-emerald-400 text-sm">Room {slot.room}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
