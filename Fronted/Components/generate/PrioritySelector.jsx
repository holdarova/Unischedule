import React, { useState } from "react";
import { Card } from "@/components/ui/card";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function PrioritySelector({ selections, priorities, onPriorityChange }) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [currentPriority, setCurrentPriority] = useState(1);
  const [selectionStart, setSelectionStart] = useState(null);

  const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);

  const isInSelection = (day, hour) => {
    return selections.some(sel =>
      sel.day === day && hour >= sel.startHour && hour <= sel.endHour
    );
  };

  const getPriority = (day, hour) => {
    const key = `${day}-${hour}`;
    return priorities[key] ?? null;
  };

  const handleMouseDown = (day, hour) => {
    if (!isInSelection(day, hour)) return;

    const currentVal = getPriority(day, hour);
    // If cell has priority, start erasing mode (set to null)
    // Otherwise start with priority 1
    const newPriority = currentVal !== null ? null : 1;
    setCurrentPriority(newPriority);
    setIsSelecting(true);
    setSelectionStart({ day, hour });

    const key = `${day}-${hour}`;
    onPriorityChange({
      ...priorities,
      [key]: newPriority
    });
  };

  const handleMouseEnter = (day, hour) => {
    if (!isSelecting || !isInSelection(day, hour)) return;

    const key = `${day}-${hour}`;
    onPriorityChange({
      ...priorities,
      [key]: currentPriority
    });
  };

  const handleMouseUp = () => {
    setIsSelecting(false);
    setSelectionStart(null);
  };

  const handleCellClick = (day, hour) => {
    if (!isInSelection(day, hour)) return;

    const key = `${day}-${hour}`;
    const current = priorities[key];

    let newValue;
    if (current === null || current === undefined) {
      newValue = 1;
    } else if (current === 1) {
      newValue = 0;
    } else {
      newValue = null;
    }

    onPriorityChange({
      ...priorities,
      [key]: newValue
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-4 justify-center">
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-yellow-600" style={{ backgroundColor: '#1a1400' }}>
          <div className="w-4 h-4 bg-yellow-500 rounded"></div>
          <span className="text-sm font-medium text-yellow-300">Preferred (1)</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-[#025737]" style={{ backgroundColor: '#013220' }}>
          <div className="w-4 h-4 bg-emerald-700 rounded"></div>
          <span className="text-sm font-medium text-emerald-300">Acceptable (0)</span>
        </div>
      </div>

      <Card
        className="border-2 border-[#025737] overflow-hidden select-none"
        style={{ backgroundColor: '#01150e' }}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div className="grid grid-cols-[80px_repeat(5,1fr)]" style={{ backgroundColor: '#013220' }}>
          <div className="p-3 border-b border-[#025737]"></div>
          {DAYS.map(day => (
            <div key={day} className="p-3 text-center font-bold text-white border-b border-[#025737]">
              {day.substring(0, 3)}
            </div>
          ))}
        </div>

        {HOURS.map(hour => (
          <div key={hour} className="grid grid-cols-[80px_repeat(5,1fr)] border-b border-[#01281a]">
            <div className="p-3 text-sm text-emerald-300 font-medium flex items-center justify-end">
              {hour}:00
            </div>
            {DAYS.map(day => {
              const inSelection = isInSelection(day, hour);
              const priority = getPriority(day, hour);

              return (
                <div
                  key={`${day}-${hour}`}
                  className={`p-3 border-l border-[#01281a] transition-all duration-100 ${
                    inSelection ? 'cursor-pointer' : 'opacity-30'
                  } ${
                    priority === 1
                      ? 'bg-yellow-600 hover:bg-yellow-700'
                      : priority === 0
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : inSelection
                      ? 'bg-emerald-600 opacity-30 hover:bg-emerald-700'
                      : 'bg-transparent'
                  }`}
                  onMouseDown={() => handleMouseDown(day, hour)}
                  onMouseEnter={() => handleMouseEnter(day, hour)}
                  onClick={() => !isSelecting && handleCellClick(day, hour)}
                >
                  <div className="h-12 flex items-center justify-center">
                    {priority === 1 && <span className="text-2xl font-bold text-white">1</span>}
                    {priority === 0 && <span className="text-2xl font-bold text-white">0</span>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </Card>

      <p className="text-xs text-emerald-400">
        💡 Click and drag to paint priorities, or click individual cells (once for 1, twice for 0, three times to clear)
      </p>
    </div>
  );
}
