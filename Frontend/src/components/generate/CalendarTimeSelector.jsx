import React, { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const HOURS = Array.from({ length: 10 }, (_, i) => i + 9); // 9 AM to 6 PM
const MINUTES = ["00", "30"]; // 30-minute slots

export default function CalendarTimeSelector({ slotValues = {}, onSlotsChange }) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [paintValue, setPaintValue] = useState(1); // 1 = available, 0 = clear

  const getValue = (day, hour, minute) => slotValues?.[`${day}-${hour}-${minute}`] ?? 0;

  const applyValue = (day, hour, minute, value) => {
    const key = `${day}-${hour}-${minute}`;
    onSlotsChange((prev = {}) => {
      const next = { ...prev };
      next[key] = value;
      return next;
    });
  };

  const handleMouseDown = (day, hour, minute) => {
    const current = getValue(day, hour, minute);
    const target = current > 0 ? 0 : 1;
    setPaintValue(target);
    setIsSelecting(true);
    applyValue(day, hour, minute, target);
  };

  const handleMouseEnter = (day, hour, minute) => {
    if (!isSelecting) return;
    if (paintValue === 1 && getValue(day, hour, minute) === 2) return;
    applyValue(day, hour, minute, paintValue);
  };

  const handleMouseUp = () => {
    setIsSelecting(false);
  };

  const intervals = useMemo(() => {
    const blocks = [];

    DAYS.forEach((day) => {
      const dayEntries = [];
      HOURS.forEach((hour) => {
        MINUTES.forEach((minute) => {
          const pref = getValue(day, hour, minute);
          if (pref > 0) {
            dayEntries.push({ hour, minute: parseInt(minute), preference: pref });
          }
        });
      });

      if (!dayEntries.length) return;

      dayEntries.sort((a, b) => {
        if (a.hour !== b.hour) return a.hour - b.hour;
        return a.minute - b.minute;
      });

      let startHour = dayEntries[0].hour;
      let startMin = dayEntries[0].minute;
      let endHour = dayEntries[0].hour;
      let endMin = dayEntries[0].minute;
      let preference = dayEntries[0].preference;

      for (let i = 1; i < dayEntries.length; i += 1) {
        const { hour, minute, preference: pref } = dayEntries[i];

        const prevTotalMin = endHour * 60 + endMin;
        const currTotalMin = hour * 60 + minute;
        const isConsecutive = currTotalMin === prevTotalMin + 30 && pref === preference;

        if (isConsecutive) {
          endHour = hour;
          endMin = minute;
        } else {
          const finalEndMin = endHour * 60 + endMin + 30;
          blocks.push({
            day,
            startHour,
            startMin,
            endHour: Math.floor(finalEndMin / 60),
            endMin: finalEndMin % 60,
            preference
          });

          startHour = hour;
          startMin = minute;
          endHour = hour;
          endMin = minute;
          preference = pref;
        }
      }

      const finalEndMin = endHour * 60 + endMin + 30;
      blocks.push({
        day,
        startHour,
        startMin,
        endHour: Math.floor(finalEndMin / 60),
        endMin: finalEndMin % 60,
        preference
      });
    });

    return blocks;
  }, [slotValues]);

  const handleDeleteSelection = (block) => {
    onSlotsChange((prev = {}) => {
      const next = { ...prev };

      let currHour = block.startHour;
      let currMin = block.startMin;
      const endTotalMin = block.endHour * 60 + block.endMin;

      while (true) {
        const currTotalMin = currHour * 60 + currMin;
        if (currTotalMin >= endTotalMin) break;

        const key = `${block.day}-${currHour}-${String(currMin).padStart(2, '0')}`;
        next[key] = 0;

        currMin += 30;
        if (currMin >= 60) {
          currMin = 0;
          currHour += 1;
        }
      }

      return next;
    });
  };

  return (
    <div className="space-y-4">
      <Card className="border-2 border-[#025737] overflow-hidden" style={{ backgroundColor: '#01150e' }}>
        <div
          className="select-none"
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div className="grid grid-cols-[80px_repeat(6,1fr)]" style={{ backgroundColor: '#013220' }}>
            <div className="p-3 border-b border-[#025737]"></div>
            {DAYS.map(day => (
              <div key={day} className="p-3 text-center font-bold text-white border-b border-[#025737]">
                {day.substring(0, 3)}
              </div>
            ))}
          </div>

          {HOURS.map(hour =>
            MINUTES.map(minute => (
              <div key={`${hour}-${minute}`} className="grid grid-cols-[80px_repeat(6,1fr)] border-b border-[#01281a]">
                <div className="p-2 text-sm text-emerald-300 font-medium flex items-center justify-end">
                  {hour}:{minute}
                </div>
                {DAYS.map(day => {
                  const value = getValue(day, hour, minute);

                  return (
                    <div
                      key={`${day}-${hour}-${minute}`}
                      className={`p-2 border-l border-[#01281a] cursor-crosshair transition-colors duration-100 ${
                        value === 2
                          ? 'bg-yellow-600'
                          : value === 1
                          ? 'bg-emerald-600'
                          : 'hover:bg-[#013220]'
                      }`}
                      onMouseDown={() => handleMouseDown(day, hour, minute)}
                      onMouseEnter={() => handleMouseEnter(day, hour, minute)}
                    >
                      <div className="h-6"></div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </Card>

      {intervals.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-emerald-300">Selected Time Blocks:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {intervals.map((block, idx) => (
              <div
                key={`${block.day}-${block.startHour}-${block.startMin}-${idx}`}
                className="flex items-center justify-between p-3 rounded-lg border border-[#025737]"
                style={{ backgroundColor: '#013220' }}
              >
                <span className="text-sm text-white">
                  {block.day} – {block.startHour}:{String(block.startMin).padStart(2, '0')} to {block.endHour}:{String(block.endMin).padStart(2, '0')} ({block.preference === 2 ? 'Preferred' : 'Available'})
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-950"
                  onClick={() => handleDeleteSelection(block)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-emerald-400">
        Click and drag to mark 30-minute slots (green = available, yellow = preferred). Drag again to clear.
      </p>
    </div>
  );
}
