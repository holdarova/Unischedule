
import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { auth } from "@/localApi/auth";
import { Course } from "@/localApi/courses";
import { Registration } from "@/localApi/registration";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, User, BookOpen } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TIME_SLOTS = [
  "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"
];

export default function Calendar() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(auth.me());
  }, []);

  const { data: allCourses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: () => Course.list(),
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ["registrations"],
    queryFn: () => Registration.list(),
  });

  const registeredCourses = registrations
    .filter((r) => r.status === "registered")
    .map((r) => allCourses.find((c) => c.id === r.course_id))
    .filter(Boolean);

  const getCourseForSlot = (day, time) => {
    return registeredCourses.find((course) =>
      course?.schedule?.some((slot) => {
        const slotHour = parseInt(slot.start_time.split(":")[0]);
        const timeHour = parseInt(time.split(":")[0]);
        return slot.day === day && slotHour === timeHour;
      })
    );
  };

  const totalCredits = registeredCourses.reduce(
    (sum, c) => sum + (c.credits || 0),
    0
  );

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            My Schedule
          </h1>
          <div className="flex items-center gap-4 text-emerald-300">
            <span>{registeredCourses.length} courses</span>
            <span>•</span>
            <span>{totalCredits} credits</span>
            <span>•</span>
            <span>Fall 2024</span>
          </div>
        </div>

        {/* Calendar View */}
        <div className="rounded-2xl overflow-hidden border-2 border-[#025737] mb-8"
             style={{ backgroundColor: "#01150e" }}>
          <div className="p-6 border-b-2 border-[#025737]"
               style={{ backgroundColor: "#013220" }}>
            <h2 className="text-2xl font-bold text-white">Weekly Calendar</h2>
          </div>

          <div className="overflow-x-auto">
            <div className="inline-block min-w-full">
              <div className="grid grid-cols-[80px_repeat(7,1fr)] gap-2 p-4">
                <div className="sticky left-0 z-10" style={{ backgroundColor: "#01150e" }}></div>

                {DAYS.map((day) => (
                  <div key={day}
                       className="text-center font-bold text-white py-3 rounded-lg border border-[#025737]"
                       style={{ backgroundColor: "#013220" }}>
                    {day}
                  </div>
                ))}

                {TIME_SLOTS.map((time) => (
                  <React.Fragment key={time}>
                    <div
                      className="sticky left-0 z-10 text-sm font-medium text-emerald-200 py-2 flex items-center justify-end pr-3"
                      style={{ backgroundColor: "#01150e" }}
                    >
                      {time}
                    </div>

                    {DAYS.map((day) => {
                      const course = getCourseForSlot(day, time);
                      const slotData = course?.schedule?.find(
                        (s) =>
                          s.day === day &&
                          parseInt(s.start_time.split(":")[0]) ===
                            parseInt(time.split(":")[0])
                      );

                      return (
                        <div
                          key={`${day}-${time}`}
                          className={`relative h-24 rounded-lg border-2 transition-all duration-200 ${
                            course
                              ? "border-emerald-400 bg-gradient-to-br from-emerald-600 to-emerald-800 shadow-lg"
                              : "border-[#01281a] bg-[#01150e] opacity-20"
                          }`}
                        >
                          {course && (
                            <div className="h-full p-3 flex flex-col justify-between">
                              <div>
                                <p className="font-bold text-sm text-white leading-tight">
                                  {course.code}
                                </p>
                                <p className="text-xs text-emerald-100 mt-1">
                                  {course.name}
                                </p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs text-emerald-200">
                                  {slotData?.start_time} - {slotData?.end_time}
                                </p>
                                <p className="text-xs text-emerald-200">
                                  {slotData?.room}
                                </p>
                              </div>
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
        </div>

        {/* Registered Course List */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {registeredCourses.map((course) => (
            <Card key={course.id}
                  className="border-2 border-[#025737]"
                  style={{ backgroundColor: "#01150e" }}>
              <div className="p-6 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-xl text-white">{course.code}</h3>
                    <Badge className="bg-emerald-700 text-white">
                      {course.credits} Credits
                    </Badge>
                  </div>
                  <h4 className="text-emerald-200 font-medium">
                    {course.name}
                  </h4>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <User className="w-4 h-4" />
                    <span>{course.instructor}</span>
                  </div>

                  <div className="flex items-center gap-2 text-emerald-300">
                    <MapPin className="w-4 h-4" />
                    <span>{course.campus}</span>
                  </div>

                  <div className="flex items-center gap-2 text-emerald-300">
                    <BookOpen className="w-4 h-4" />
                    <span>{course.department}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#025737]">
                  <p className="text-xs text-emerald-500 mb-2 font-medium">Schedule:</p>
                  <div className="space-y-1">
                    {course.schedule?.map((slot, idx) => (
                      <div key={idx}
                           className="flex items-center gap-2 text-xs text-emerald-300">
                        <Clock className="w-3 h-3" />
                        <span>
                          {slot.day} • {slot.start_time} - {slot.end_time} • {slot.room}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {registeredCourses.length === 0 && (
          <div className="text-center py-16">
            <BookOpen className="w-16 h-16 mx-auto text-emerald-600 mb-4 opacity-50" />
            <h3 className="text-xl font-bold text-white mb-2">No courses yet</h3>
            <p className="text-emerald-400">
              Go to Registration page to add courses to your schedule
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
