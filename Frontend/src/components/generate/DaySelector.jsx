import React from "react";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";

const DAYS = [
  { name: "Monday", short: "Mon" },
  { name: "Tuesday", short: "Tue" },
  { name: "Wednesday", short: "Wed" },
  { name: "Thursday", short: "Thu" },
  { name: "Friday", short: "Fri" },
  { name: "Saturday", short: "Sat" },
  { name: "Sunday", short: "Sun" }
];

export default function DaySelector({ selectedDays, onToggleDay }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
      {DAYS.map(day => {
        const isSelected = selectedDays.includes(day.name);
        return (
          <Card
            key={day.name}
            onClick={() => onToggleDay(day.name)}
            className={`
              p-6 cursor-pointer transition-all duration-200 border-2 relative overflow-hidden
              ${isSelected
                ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-lg scale-105'
                : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
              }
            `}
          >
            <div className="text-center space-y-2">
              <div className={`
                text-2xl font-bold transition-colors duration-200
                ${isSelected ? 'text-indigo-600' : 'text-slate-400'}
              `}>
                {day.short}
              </div>
              <div className={`
                text-xs font-medium transition-colors duration-200
                ${isSelected ? 'text-indigo-700' : 'text-slate-500'}
              `}>
                {day.name}
              </div>
            </div>
            {isSelected && (
              <div className="absolute top-2 right-2 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
