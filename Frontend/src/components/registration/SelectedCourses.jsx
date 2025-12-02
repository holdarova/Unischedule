import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, MapPin } from "lucide-react";

export default function SelectedCourses({ courses, onRemove }) {
  return (
    <div className="rounded-2xl overflow-hidden border-2 border-[#025737]" style={{ backgroundColor: '#01150e' }}>
      <div className="p-4 border-b-2 border-[#025737]" style={{ backgroundColor: '#013220' }}>
        <h3 className="text-lg font-bold text-white">Selected</h3>
      </div>

      <div className="p-4 space-y-3">
        {courses.length === 0 ? (
          <p className="text-emerald-400 text-sm text-center py-8">No courses selected yet</p>
        ) : (
          courses.map(course => (
            <Card
              key={course.id}
              className="p-3 border-2 border-[#025737]"
              style={{ backgroundColor: '#013220' }}
            >
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-white text-sm">{course.code}</h4>
                    <span className="text-xs text-emerald-300">— {course.name}</span>
                  </div>

                  <div className="text-xs text-emerald-400 space-y-1">
                    {course.schedule.map((slot, idx) => (
                      <div key={idx}>
                        {slot.day.substring(0, 3)} • {slot.start_time}-{slot.end_time} • Room {slot.room}
                      </div>
                    ))}
                  </div>

                  <Badge className="mt-2 text-xs bg-emerald-700 text-white border-emerald-600">
                    <MapPin className="w-3 h-3 mr-1" />
                    {course.campus}
                  </Badge>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-950"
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
