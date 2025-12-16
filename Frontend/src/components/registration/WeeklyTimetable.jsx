import React from "react";
import { Droppable } from "@hello-pangea/dnd";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";

/* ============================================================
   CONSTANTS
   ============================================================ */

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const START_HOUR = 8;
const END_HOUR = 18;
const SLOT_MINUTES = 30;

/* generate 30-min slots */
const TIME_SLOTS = [];
for (let h = START_HOUR; h < END_HOUR; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, "0")}:00`);
  TIME_SLOTS.push(`${String(h).padStart(2, "0")}:30`);
}

/* ============================================================
   HELPERS
   ============================================================ */

const timeToMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const slotMatches = (slot, time) => {
  return timeToMinutes(slot.start_time) === timeToMinutes(time);
};

/* ============================================================
   COMPONENT
   ============================================================ */

export default function WeeklyTimetable({
  registeredCourses = [],
  availableSections = [],
}) {
  const getRegisteredForSlot = (day, time) => {
    return registeredCourses.find((course) =>
      course.schedule?.some(
        (s) => s.day === day && slotMatches(s, time)
      )
    );
  };

  const getAvailableForSlot = (day, time) => {
    return availableSections.find((course) =>
      course.schedule?.some(
        (s) => s.day === day && slotMatches(s, time)
      )
    );
  };

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-[#025737] bg-[#01150e]">
      {/* HEADER */}
      <div className="p-6 border-b-2 border-[#025737] bg-[#013220]">
        <h2 className="text-2xl font-bold text-white">Weekly Timetable</h2>
        <p className="text-sm text-emerald-300 mt-1">
          Drag from catalog → drop on highlighted slots
        </p>
      </div>

      {/* GRID */}
      <div className="overflow-x-auto">
        <div className="min-w-[1100px] p-4 grid grid-cols-[80px_repeat(5,1fr)] gap-2">
          {/* HEADER ROW */}
          <div />
          {DAYS.map((day) => (
            <div
              key={day}
              className="text-center text-white font-bold py-2 rounded-lg bg-[#013220] border border-[#025737]"
            >
              {day}
            </div>
          ))}

          {/* TIME ROWS */}
          {TIME_SLOTS.map((time) => (
            <React.Fragment key={time}>
              {/* TIME LABEL */}
              <div className="text-right pr-2 text-sm text-emerald-300">
                {time}
              </div>

              {/* DAY CELLS */}
              {DAYS.map((day) => {
                const registered = getRegisteredForSlot(day, time);
                const available = getAvailableForSlot(day, time);

                const droppableId = `slot|${day}|${time}`;

                return (
                  <Droppable key={droppableId} droppableId={droppableId}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`h-20 rounded-lg border-2 transition-all flex items-center justify-center
                          ${
                            registered
                              ? "bg-[#025737] border-[#025737]"
                              : snapshot.isDraggingOver && available
                              ? "bg-emerald-600/50 border-emerald-400"
                              : available
                              ? "bg-[#01281a] border-emerald-700"
                              : "bg-[#01150e] border-[#01281a] opacity-30"
                          }
                        `}
                      >
                        {/* REGISTERED COURSE */}
                        {registered && (
                          <div className="text-white text-center text-xs px-2">
                            <p className="font-bold">{registered.code}</p>
                            <p className="text-emerald-200">
                              {registered.schedule.find(
                                (s) => s.day === day
                              )?.room}
                            </p>
                            <Badge className="mt-1 bg-emerald-700 border-emerald-600 text-white text-[10px]">
                              <MapPin className="w-2 h-2 mr-1" />
                              {registered.campus}
                            </Badge>
                          </div>
                        )}

                        {/* AVAILABLE SLOT */}
                        {!registered && available && (
                          <div className="text-emerald-300 text-[10px] text-center">
                            {available.code}
                          </div>
                        )}

                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
