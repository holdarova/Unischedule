import React from "react";
import { X, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TimeSlot({ time, day, course, onRemove }) {
  return (
    <div className="relative h-20 border border-slate-200 rounded-lg overflow-hidden transition-all duration-200 hover:shadow-sm">
      {course ? (
        <div className="h-full p-2 bg-gradient-to-br from-indigo-500 to-purple-500 text-white relative group">
          <div className="flex flex-col h-full justify-between">
            <div>
              <p className="font-semibold text-sm leading-tight">{course.code}</p>
              <p className="text-xs opacity-90 truncate">{course.name}</p>
            </div>
            <div className="flex items-center gap-2 text-xs opacity-90">
              <Clock className="w-3 h-3" />
              <span>{course.start_time} - {course.end_time}</span>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity bg-white/20 hover:bg-white/30"
            onClick={() => onRemove(course)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ) : (
        <div className="h-full flex items-center justify-center text-slate-300 bg-slate-50/50">
          <span className="text-xs font-medium">{time}</span>
        </div>
      )}
    </div>
  );
}
