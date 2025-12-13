import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TIME_SLOTS = [
  "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"
];

const SECTION_COLORS = [
  'bg-blue-600',
  'bg-purple-600',
  'bg-pink-600',
  'bg-orange-600',
  'bg-teal-600'
];

export default function WeeklyTimetable({
  registeredCourses,
  availableSections,
  onSelectSection
}) {
  const getCourseForSlot = (day, time) => {
    return registeredCourses.find(course => {
      if (!course.schedule) return false;
      return course.schedule.some(slot => {
        if (slot.day !== day) return false;
        const slotHour = parseInt(slot.start_time.split(":")[0]);
        const timeHour = parseInt(time.split(":")[0]);
        return slotHour === timeHour;
      });
    });
  };

  const getAvailableSectionForSlot = (day, time) => {
    if (!availableSections || availableSections.length === 0) return null;

    return availableSections.find(section => {
      return section.schedule.some(slot => {
        if (slot.day !== day) return false;
        const slotHour = parseInt(slot.start_time.split(":")[0]);
        const timeHour = parseInt(time.split(":")[0]);
        return slotHour === timeHour;
      });
    });
  };

  const getSectionColor = (section) => {
    if (!availableSections) return '';
    const index = availableSections.findIndex(s => s.id === section.id);
    return SECTION_COLORS[index % SECTION_COLORS.length];
  };

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-[#025737]" style={{ backgroundColor: '#01150e' }}>
      <div className="p-6 border-b-2 border-[#025737]" style={{ backgroundColor: '#013220' }}>
        <h2 className="text-2xl font-bold text-white">Weekly Timetable</h2>
        <p className="text-sm text-emerald-300 mt-1">
          {availableSections && availableSections.length > 0
            ? `Showing ${availableSections.length} available section${availableSections.length > 1 ? 's' : ''} - Click to select`
            : 'Click a course from catalog to see available times'}
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <div className="grid grid-cols-[80px_repeat(7,1fr)] gap-2 p-4">
            {/* Header */}
            <div className="sticky left-0 z-10" style={{ backgroundColor: '#01150e' }}></div>
            {DAYS.map(day => (
              <div
                key={day}
                className="text-center font-bold text-white py-3 rounded-lg border border-[#025737]"
                style={{ backgroundColor: '#013220' }}
              >
                {day}
              </div>
            ))}

            {/* Time slots */}
            {TIME_SLOTS.map(time => (
              <React.Fragment key={time}>
                <div
                  className="sticky left-0 z-10 text-sm font-medium text-emerald-200 py-2 flex items-center justify-end pr-3"
                  style={{ backgroundColor: '#01150e' }}
                >
                  {time}
                </div>
                {DAYS.map(day => {
                  const registeredCourse = getCourseForSlot(day, time);
                  const availableSection = getAvailableSectionForSlot(day, time);

                  const slotData = registeredCourse?.schedule?.find(s =>
                    s.day === day && parseInt(s.start_time.split(":")[0]) === parseInt(time.split(":")[0])
                  );

                  const availableSlotData = availableSection?.schedule?.find(s =>
                    s.day === day && parseInt(s.start_time.split(":")[0]) === parseInt(time.split(":")[0])
                  );

                  return (
                    <div
                      key={`${day}-${time}`}
                      className={`relative h-20 rounded-lg border-2 transition-all duration-200 ${
                        registeredCourse
                          ? 'border-[#025737] cursor-default'
                          : availableSection
                          ? `border-emerald-400 cursor-pointer hover:shadow-lg ${getSectionColor(availableSection)} hover:opacity-90`
                          : 'border-[#01281a] bg-[#01150e] opacity-30'
                      }`}
                      style={
                        registeredCourse
                          ? { backgroundColor: '#025737' }
                          : availableSection
                          ? {}
                          : { backgroundColor: '#01150e' }
                      }
                      onClick={() => {
                        if (availableSection && !registeredCourse) {
                          onSelectSection(availableSection);
                        }
                      }}
                    >
                      {registeredCourse ? (
                        <div className="h-full p-2 flex flex-col justify-between">
                          <div>
                            <p className="font-bold text-sm text-white leading-tight">{registeredCourse.code}</p>
                            <p className="text-xs text-emerald-200">{slotData?.room}</p>
                          </div>
                          <Badge className="text-[10px] w-fit bg-emerald-700 text-white border-emerald-600">
                            <MapPin className="w-2 h-2 mr-1" />
                            {registeredCourse.campus === "Main Campus" ? "Main" : "North"}
                          </Badge>
                        </div>
                      ) : availableSection ? (
                        <div className="h-full flex flex-col items-center justify-center text-white p-2">
                          <p className="text-sm font-bold">{availableSection.code}</p>
                          <p className="text-[10px] mt-1">
                            {availableSlotData?.start_time} - {availableSlotData?.end_time}
                          </p>
                          <p className="text-[9px] text-white/80 mt-1">{availableSection.instructor}</p>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
