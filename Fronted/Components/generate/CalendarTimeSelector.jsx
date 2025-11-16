import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 8); // 8 AM to 7 PM

export default function CalendarTimeSelector({ selections, onSelectionsChange }) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [currentSelection, setCurrentSelection] = useState(null);

  const handleMouseDown = (day, hour) => {
    setIsSelecting(true);
    setCurrentSelection({ day, startHour: hour, endHour: hour });
  };

  const handleMouseEnter = (day, hour) => {
    if (isSelecting && currentSelection && currentSelection.day === day) {
      setCurrentSelection(prev => ({
        ...prev,
        endHour: hour
      }));
    }
  };

  const handleMouseUp = () => {
    if (currentSelection) {
      const newSelection = {
        day: currentSelection.day,
        startHour: Math.min(currentSelection.startHour, currentSelection.endHour),
        endHour: Math.max(currentSelection.startHour, currentSelection.endHour)
      };

      onSelectionsChange([...selections, newSelection]);
      setCurrentSelection(null);
    }
    setIsSelecting(false);
  };

  const isInSelection = (day, hour) => {
    // Check existing selections
    const inExisting = selections.some(sel =>
      sel.day === day && hour >= sel.startHour && hour <= sel.endHour
    );

    // Check current selection being drawn
    if (currentSelection && currentSelection.day === day) {
      const minHour = Math.min(currentSelection.startHour, currentSelection.endHour);
      const maxHour = Math.max(currentSelection.startHour, currentSelection.endHour);
      return inExisting || (hour >= minHour && hour <= maxHour);
    }

    return inExisting;
  };

  const handleDeleteSelection = (index) => {
    onSelectionsChange(selections.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <Card className="border-2 border-[#025737] overflow-hidden" style={{ backgroundColor: '#01150e' }}>
        <div
          className="select-none"
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            if (isSelecting) handleMouseUp();
          }}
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
              {DAYS.map(day => (
                <div
                  key={`${day}-${hour}`}
                  className={`p-3 border-l border-[#01281a] cursor-crosshair transition-colors duration-100 ${
                    isInSelection(day, hour)
                      ? 'bg-emerald-600'
                      : 'hover:bg-[#013220]'
                  }`}
                  onMouseDown={() => handleMouseDown(day, hour)}
                  onMouseEnter={() => handleMouseEnter(day, hour)}
                >
                  <div className="h-12"></div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>

      {/* Selected Time Blocks */}
      {selections.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-emerald-300">Selected Time Blocks:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {selections.map((sel, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-lg border border-[#025737]"
                style={{ backgroundColor: '#013220' }}
              >
                <span className="text-sm text-white">
                  {sel.day} • {sel.startHour}:00 - {sel.endHour + 1}:00
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-950"
                  onClick={() => handleDeleteSelection(idx)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-emerald-400">
        💡 Click and drag to select time blocks. You can create multiple selections.
      </p>
    </div>
  );
}
