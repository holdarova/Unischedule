import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, MapPin, BookOpen } from "lucide-react";

export default function CourseCard({ course, isDragging, onDragStart, onDragEnd }) {
  return (
    <Card
      draggable
      onDragStart={(e) => onDragStart(e, course)}
      onDragEnd={onDragEnd}
      className={`p-4 cursor-move transition-all duration-200 hover:shadow-lg border-2 ${
        isDragging ? "opacity-50 scale-95 border-indigo-400" : "border-transparent hover:border-indigo-200"
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-slate-900">{course.code}</h3>
            <p className="text-sm text-slate-600 mt-1">{course.name}</p>
          </div>
          <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200">
            {course.credits} Credits
          </Badge>
        </div>

        <div className="space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            <span>{course.instructor}</span>
          </div>

          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-500" />
            <span>{course.enrolled || 0}/{course.capacity} enrolled</span>
          </div>

          {course.schedule && course.schedule.length > 0 && (
            <div className="mt-2 space-y-1">
              {course.schedule.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <Clock className="w-3 h-3 text-purple-500" />
                  <span className="font-medium">{slot.day}</span>
                  <span className="text-slate-500">{slot.start_time} - {slot.end_time}</span>
                  {slot.room && (
                    <>
                      <MapPin className="w-3 h-3 text-purple-500 ml-1" />
                      <span className="text-slate-500">{slot.room}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
