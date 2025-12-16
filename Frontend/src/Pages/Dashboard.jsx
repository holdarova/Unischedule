import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  Calendar,
  Users,
  ChevronRight,
  Clock,
  MapPin,
  TrendingUp,
  Award,
  Sparkles,
  Download,
  Mail,
  Printer,
  Share2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  FileText,
  Zap,
  GitCompare,
  Camera,
} from "lucide-react";
import { createPageUrl } from "@/utils";
import { UserApi } from "@/localApi/user";
import { Registration } from "@/localApi/registration";
import { Catalog } from "@/localApi/catalog";
import { SavedSchedule } from "@/localApi/savedSchedule";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const user = UserApi.me();

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function Dashboard() {
  const today = new Date();
  const todayName = DAYS[today.getDay()];
  const currentHour = today.getHours();
  const currentMinutes = today.getMinutes();
  const currentTime = currentHour * 60 + currentMinutes;

  const formattedDate = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // State
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [compareDialogOpen, setCompareDialogOpen] = useState(false);
  const [checklistDialogOpen, setChecklistDialogOpen] = useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checklist, setChecklist] = useState({
    prerequisites: false,
    conflicts: false,
    professors: false,
    locations: false,
    screenshot: false,
    courseCodes: false,
  });
  const [customTasks, setCustomTasks] = useState([]);
  const [newTaskInput, setNewTaskInput] = useState("");
  const [importantDates, setImportantDates] = useState([
    { name: "Registration Opens", date: "", reminder: false },
    { name: "Add/Drop Deadline", date: "", reminder: false },
    { name: "Semester Start Date", date: "", reminder: false },
  ]);

  // Load data
  const { data: allCourses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
      const response = await fetch(`${baseUrl}/courses/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          searchTerm: "",
          category: null,
          collegeId: null,
          majorId: null,
          courseLanguage: null,
          credits: 0,
          daysOfWeek: [],
          campus: 0,
          timeOfDay: "ALL",
        }),
      });
      const data = await response.json();
      const flattened = Object.values(data || {}).flat();

      return flattened.map((course) => {
        const placements = course.timeRoomPlacements || [];
        const CAMPUS_LOOKUP = { 1: "HSSC", 2: "NSC", 3: "iCampus" };

        return {
          id: course.id || course.courseCode,
          code: course.courseCode,
          base_code: course.shortCourseCode,
          name: course.name_english || course.name_korean || course.courseCode,
          campus: CAMPUS_LOOKUP[course.campus] || "Unknown",
          credits: Number(course.credits) || 0,
          schedule: placements.map((slot) => ({
            day: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][
              (slot.day_of_week - 1 ?? 0)
            ] || "Monday",
            start_time: (slot.start_time ?? "").toString().slice(0, 5),
            end_time: (slot.end_time ?? "").toString().slice(0, 5),
            room: slot.classroom || "TBD",
          })),
          instructor:
            (course.instructor && course.instructor.instructor_name) ||
            (course.instructor_id ? `Instructor ${course.instructor_id}` : "TBD"),
        };
      });
    },
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ["registrations"],
    queryFn: () => Registration.list(),
  });

  const { data: catalog = [] } = useQuery({
    queryKey: ["catalog"],
    queryFn: () => Catalog.list(),
  });

  const { data: savedSchedules = [] } = useQuery({
    queryKey: ["savedSchedules"],
    queryFn: () => SavedSchedule.list(),
  });

  const [selectedScheduleId, setSelectedScheduleId] = useState(null);

  const activeSchedule = useMemo(() => {
    // If user manually selected a schedule, use that
    if (selectedScheduleId) {
      return savedSchedules.find((s) => s.id === selectedScheduleId) || null;
    }
    // Otherwise use the one marked as active
    return savedSchedules.find((s) => s.is_active) || null;
  }, [savedSchedules, selectedScheduleId]);

  // Calculate stats - use courses from active schedule if available
  const registeredCourses = useMemo(() => {
    // If we have an active schedule selected, use its courses
    if (activeSchedule && activeSchedule.courses && activeSchedule.courses.length > 0) {
      return activeSchedule.courses.map((scheduleCourse) => {
        // Try to find the full course data
        const fullCourse = allCourses.find((c) => c.code === scheduleCourse.code);
        // If found, use it; otherwise use what we have from the schedule
        return fullCourse || scheduleCourse;
      });
    }

    // Fallback to registrations (for backward compatibility)
    return registrations
      .filter((r) => r.status === "registered")
      .map((r) => allCourses.find((c) => c.code === r.course_code))
      .filter(Boolean);
  }, [activeSchedule, registrations, allCourses]);

  const totalCredits = useMemo(() => {
    return registeredCourses.reduce((sum, c) => sum + (c.credits || 0), 0);
  }, [registeredCourses]);

  const todayClasses = useMemo(() => {
    return registeredCourses
      .filter((course) =>
        course.schedule?.some((slot) => slot.day === todayName)
      )
      .map((course) => ({
        ...course,
        todaySlots: course.schedule.filter((slot) => slot.day === todayName),
      }))
      .sort((a, b) => {
        const aTime = a.todaySlots[0].start_time.replace(":", "");
        const bTime = b.todaySlots[0].start_time.replace(":", "");
        return aTime.localeCompare(bTime);
      });
  }, [registeredCourses, todayName]);

  const nextClass = useMemo(() => {
    for (const cls of todayClasses) {
      for (const slot of cls.todaySlots) {
        const [h, m] = slot.start_time.split(":").map(Number);
        const classTime = h * 60 + m;
        if (classTime > currentTime) {
          return { ...cls, slot };
        }
      }
    }
    return null;
  }, [todayClasses, currentTime]);

  const campusBreakdown = useMemo(() => {
    const counts = { HSSC: 0, NSC: 0, iCampus: 0 };
    registeredCourses.forEach((c) => {
      if (counts[c.campus] !== undefined) counts[c.campus]++;
    });
    return counts;
  }, [registeredCourses]);

  const mostPopularCampus = useMemo(() => {
    return Object.entries(campusBreakdown).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";
  }, [campusBreakdown]);

  const scheduleCompletion = useMemo(() => {
    if (totalCredits === 0) return 0;
    return Math.min(100, Math.round((totalCredits / 15) * 100));
  }, [totalCredits]);

  // Campus conflict detection
  const campusConflicts = useMemo(() => {
    const conflicts = [];
    const sortedClasses = [...registeredCourses].sort((a, b) => {
      const aTime = a.schedule?.[0]?.start_time || "00:00";
      const bTime = b.schedule?.[0]?.start_time || "00:00";
      return aTime.localeCompare(bTime);
    });

    for (let i = 0; i < sortedClasses.length - 1; i++) {
      const current = sortedClasses[i];
      const next = sortedClasses[i + 1];

      if (current.campus !== next.campus) {
        current.schedule?.forEach((slot1) => {
          next.schedule?.forEach((slot2) => {
            if (slot1.day === slot2.day) {
              const end1 = parseInt(slot1.end_time.replace(":", ""));
              const start2 = parseInt(slot2.start_time.replace(":", ""));
              const gap = start2 - end1;

              if (gap < 100 && gap > 0) {
                conflicts.push({
                  day: slot1.day,
                  from: current,
                  to: next,
                  gap: gap,
                });
              }
            }
          });
        });
      }
    }

    return conflicts;
  }, [registeredCourses]);

  // Export functions
  const copyCourseCodes = () => {
    const codes = registeredCourses.map((c) => c.code).join(", ");
    navigator.clipboard.writeText(codes);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportToGoogleCalendar = () => {
    // Generate ICS format
    let icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//UniSchedule//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:My Class Schedule
X-WR-TIMEZONE:Asia/Seoul
`;

    registeredCourses.forEach((course) => {
      course.schedule?.forEach((slot) => {
        const dayMap = {
          Monday: 1,
          Tuesday: 2,
          Wednesday: 3,
          Thursday: 4,
          Friday: 5,
          Saturday: 6,
          Sunday: 0,
        };

        const startTime = slot.start_time.replace(":", "");
        const endTime = slot.end_time.replace(":", "");

        icsContent += `BEGIN:VEVENT
DTSTART:20250101T${startTime}00Z
DTEND:20250101T${endTime}00Z
RRULE:FREQ=WEEKLY;BYDAY=${slot.day.substring(0, 2).toUpperCase()}
SUMMARY:${course.code} - ${course.name}
LOCATION:${slot.room}, ${course.campus}
DESCRIPTION:Instructor: ${course.instructor}
END:VEVENT
`;
      });
    });

    icsContent += "END:VCALENDAR";

    const blob = new Blob([icsContent], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-schedule.ics";
    a.click();
  };

  const printSchedule = () => {
    // Create a print-friendly view
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>My Class Schedule - ${activeSchedule?.name || 'Schedule'}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { color: #059669; border-bottom: 3px solid #059669; padding-bottom: 10px; }
          .header { margin-bottom: 20px; }
          .stats { display: flex; gap: 20px; margin-bottom: 20px; }
          .stat-box { padding: 10px; border: 2px solid #059669; border-radius: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #059669; color: white; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .course-codes { background: #f0fdf4; padding: 15px; border-radius: 8px; margin-top: 20px; }
          @media print {
            body { padding: 10px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>My Class Schedule</h1>
          <p><strong>Schedule:</strong> ${activeSchedule?.name || 'N/A'} | <strong>Total Credits:</strong> ${totalCredits}</p>
          <p><strong>Printed:</strong> ${new Date().toLocaleDateString()}</p>
        </div>

        <h2>Course List</h2>
        <table>
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Name</th>
              <th>Credits</th>
              <th>Instructor</th>
              <th>Campus</th>
              <th>Schedule</th>
            </tr>
          </thead>
          <tbody>
            ${registeredCourses.map(course => `
              <tr>
                <td><strong>${course.code}</strong></td>
                <td>${course.name}</td>
                <td>${course.credits}</td>
                <td>${course.instructor}</td>
                <td>${course.campus}</td>
                <td>
                  ${course.schedule?.map(s =>
                    `${s.day} ${s.start_time}-${s.end_time} (${s.room})`
                  ).join('<br>') || 'N/A'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="course-codes">
          <h3>Quick Registration Codes</h3>
          <p><strong>Copy these codes for registration:</strong></p>
          <p style="font-family: monospace; font-size: 14px;">
            ${registeredCourses.map(c => c.code).join(', ')}
          </p>
        </div>

        <script>window.print();</script>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const emailSchedule = () => {
    const scheduleText = `MY CLASS SCHEDULE - ${activeSchedule?.name || 'Schedule'}
${new Date().toLocaleDateString()}
${'='.repeat(60)}

SUMMARY:
- Total Courses: ${registeredCourses.length}
- Total Credits: ${totalCredits}

COURSE LIST:
${registeredCourses.map((c, idx) => `
${idx + 1}. ${c.code} - ${c.name} (${c.credits} credits)
   Instructor: ${c.instructor}
   Campus: ${c.campus}
   Schedule:
${c.schedule?.map(s => `   - ${s.day} ${s.start_time}-${s.end_time} @ Room ${s.room}`).join('\n') || '   - TBD'}
`).join('\n')}

QUICK REGISTRATION CODES:
${registeredCourses.map(c => c.code).join(', ')}

${'='.repeat(60)}
Generated by UniSchedule
`;

    const subject = encodeURIComponent(`My Class Schedule - ${activeSchedule?.name || 'Fall 2024'}`);
    const body = encodeURIComponent(scheduleText);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const saveAsImage = () => {
    if (navigator.share) {
      // If Web Share API is available
      navigator.share({
        title: `My Class Schedule - ${activeSchedule?.name || 'Schedule'}`,
        text: `Check out my schedule!\n\n${registeredCourses.map(c => `${c.code} - ${c.name}`).join('\n')}`,
      }).catch(() => {
        alert("💡 Tip: Use your browser's screenshot tool:\n\n• Windows: Win + Shift + S\n• Mac: Cmd + Shift + 4\n• Mobile: Power + Volume Down");
      });
    } else {
      alert("💡 Tip: Use your browser's screenshot tool:\n\n• Windows: Win + Shift + S\n• Mac: Cmd + Shift + 4\n• Mobile: Power + Volume Down");
    }
  };

  const checklistComplete = Object.values(checklist).every(Boolean);

  // NO ACTIVE SCHEDULE STATE
  if (!activeSchedule || !activeSchedule.courses || activeSchedule.courses.length === 0) {
    return (
      <div className="w-full flex flex-col gap-8 p-4 md:p-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">
            Welcome back, {user?.full_name || "Student"}! 👋
          </h1>
          <p className="text-gray-600 mt-1">{formattedDate}</p>
        </div>

        {/* Empty State - No Active Schedule */}
        <Card className="p-12 text-center border-4 border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50 via-green-50 to-emerald-50 shadow-lg rounded-3xl">
          <div className="max-w-2xl mx-auto">
            <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Sparkles className="w-12 h-12 text-white" />
            </div>

            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Ready to Plan Your Semester?
            </h2>

            {savedSchedules.length > 0 ? (
              <>
                <p className="text-lg text-gray-700 mb-6">
                  You have {savedSchedules.length} saved schedule option
                  {savedSchedules.length > 1 ? "s" : ""}. Select one to see it
                  come to life!
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                  {savedSchedules.map((schedule) => (
                    <Card
                      key={schedule.id}
                      onClick={() => setSelectedScheduleId(schedule.id)}
                      className="p-6 border-2 border-emerald-600 hover:shadow-lg hover:scale-105 transition-all cursor-pointer"
                    >
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {schedule.name}
                      </h3>
                      <div className="space-y-2 text-sm text-gray-600">
                        <p>📚 {schedule.courses?.length || 0} courses</p>
                        <p>🎓 {schedule.total_credits || 0} credits</p>
                      </div>
                      <Badge className={`mt-3 ${
                        schedule.is_active
                          ? "bg-emerald-600"
                          : "bg-gray-400"
                      }`}>
                        {schedule.is_active ? "Previously Active" : "Saved"}
                      </Badge>

                      <Button
                        className="w-full mt-3 bg-emerald-600 hover:bg-emerald-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedScheduleId(schedule.id);
                        }}
                      >
                        View This Schedule
                      </Button>
                    </Card>
                  ))}
                </div>

              </>
            ) : (
              <>
                <p className="text-lg text-gray-700 mb-6">
                  Start by generating a schedule or browsing courses to add to
                  your catalog.
                </p>

                <div className="flex gap-4 justify-center">
                  <Link to={createPageUrl("Generate")}>
                    <Button
                      size="lg"
                      className="bg-emerald-600 hover:bg-emerald-700 text-lg px-8"
                    >
                      <Sparkles className="mr-2" />
                      Generate Schedule
                    </Button>
                  </Link>

                  <Link to={createPageUrl("Courses")}>
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 text-lg px-8"
                    >
                      <BookOpen className="mr-2" />
                      Browse Courses
                    </Button>
                  </Link>
                </div>
              </>
            )}

            {/* Recent Activity */}
            <div className="mt-12 pt-8 border-t border-emerald-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Recent Activity
              </h3>
              <div className="space-y-2 text-sm text-gray-600">
                {savedSchedules.length > 0 && (
                  <p>
                    ✨ Generated {savedSchedules.length} schedule
                    {savedSchedules.length > 1 ? "s" : ""}
                  </p>
                )}
                <p>📚 {catalog.length} courses in catalog</p>
                <p>🎯 Ready to plan your semester</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // ACTIVE SCHEDULE STATE - Show full dashboard
  return (
    <div className="w-full flex flex-col gap-8 p-4 md:p-8">
      {/* HEADER */}
      <div className="flex justify-between items-start mb-2">
        <div>
          <h1 className="text-5xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.full_name || "Student"}! 👋
          </h1>
          <p className="text-lg text-gray-600">{formattedDate}</p>
          <div className="flex items-center gap-3 mt-3">
            <Badge className="bg-emerald-600 text-white px-3 py-1 text-sm">
              Active Schedule: {activeSchedule.name}
            </Badge>
          </div>
        </div>

        {/* Schedule Selector */}
        {savedSchedules.length > 1 && (
          <Card className="p-5 border-2 border-emerald-600 bg-gradient-to-br from-emerald-50 to-green-50 shadow-lg rounded-2xl">
            <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-emerald-600" />
              Switch Schedule:
            </p>
            <div className="flex gap-2 flex-wrap">
              {savedSchedules.map((schedule) => (
                <Button
                  key={schedule.id}
                  onClick={() => setSelectedScheduleId(schedule.id)}
                  size="sm"
                  className={`transition-all ${
                    schedule.id === activeSchedule?.id
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md scale-105 border-2 border-emerald-700"
                      : "bg-white border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-100 font-semibold"
                  }`}
                >
                  {schedule.name}
                </Button>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* TOP STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={<BookOpen className="w-7 h-7 text-white" />}
          label="Enrolled Courses"
          value={registeredCourses.length}
          gradient="from-green-500 to-emerald-600"
        />

        <StatCard
          icon={<GraduationCap className="w-7 h-7 text-white" />}
          label="Total Credits"
          value={totalCredits}
          gradient="from-green-400 to-emerald-500"
        />

        <StatCard
          icon={<Calendar className="w-7 h-7 text-white" />}
          label="Classes Today"
          value={todayClasses.length}
          gradient="from-teal-400 to-blue-400"
        />

        <StatCard
          icon={<Users className="w-7 h-7 text-white" />}
          label="In Catalog"
          value={catalog.length}
          gradient="from-blue-500 to-blue-600"
        />
      </div>

      {/* EXPORT & ACTIONS */}
      <Card className="p-6 bg-gradient-to-br from-purple-50 via-pink-50 to-purple-50 border-2 border-purple-300 shadow-lg rounded-2xl">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="w-6 h-6 text-purple-600" />
            Quick Actions
          </h2>
          <p className="text-sm text-gray-700 mt-1 font-medium">
            Export, share, or prepare for registration
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 ">
          <ActionButton
            icon={<Calendar />}
            label="Export to Calendar"
            onClick={() => setExportDialogOpen(true)}
          />
          <ActionButton
            icon={<GitCompare />}
            label="Compare Options"
            onClick={() => setCompareDialogOpen(true)}
            disabled={savedSchedules.length < 2}
          />
          <ActionButton
            icon={<Clock />}
            label="Set Reminders"
            onClick={() => setReminderDialogOpen(true)}
          />
          <ActionButton
            icon={<FileText />}
            label="Registration Checklist"
            onClick={() => setChecklistDialogOpen(true)}
          />
        </div>
      </Card>

      {/* WARNINGS */}
      {campusConflicts.length > 0 && (
        <Card className="p-6 bg-amber-50 border-2 border-amber-400">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 mt-1" />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">
                Campus Travel Warnings
              </h3>
              <div className="space-y-2">
                {campusConflicts.map((conflict, idx) => (
                  <p key={idx} className="text-sm text-gray-700">
                    ⚠️ <strong>{conflict.day}</strong>: {conflict.from.code} (
                    {conflict.from.campus}) → {conflict.to.code} (
                    {conflict.to.campus}) - Only {Math.floor(conflict.gap / 100)}
                    hr {conflict.gap % 100} min gap
                  </p>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* NEXT CLASS / TODAY'S SCHEDULE */}
      {nextClass ? (
        <Card className="bg-gradient-to-r from-emerald-500 to-green-600 text-white p-6 shadow-lg border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90 mb-1">Next Class</p>
              <h3 className="text-2xl font-bold">{nextClass.code}</h3>
              <p className="text-lg mt-1">{nextClass.name}</p>
              <div className="flex items-center gap-4 mt-3 text-sm">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {nextClass.slot.start_time} - {nextClass.slot.end_time}
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  Room {nextClass.slot.room}
                </div>
              </div>
            </div>
            <Badge className="bg-gray text-emerald-900 border-2 border-emerald-500 text-white px-15 py-4 font-bold">
              {nextClass.campus}
            </Badge>
          </div>
        </Card>
      ) : todayClasses.length === 0 ? (
        <Card className="py-16 flex flex-col items-center border-2 border-emerald-200 bg-emerald-50">
          <Calendar className="w-12 h-12 text-emerald-600 mb-3" />
          <p className="text-lg font-semibold text-gray-800">
            No Classes Today! 🎉
          </p>
          <p className="text-gray-600 mt-1">Enjoy your free time!</p>
        </Card>
      ) : (
        <Card className="py-16 flex flex-col items-center border-2 border-gray-200">
          <Clock className="w-12 h-12 text-gray-400 mb-3" />
          <p className="text-lg font-semibold text-gray-800">
            All Classes Completed for Today
          </p>
          <p className="text-gray-600 mt-1">Great work! 🌟</p>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-8">
          {/* TODAY'S SCHEDULE */}
          {todayClasses.length > 0 && (
            <Card className="p-6 border-2 border-emerald-600 shadow-lg rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-100 p-2 rounded-lg">
                    <Calendar className="w-5 h-5 text-emerald-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-800">
                    Today's Schedule
                  </h2>
                </div>
                <Badge className="bg-emerald-600 text-white px-3 py-1">
                  {todayClasses.length}{" "}
                  {todayClasses.length === 1 ? "class" : "classes"}
                </Badge>
              </div>

              <div className="space-y-3">
                {todayClasses.map((cls) =>
                  cls.todaySlots.map((slot, idx) => (
                    <div
                      key={`${cls.code}-${idx}`}
                      className="border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold text-gray-900 text-lg">{cls.code}</p>
                          <p className="text-sm text-gray-700 mt-1">{cls.name}</p>
                          <div className="flex items-center gap-3 mt-3 text-sm text-gray-600">
                            <span className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg">
                              <Clock className="w-4 h-4" />
                              {slot.start_time} - {slot.end_time}
                            </span>
                            <span className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg">
                              <MapPin className="w-4 h-4" />
                              Room {slot.room}
                            </span>
                          </div>
                        </div>
                        <Badge
                          className="bg-emerald-600 border-2 border-emerald-700 px-3 py-1 font-bold shadow-sm"
                          style={{ color: 'white', backgroundColor: '#059669' }}
                        >
                          {cls.campus}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          )}

          {/* MY COURSES */}
          <Card className="p-6 border-2 border-emerald-600">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-semibold text-gray-800">
                  My Courses
                </h2>
              </div>

              <Link to={createPageUrl("Registration")}>
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  Edit Schedule
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {registeredCourses.map((course) => (
                <div
                  key={course.code}
                  className="border-2 border-gray-200 rounded-lg p-4 hover:border-emerald-600 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-bold text-gray-900">{course.code}</p>
                    <Badge className="bg-emerald-600 text-white">
                      {course.credits} CR
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700 mb-1">{course.name}</p>
                  <p className="text-sm text-gray-500">{course.instructor}</p>
                  <Badge variant="outline" className="mt-2">
                    {course.campus}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          {/* INSIGHTS */}
          <Card className="p-6 border-2 border-blue-600">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-semibold text-gray-800">
                Your Insights
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                <p className="text-sm text-gray-600">Most Popular Campus</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">
                  {mostPopularCampus}
                </p>
              </div>

              <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
                <p className="text-sm text-gray-600">Schedule Completion</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-2xl font-bold text-green-600">
                    {scheduleCompletion}%
                  </p>
                  <p className="text-sm text-gray-500">of 15 credits</p>
                </div>
              </div>

              <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
                <p className="text-sm text-gray-600">HSSC Classes</p>
                <p className="text-2xl font-bold text-purple-600">
                  {campusBreakdown.HSSC}
                </p>
              </div>

              <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
                <p className="text-sm text-gray-600">NSC Classes</p>
                <p className="text-2xl font-bold text-orange-600">
                  {campusBreakdown.NSC}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-8">
          {/* COURSE CODES FOR REGISTRATION */}
          <Card className="p-6 border-2 border-emerald-600">
            <h2 className="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-600" />
              Quick Registration
            </h2>

            <p className="text-sm text-gray-600 mb-3">
              Copy these codes to paste into your university's registration
              system:
            </p>

            <div className="bg-gray-100 p-3 rounded-lg mb-3 font-mono text-sm">
              {registeredCourses.map((c) => c.code).join(", ")}
            </div>

            <Button
              onClick={copyCourseCodes}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              {copied ? (
                <>
                  <CheckCircle2 className="mr-2" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-2" />
                  Copy All Codes
                </>
              )}
            </Button>

            <div className="mt-4 pt-4 border-t">
              <p className="text-xs text-gray-600 mb-2">
                Registration Priority:
              </p>
              <ol className="text-xs text-gray-700 space-y-1">
                {registeredCourses.slice(0, 3).map((c, idx) => (
                  <li key={c.code}>
                    {idx + 1}. {c.code} - {c.name}
                  </li>
                ))}
              </ol>
            </div>
          </Card>

          {/* RECOMMENDATIONS */}
          {scheduleCompletion < 80 && (
            <Card className="p-6 border-2 border-amber-500 bg-amber-50">
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-5 h-5 text-amber-600" />
                <h2 className="text-lg font-semibold text-gray-800">
                  Recommendation
                </h2>
              </div>
              <p className="text-sm text-gray-700 mb-3">
                You're at <strong>{totalCredits} credits</strong>. Consider
                adding more courses to reach the recommended 12-15 credits.
              </p>
              <Link to={createPageUrl("Generate")}>
                <Button className="w-full bg-amber-600 hover:bg-amber-700">
                  Generate Schedule
                </Button>
              </Link>
            </Card>
          )}

          {/* ACADEMIC TIPS */}
          <Card className="p-6 border-2 border-emerald-600">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Academic Tips
            </h2>

            <TipCard
              title="Balance Your Load"
              subtitle="Aim for 12–15 credits per semester"
              icon="📚"
            />

            <TipCard
              title="Plan Ahead"
              subtitle="Use our AI schedule generator"
              icon="🧠"
            />

            <TipCard
              title="Early Registration"
              subtitle="Popular courses fill up quickly!"
              icon="⚡"
            />
          </Card>
        </div>
      </div>

      {/* EXPORT DIALOG */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="bg-white max-w-lg">
          <DialogHeader>
            <DialogTitle>Export Your Schedule</DialogTitle>
            <DialogDescription>
              Choose how you'd like to export or share your schedule
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <ExportOption
              icon={<Calendar />}
              title="Export to Calendar"
              description="Download .ics file for Google/Outlook/Apple Calendar"
              onClick={exportToGoogleCalendar}
            />

            <ExportOption
              icon={<Mail />}
              title="Email to Myself"
              description="Send schedule details to your email"
              onClick={emailSchedule}
            />

            <ExportOption
              icon={<Printer />}
              title="Print Schedule"
              description="Print a physical copy"
              onClick={printSchedule}
            />

            <ExportOption
              icon={<Camera />}
              title="Save as Image"
              description="Take a screenshot for quick reference"
              onClick={saveAsImage}
            />

            <ExportOption
              icon={<Share2 />}
              title="Share Link"
              description="Generate shareable link (coming soon)"
              onClick={() => alert("Feature coming soon!")}
              disabled
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* COMPARE DIALOG */}
      <Dialog open={compareDialogOpen} onOpenChange={setCompareDialogOpen}>
        <DialogContent className="bg-white max-w-4xl">
          <DialogHeader>
            <DialogTitle>Compare Schedule Options</DialogTitle>
            <DialogDescription>
              See how your saved schedules compare side-by-side
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {savedSchedules.slice(0, 3).map((schedule) => (
              <Card
                key={schedule.id}
                className={`p-4 ${
                  schedule.is_active
                    ? "border-2 border-emerald-600 bg-emerald-50"
                    : "border border-gray-200"
                }`}
              >
                <h3 className="font-bold text-lg mb-2">{schedule.name}</h3>
                {schedule.is_active && (
                  <Badge className="mb-2 bg-emerald-600">Active</Badge>
                )}

                <div className="space-y-2 text-sm">
                  <p>
                    <strong>Courses:</strong> {schedule.courses?.length || 0}
                  </p>
                  <p>
                    <strong>Credits:</strong> {schedule.total_credits || 0}
                  </p>

                  <div className="pt-2 border-t">
                    <p className="text-xs text-gray-600 mb-1">Courses:</p>
                    {schedule.courses?.slice(0, 3).map((c) => (
                      <p key={c.code} className="text-xs text-gray-700">
                        • {c.code}
                      </p>
                    ))}
                    {schedule.courses?.length > 3 && (
                      <p className="text-xs text-gray-500">
                        +{schedule.courses.length - 3} more
                      </p>
                    )}
                  </div>
                </div>

                {!schedule.is_active && (
                  <Button
                    size="sm"
                    className="w-full mt-3"
                    onClick={() => {
                      setCompareDialogOpen(false);
                      // Navigate to registration page to switch
                    }}
                  >
                    Switch to This
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* CHECKLIST DIALOG */}
      <Dialog open={checklistDialogOpen} onOpenChange={setChecklistDialogOpen}>
        <DialogContent className="bg-white max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Pre-Registration Checklist</DialogTitle>
            <DialogDescription>
              Complete these steps before registering on your university portal
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* Standard Checklist Items */}
            <ChecklistItem
              checked={checklist.prerequisites}
              onChange={() =>
                setChecklist((prev) => ({
                  ...prev,
                  prerequisites: !prev.prerequisites,
                }))
              }
              title="Check Prerequisites"
              description="Verify you meet all requirements for each course"
            />

            <ChecklistItem
              checked={checklist.conflicts}
              onChange={() =>
                setChecklist((prev) => ({
                  ...prev,
                  conflicts: !prev.conflicts,
                }))
              }
              title="Verify No Time Conflicts"
              description={
                campusConflicts.length > 0
                  ? "⚠️ You have campus travel conflicts - review them"
                  : "✅ No conflicts detected automatically"
              }
            />

            <ChecklistItem
              checked={checklist.professors}
              onChange={() =>
                setChecklist((prev) => ({
                  ...prev,
                  professors: !prev.professors,
                }))
              }
              title="Check Professors on RateMyProfessor"
              description="Research instructor ratings and reviews"
            />

            <ChecklistItem
              checked={checklist.locations}
              onChange={() =>
                setChecklist((prev) => ({
                  ...prev,
                  locations: !prev.locations,
                }))
              }
              title="Confirm Campus Locations"
              description="Know where each class is and walking times"
            />

            <ChecklistItem
              checked={checklist.screenshot}
              onChange={() =>
                setChecklist((prev) => ({
                  ...prev,
                  screenshot: !prev.screenshot,
                }))
              }
              title="Screenshot Schedule"
              description="Save a copy for quick reference during registration"
            />

            <ChecklistItem
              checked={checklist.courseCodes}
              onChange={() =>
                setChecklist((prev) => ({
                  ...prev,
                  courseCodes: !prev.courseCodes,
                }))
              }
              title="Copy Course Codes"
              description="Have all course codes ready to paste quickly"
            />

            {/* Custom Tasks */}
            {customTasks.length > 0 && (
              <>
                <div className="pt-4 border-t-2 border-blue-200">
                  <p className="text-sm font-bold text-blue-600 mb-2">Your Custom Tasks:</p>
                </div>
                {customTasks.map((task) => (
                  <ChecklistItem
                    key={task.id}
                    checked={task.checked}
                    onChange={() => {
                      setCustomTasks(customTasks.map(t =>
                        t.id === task.id ? { ...t, checked: !t.checked } : t
                      ));
                    }}
                    title={task.text}
                    description="Custom task"
                  />
                ))}
              </>
            )}

            {/* Important Dates Countdown */}
            {importantDates.some(d => d.date) && (
              <>
                <div className="pt-4 border-t-2 border-amber-200">
                  <p className="text-sm font-bold text-amber-600 mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Important Dates Countdown:
                  </p>
                </div>
                {importantDates.filter(d => d.date).map((item, idx) => {
                  const daysLeft = Math.ceil((new Date(item.date) - new Date()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={idx} className="bg-amber-50 border-2 border-amber-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">{item.name}</p>
                          <p className="text-xs text-gray-600">{new Date(item.date).toLocaleDateString()}</p>
                        </div>
                        <Badge className={`${
                          daysLeft < 0 ? "bg-gray-400" :
                          daysLeft <= 7 ? "bg-red-600" :
                          daysLeft <= 30 ? "bg-amber-600" :
                          "bg-green-600"
                        }`}>
                          {daysLeft < 0 ? "Passed" : `${daysLeft} days left`}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          <div className="mt-4 flex gap-3">
            <Button
              onClick={() => setReminderDialogOpen(true)}
              variant="outline"
              className="flex-1 border-2 border-blue-600 text-blue-600 hover:bg-blue-50"
            >
              + Add More Tasks
            </Button>

            {(Object.values(checklist).every(Boolean) && customTasks.every(t => t.checked)) && (
              <div className="flex-1 bg-green-50 border-2 border-green-600 rounded-lg p-3 text-center">
                <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-1" />
                <p className="font-bold text-green-900 text-sm">All Done! 🎉</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* REMINDER DIALOG */}
      <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
        <DialogContent className="bg-white max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Add Tasks & Reminders</DialogTitle>
            <DialogDescription>
              Add custom checklist items and set important date reminders
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Add Custom Task */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-600" />
                Add Custom Checklist Item
              </h3>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskInput}
                  onChange={(e) => setNewTaskInput(e.target.value)}
                  placeholder="e.g., Buy textbooks, Meet advisor..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && newTaskInput.trim()) {
                      setCustomTasks([...customTasks, { id: Date.now(), text: newTaskInput, checked: false }]);
                      setNewTaskInput("");
                    }
                  }}
                />
                <Button
                  onClick={() => {
                    if (newTaskInput.trim()) {
                      setCustomTasks([...customTasks, { id: Date.now(), text: newTaskInput, checked: false }]);
                      setNewTaskInput("");
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Add Task
                </Button>
              </div>

              {/* Custom Tasks List */}
              {customTasks.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-600 mb-2">Your Custom Tasks:</p>
                  {customTasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between bg-white p-2 rounded">
                      <span className="text-sm">{task.text}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCustomTasks(customTasks.filter(t => t.id !== task.id))}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Important Dates */}
            <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                Important Dates
              </h3>
              <p className="text-sm text-gray-600 mb-4">Set dates for countdown timers</p>

              <div className="space-y-3">
                {importantDates.map((item, idx) => (
                  <div key={idx} className="bg-white p-3 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{item.name}</span>
                      {item.date && (
                        <Badge className="bg-amber-600">
                          {Math.ceil((new Date(item.date) - new Date()) / (1000 * 60 * 60 * 24))} days
                        </Badge>
                      )}
                    </div>
                    <input
                      type="date"
                      value={item.date}
                      onChange={(e) => {
                        const newDates = [...importantDates];
                        newDates[idx].date = e.target.value;
                        setImportantDates(newDates);
                      }}
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setReminderDialogOpen(false);
                  setChecklistDialogOpen(true);
                }}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                View All in Checklist
              </Button>
              <Button
                onClick={() => setReminderDialogOpen(false)}
                variant="outline"
                className="flex-1"
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ============================================================= */
/* COMPONENTS */
/* ============================================================= */

function StatCard({ icon, value, label, gradient }) {
  return (
    <div
      className={`rounded-2xl text-white px-6 py-6 shadow-lg hover:shadow-xl transition-all hover:scale-105 cursor-pointer bg-gradient-to-br ${gradient}`}
    >
      <div className="flex flex-col gap-3">
        <div className="bg-white/20 rounded-lg p-2 w-fit">
          {icon}
        </div>
        <p className="text-4xl font-bold">{value}</p>
        <p className="text-sm font-medium opacity-90">{label}</p>
      </div>
    </div>
  );
}

function ActionButton({ icon, label, onClick, success, disabled }) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      style={success ? {} : { color: '#111827' }} // Force dark gray text when not success
      className={`flex-col h-auto py-4 gap-1 ${
        success
          ? "bg-green-600 hover:bg-green-700 text-white"
          : "bg-white hover:bg-purple-50 !text-gray-900 border-2 border-purple-300"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {React.cloneElement(icon, {
        className: `w-5 h-5 ${success ? "text-white" : "!text-purple-600"}`,
        style: success ? {} : { color: '#9333ea' } // Force purple for icon
      })}
      <span className="text-base font-medium" style={success ? {} : { color: '#111827' }}>
        {success ? "Copied!" : label}
      </span>
    </Button>
  );
}

function TipCard({ icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3 bg-emerald-50 rounded-lg p-4 border-2 border-emerald-200 mb-3">
      <div className="text-xl">{icon}</div>
      <div>
        <p className="font-medium text-gray-800">{title}</p>
        <p className="text-sm text-gray-600">{subtitle}</p>
      </div>
    </div>
  );
}

function ExportOption({ icon, title, description, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-start gap-4 p-4 rounded-lg border-2 text-left transition-all ${
        disabled
          ? "border-gray-200 bg-gray-50 cursor-not-allowed opacity-50"
          : "border-gray-200 hover:border-emerald-600 hover:bg-emerald-50"
      }`}
    >
      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
        {React.cloneElement(icon, { className: "w-5 h-5 text-emerald-600" })}
      </div>
      <div>
        <p className="font-semibold text-gray-900">{title}</p>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </button>
  );
}

function ChecklistItem({ checked, onChange, title, description }) {
  return (
    <div
      className="flex items-start gap-3 p-4 rounded-lg border-2 hover:border-emerald-600 transition-all cursor-pointer bg-white hover:shadow-md"
      onClick={onChange}
    >
      <div className="mt-1">
        <Checkbox
          checked={checked}
          onCheckedChange={onChange}
          className="cursor-pointer w-5 h-5 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
        />
      </div>
      <div className="flex-1">
        <p className={`font-semibold ${checked ? 'text-emerald-700 line-through' : 'text-gray-900'}`}>
          {title}
        </p>
        <p className="text-sm text-gray-600 mt-1">{description}</p>
      </div>
      {checked && (
        <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-1" />
      )}
    </div>
  );
}
