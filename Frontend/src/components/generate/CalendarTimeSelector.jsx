import React, { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 8); // 8 AM to 7 PM

export default function CalendarTimeSelector({ slotValues = {}, onSlotsChange }) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [paintValue, setPaintValue] = useState(1); // 1 = available, 0 = clear

  const getValue = (day, hour) => slotValues?.[`${day}-${hour}`] ?? 0;

  const applyValue = (day, hour, value) => {
    const key = `${day}-${hour}`;
    onSlotsChange((prev = {}) => {
      const next = { ...prev };
      next[key] = value;
      return next;
    });
  };

  const handleMouseDown = (day, hour) => {
    const current = getValue(day, hour);
    const target = current > 0 ? 0 : 1;
    setPaintValue(target);
    setIsSelecting(true);
    applyValue(day, hour, target);
  };

  const handleMouseEnter = (day, hour) => {
    if (!isSelecting) return;
    if (paintValue === 1 && getValue(day, hour) === 2) return; // keep preferred slots as 2
    applyValue(day, hour, paintValue);
  };

  const handleMouseUp = () => {
    setIsSelecting(false);
  };

  const intervals = useMemo(() => {
    const blocks = [];

    DAYS.forEach((day) => {
      const dayEntries = HOURS.map((hour) => ({
        hour,
        preference: getValue(day, hour)
      })).filter(({ preference }) => preference > 0);

      if (!dayEntries.length) return;

      let startHour = dayEntries[0].hour;
      let endHour = dayEntries[0].hour;
      let preference = dayEntries[0].preference;

      for (let i = 1; i < dayEntries.length; i += 1) {
        const { hour, preference: pref } = dayEntries[i];
        const isConsecutive = hour === endHour + 1 && pref === preference;

        if (isConsecutive) {
          endHour = hour;
        } else {
          blocks.push({ day, startHour, endHour, preference });
          startHour = hour;
          endHour = hour;
          preference = pref;
        }
      }

      blocks.push({ day, startHour, endHour, preference });
    });

    return blocks;
  }, [slotValues]);

  const handleDeleteSelection = (block) => {
    onSlotsChange((prev = {}) => {
      const next = { ...prev };
      for (let h = block.startHour; h <= block.endHour; h += 1) {
        const key = `${block.day}-${h}`;
        next[key] = 0;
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
          <div className="grid grid-cols-[80px_repeat(7,1fr)]" style={{ backgroundColor: '#013220' }}>
            <div className="p-3 border-b border-[#025737]"></div>
            {DAYS.map(day => (
              <div key={day} className="p-3 text-center font-bold text-white border-b border-[#025737]">
                {day.substring(0, 3)}
              </div>
            ))}
          </div>

          {HOURS.map(hour => (
            <div key={hour} className="grid grid-cols-[80px_repeat(7,1fr)] border-b border-[#01281a]">
              <div className="p-3 text-sm text-emerald-300 font-medium flex items-center justify-end">
                {hour}:00
              </div>
              {DAYS.map(day => {
                const value = getValue(day, hour);

                return (
                  <div
                    key={`${day}-${hour}`}
                    className={`p-3 border-l border-[#01281a] cursor-crosshair transition-colors duration-100 ${
                      value === 2
                        ? 'bg-yellow-600'
                        : value === 1
                        ? 'bg-emerald-600'
                        : 'hover:bg-[#013220]'
                    }`}
                    onMouseDown={() => handleMouseDown(day, hour)}
                    onMouseEnter={() => handleMouseEnter(day, hour)}
                  >
                    <div className="h-12"></div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </Card>

      {intervals.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-emerald-300">Selected Time Blocks:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {intervals.map((block, idx) => (
              <div
                key={`${block.day}-${block.startHour}-${idx}`}
                className="flex items-center justify-between p-3 rounded-lg border border-[#025737]"
                style={{ backgroundColor: '#013220' }}
              >
                <span className="text-sm text-white">
                  {block.day} – {block.startHour}:00 - {block.endHour + 1}:00 ({block.preference === 2 ? 'Preferred' : 'Available'})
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
        Click and drag to mark availability (green = available, yellow = preferred). Drag again to clear.
      </p>
    </div>
  );
}
