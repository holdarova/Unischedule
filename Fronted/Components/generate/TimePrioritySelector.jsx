import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Clock } from "lucide-react";

const TIME_SLOTS = [
  { slot: "08:00-10:00", label: "Early Morning" },
  { slot: "10:00-12:00", label: "Late Morning" },
  { slot: "12:00-14:00", label: "Noon" },
  { slot: "14:00-16:00", label: "Early Afternoon" },
  { slot: "16:00-18:00", label: "Late Afternoon" },
  { slot: "18:00-20:00", label: "Evening" }
];

export default function TimePrioritySelector({ priorities, onTogglePriority }) {
  const getPriority = (slot) => {
    const existing = priorities.find(p => p.time_slot === slot);
    return existing?.priority ?? null;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {TIME_SLOTS.map(({ slot, label }) => {
        const priority = getPriority(slot);

        return (
          <Card
            key={slot}
            onClick={() => onTogglePriority(slot)}
            className={`
              p-6 cursor-pointer transition-all duration-200 border-2 relative
              ${priority === 1
                ? 'border-yellow-400 bg-gradient-to-br from-yellow-50 to-orange-50 shadow-lg'
                : priority === 0
                ? 'border-slate-300 bg-slate-50'
                : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
              }
            `}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className={`w-5 h-5 ${priority === 1 ? 'text-yellow-600' : 'text-slate-400'}`} />
                  <span className="font-bold text-slate-900">{slot}</span>
                </div>
                {priority === 1 && (
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                )}
              </div>

              <p className="text-sm text-slate-600">{label}</p>

              <div className="flex gap-2">
                {priority === 1 && (
                  <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                    Preferred
                  </Badge>
                )}
                {priority === 0 && (
                  <Badge variant="outline" className="text-slate-600">
                    Acceptable
                  </Badge>
                )}
                {priority === null && (
                  <Badge variant="outline" className="text-slate-400">
                    Not Selected
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
