
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Calendar, Clock, TrendingUp, Plus, Users, Award, Sparkles, CalendarDays, MapPin, Bell } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };
    fetchUser();
  }, []);

  const { data: registrations, isLoading: loadingRegistrations } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => base44.entities.Registration.filter({ created_by: user?.email }, '-created_date'),
    enabled: !!user,
    initialData: [],
  });

  const { data: allCourses } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list(),
    initialData: [],
  });

  const totalCredits = registrations
    .filter(reg => reg.status === 'registered')
    .reduce((sum, reg) => {
      const course = allCourses.find(c => c.id === reg.course_id);
      return sum + (course?.credits || 0);
    }, 0);

  const registeredCourses = registrations
    .filter(r => r.status === 'registered')
    .map(reg => allCourses.find(c => c.id === reg.course_id))
    .filter(Boolean);

  const getUpcomingClasses = () => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = now.getHours() * 100 + now.getMinutes();

    const upcomingToday = [];
    const upcomingThisWeek = [];

    registrations.forEach(reg => {
      const course = allCourses.find(c => c.id === reg.course_id);
      if (!course?.schedule) return;

      course.schedule.forEach(slot => {
        const slotTime = parseInt(slot.start_time.replace(':', ''));

        if (slot.day === currentDay && slotTime > currentTime) {
          upcomingToday.push({ ...course, nextSlot: slot, timeDiff: slotTime - currentTime });
        } else if (slot.day !== currentDay) {
          upcomingThisWeek.push({ ...course, nextSlot: slot });
        }
      });
    });

    upcomingToday.sort((a, b) => a.timeDiff - b.timeDiff);

    return {
      nextClass: upcomingToday[0] || null,
      todayClasses: upcomingToday.slice(1, 4),
      thisWeekClasses: upcomingThisWeek.slice(0, 3)
    };
  };

  const { nextClass, todayClasses, thisWeekClasses } = getUpcomingClasses();

  const getTodaysSchedule = () => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });

    const todaysCourses = [];

    registrations.forEach(reg => {
      const course = allCourses.find(c => c.id === reg.course_id);
      if (!course?.schedule) return;

      course.schedule.forEach(slot => {
        if (slot.day === currentDay) {
          todaysCourses.push({ ...course, slot });
        }
      });
    });

    todaysCourses.sort((a, b) => {
      const timeA = parseInt(a.slot.start_time.replace(':', ''));
      const timeB = parseInt(b.slot.start_time.replace(':', ''));
      return timeA - timeB;
    });

    return todaysCourses;
  };

  const todaysSchedule = getTodaysSchedule();

  return (
    <div className="p-4 md:p-8 space-y-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.full_name?.split(' ')[0] || 'Student'}!
          </h1>
          <p className="text-gray-600">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="border-2 border-emerald-600 shadow-lg bg-gradient-to-br from-emerald-500 to-green-600">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold text-white">
                {loadingRegistrations ? <Skeleton className="h-10 w-16 bg-white/20" /> : registrations.filter(r => r.status === 'registered').length}
              </div>
              <p className="text-sm text-emerald-50">Enrolled Courses</p>
            </CardContent>
          </Card>

          <Card className="border-2 border-green-600 shadow-lg bg-gradient-to-br from-green-500 to-emerald-600">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Award className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold text-white">
                {loadingRegistrations ? <Skeleton className="h-10 w-16 bg-white/20" /> : totalCredits}
              </div>
              <p className="text-sm text-green-50">Total Credits</p>
            </CardContent>
          </Card>

          <Card className="border-2 border-teal-600 shadow-lg bg-gradient-to-br from-teal-500 to-cyan-600">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold text-white">
                {loadingRegistrations ? <Skeleton className="h-10 w-16 bg-white/20" /> : todaysSchedule.length}
              </div>
              <p className="text-sm text-teal-50">Classes Today</p>
            </CardContent>
          </Card>

          <Card className="border-2 border-cyan-600 shadow-lg bg-gradient-to-br from-cyan-500 to-blue-600">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold text-white">{allCourses.length}</div>
              <p className="text-sm text-cyan-50">Available Courses</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {nextClass ? (
              <Card className="border-2 border-emerald-600 shadow-lg bg-gradient-to-br from-emerald-500 to-green-600">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-white">
                      <Bell className="w-5 h-5" />
                      Next Class
                    </CardTitle>
                    <Badge className="bg-white/20 text-white border-0">
                      Upcoming
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-1">{nextClass.name}</h3>
                    <p className="text-emerald-50">{nextClass.code} • {nextClass.instructor}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-white">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">{nextClass.nextSlot.start_time} - {nextClass.nextSlot.end_time}</span>
                    </div>
                    <div className="flex items-center gap-2 text-white">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">Room {nextClass.nextSlot.room}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-white/20">
                    <p className="text-sm text-emerald-50">
                      {nextClass.campus}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-2 border-gray-300 shadow-lg bg-white">
                <CardContent className="p-12 text-center">
                  <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No Upcoming Classes Today</h3>
                  <p className="text-gray-600">Enjoy your free time!</p>
                </CardContent>
              </Card>
            )}

            {todaysSchedule.length > 0 && (
              <Card className="border-2 border-emerald-600 shadow-lg bg-white">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <CalendarDays className="w-5 h-5 text-emerald-600" />
                    Today's Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-3">
                    {todaysSchedule.map((item, idx) => {
                      const now = new Date();
                      const currentTime = now.getHours() * 100 + now.getMinutes();
                      const slotTime = parseInt(item.slot.start_time.replace(':', ''));
                      const isPast = slotTime < currentTime;

                      return (
                        <div
                          key={idx}
                          className={`p-4 rounded-xl border-2 transition-all ${
                            isPast
                              ? 'border-gray-200 bg-gray-50 opacity-60'
                              : 'border-emerald-200 bg-emerald-50 hover:border-emerald-400'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <Badge className={isPast ? 'bg-gray-400' : 'bg-emerald-600'}>
                                  {item.slot.start_time}
                                </Badge>
                                <h4 className="font-bold text-gray-900">{item.code}</h4>
                              </div>
                              <p className="text-sm text-gray-600 mb-1">{item.name}</p>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {item.slot.start_time} - {item.slot.end_time}
                                </span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  Room {item.slot.room}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-2 border-emerald-600 shadow-lg bg-white">
              <CardHeader className="border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <BookOpen className="w-5 h-5 text-emerald-600" />
                    My Courses
                  </CardTitle>
                  <Link to={createPageUrl("Registration")}>
                    <Button size="sm" className="bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 shadow-lg">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Course
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {loadingRegistrations ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                  </div>
                ) : registrations.length === 0 ? (
                  <div className="text-center py-12">
                    <BookOpen className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-600 mb-4">No courses registered yet</p>
                    <Link to={createPageUrl("Registration")}>
                      <Button className="bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 shadow-lg">
                        Browse Courses
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {registrations.filter(r => r.status === 'registered').map(reg => {
                      const course = allCourses.find(c => c.id === reg.course_id);
                      if (!course) return null;

                      return (
                        <div key={reg.id} className="p-4 border-2 border-gray-200 rounded-xl hover:border-emerald-500 transition-colors bg-gray-50">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="font-bold text-gray-900">{course.code}</h4>
                                <Badge className="bg-emerald-600 text-white">
                                  {course.credits} Credits
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">{course.name}</p>
                              <p className="text-xs text-gray-500">{course.instructor}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-2 border-emerald-600 shadow-lg bg-white">
              <CardHeader className="border-b border-gray-100">
                <CardTitle className="text-lg text-gray-900">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                <Link to={createPageUrl("Calendar")} className="block">
                  <Button className="w-full justify-start bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 shadow-lg">
                    <CalendarDays className="w-4 h-4 mr-2" />
                    View Schedule
                  </Button>
                </Link>
                <Link to={createPageUrl("Registration")} className="block">
                  <Button className="w-full justify-start bg-gray-100 hover:bg-gray-200 text-gray-900">
                    <Calendar className="w-4 h-4 mr-2" />
                    Register Courses
                  </Button>
                </Link>
                <Link to={createPageUrl("Generate")} className="block">
                  <Button className="w-full justify-start bg-gray-100 hover:bg-gray-200 text-gray-900">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Schedule
                  </Button>
                </Link>
                <Link to={createPageUrl("Courses")} className="block">
                  <Button className="w-full justify-start bg-gray-100 hover:bg-gray-200 text-gray-900">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Browse Courses
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border-2 border-emerald-600 shadow-lg bg-white">
              <CardHeader className="border-b border-gray-100">
                <CardTitle className="text-lg text-gray-900">Academic Tips</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3 text-sm">
                <div className="p-3 rounded-lg border-2 border-emerald-200 bg-emerald-50">
                  <p className="font-medium text-emerald-700 mb-1">📚 Balance Your Load</p>
                  <p className="text-xs text-gray-600">Aim for 12-15 credits per semester</p>
                </div>
                <div className="p-3 rounded-lg border-2 border-green-200 bg-green-50">
                  <p className="font-medium text-green-700 mb-1">⏰ Plan Ahead</p>
                  <p className="text-xs text-gray-600">Use our AI schedule generator</p>
                </div>
                <div className="p-3 rounded-lg border-2 border-teal-200 bg-teal-50">
                  <p className="font-medium text-teal-700 mb-1">✨ Early Registration</p>
                  <p className="text-xs text-gray-600">Popular courses fill up quickly!</p>
                </div>
              </CardContent>
            </Card>

            {thisWeekClasses.length > 0 && (
              <Card className="border-2 border-emerald-600 shadow-lg bg-white">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-lg text-gray-900">This Week</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-3">
                    {thisWeekClasses.map((item, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">
                            {item.nextSlot.day}
                          </Badge>
                          <span className="text-xs font-medium text-gray-900">{item.code}</span>
                        </div>
                        <p className="text-xs text-gray-600">{item.nextSlot.start_time} - {item.nextSlot.end_time}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
