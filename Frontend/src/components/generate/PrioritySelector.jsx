import React, { useState } from "react";
import { Card } from "@/components/ui/card";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);

export default function PrioritySelector({ slotValues = {}, onSlotsChange }) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [paintValue, setPaintValue] = useState(2); // 2 = preferred, 1 = available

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
    if (current === 0) return; // cannot set preference on unavailable slot

    const target = current === 2 ? 1 : 2; // toggle between available and preferred
    setPaintValue(target);
    setIsSelecting(true);
    applyValue(day, hour, target);
  };

  const handleMouseEnter = (day, hour) => {
    if (!isSelecting) return;
    if (getValue(day, hour) === 0) return;
    applyValue(day, hour, paintValue);
  };

  const handleMouseUp = () => {
    setIsSelecting(false);
  };

  const handleCellClick = (day, hour) => {
    if (isSelecting) return;
    const current = getValue(day, hour);
    if (current === 0) return;
    const target = current === 2 ? 1 : 2;
    applyValue(day, hour, target);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-4 justify-center">
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-yellow-600" style={{ backgroundColor: '#1a1400' }}>
          <div className="w-4 h-4 bg-yellow-500 rounded"></div>
          <span className="text-sm font-medium text-yellow-300">Preferred (2)</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-[#025737]" style={{ backgroundColor: '#013220' }}>
          <div className="w-4 h-4 bg-emerald-700 rounded"></div>
          <span className="text-sm font-medium text-emerald-300">Available (1)</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-slate-700" style={{ backgroundColor: '#0f172a' }}>
          <div className="w-4 h-4 bg-slate-600 rounded"></div>
          <span className="text-sm font-medium text-slate-200">Unavailable (0)</span>
        </div>
      </div>

      <Card
        className="border-2 border-[#025737] overflow-hidden select-none"
        style={{ backgroundColor: '#01150e' }}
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
              const isAvailable = value > 0;

              return (
                <div
                  key={`${day}-${hour}`}
                  className={`p-3 border-l border-[#01281a] transition-all duration-100 ${
                    isAvailable ? 'cursor-pointer' : 'opacity-30'
                  } ${
                    value === 2
                      ? 'bg-yellow-600 hover:bg-yellow-700'
                      : value === 1
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-transparent'
                  }`}
                  onMouseDown={() => handleMouseDown(day, hour)}
                  onMouseEnter={() => handleMouseEnter(day, hour)}
                  onClick={() => handleCellClick(day, hour)}
                >
                  <div className="h-12 flex items-center justify-center">
                    {value > 0 && <span className="text-2xl font-bold text-white">{value}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </Card>

      <p className="text-xs text-emerald-400">
        Paint preferred slots (2) inside your availability. Click or drag to toggle between 2 and 1; unavailable slots stay at 0.
      </p>
    </div>
  );
}
