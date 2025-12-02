import React from "react";
import {
  BookOpen,
  GraduationCap,
  Calendar,
  Users,
  Plus,
  ChevronRight,
} from "lucide-react";
import { UserApi } from "@/localApi/user";

const user = UserApi.me();

export default function Dashboard() {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="w-full flex flex-col gap-8">

      {/* HEADER */}
      <div>
        <h1 className="text-4xl font-bold text-gray-900">
          Welcome back, {user?.full_name || "Student"}!
        </h1>
        <p className="text-gray-600 mt-1">{today}</p>
      </div>

      {/* TOP STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={<BookOpen className="w-7 h-7 text-white" />}
          label="Enrolled Courses"
          value="1"
          gradient="from-green-500 to-emerald-600"
        />

        <StatCard
          icon={<GraduationCap className="w-7 h-7 text-white" />}
          label="Total Credits"
          value="2"
          gradient="from-green-400 to-emerald-500"
        />

        <StatCard
          icon={<Calendar className="w-7 h-7 text-white" />}
          label="Classes Today"
          value="0"
          gradient="from-teal-400 to-blue-400"
        />

        <StatCard
          icon={<Users className="w-7 h-7 text-white" />}
          label="Available Courses"
          value="107"
          gradient="from-blue-500 to-blue-600"
        />
      </div>

      {/* NO UPCOMING CLASSES */}
      <div className="w-full bg-white border border-gray-200 rounded-xl py-16 flex flex-col items-center shadow-sm">
        <Calendar className="w-12 h-12 text-gray-400 mb-3" />
        <p className="text-lg font-semibold text-gray-800">
          No Upcoming Classes Today
        </p>
        <p className="text-gray-500 mt-1">Enjoy your free time!</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-8">

          {/* MY COURSES */}
          <div className="bg-white border border-emerald-300 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-semibold text-gray-800">My Courses</h2>
              </div>

              <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm px-4 py-2 rounded-lg shadow">
                <Plus className="w-4 h-4" />
                Add Course
              </button>
            </div>

            {/* COURSE ITEM */}
            <div className="border border-gray-200 rounded-lg p-4 flex flex-col gap-1 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-gray-900">PE101-01</p>
                <span className="text-xs bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full">
                  2 Credits
                </span>
              </div>

              <p className="text-sm text-gray-700">Physical Education</p>
              <p className="text-sm text-gray-500">Coach Sanders</p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-8">

          {/* QUICK ACTIONS */}
          <div className="bg-white border border-emerald-300 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-800">
              Quick Actions
            </h2>

            <QuickAction label="View Schedule" link="/dashboard" active />
            <QuickAction label="Register Courses" link="/registration" />
            <QuickAction label="Generate Schedule" link="/generate" />
            <QuickAction label="Browse Courses" link="/courses" />
          </div>

          {/* ACADEMIC TIPS */}
          <div className="bg-white border border-emerald-300 rounded-xl shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">Academic Tips</h2>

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
              icon="✨"
            />
          </div>

        </div>
      </div>
    </div>
  );
}

/* ============================================================= */
/* COMPONENTS */
/* ============================================================= */

function StatCard({ icon, value, label, gradient }) {
  return (
    <div className={`rounded-xl text-white px-6 py-5 shadow-md bg-gradient-to-r ${gradient}`}>
      <div className="flex flex-col gap-2">
        {icon}
        <p className="text-3xl font-bold">{value}</p>
        <p className="text-sm opacity-90">{label}</p>
      </div>
    </div>
  );
}

function QuickAction({ label, link, active }) {
  return (
    <a
      href={link}
      className={`flex items-center justify-between w-full px-4 py-3 rounded-lg border text-sm transition ${
        active
          ? "bg-emerald-600 text-white border-emerald-700 shadow"
          : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
      }`}
    >
      {label}
      <ChevronRight className="w-4 h-4" />
    </a>
  );
}

function TipCard({ icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3 bg-emerald-50 rounded-lg p-4 border border-emerald-200">
      <div className="text-xl">{icon}</div>
      <div>
        <p className="font-medium text-gray-800">{title}</p>
        <p className="text-sm text-gray-600">{subtitle}</p>
      </div>
    </div>
  );
}

function WeekItem({ day, course, time }) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 mb-3 shadow-sm bg-gray-50">
      <p className="text-sm font-semibold text-gray-800 mb-1">{day}</p>
      <p className="text-gray-700 text-sm">{course}</p>
      <p className="text-gray-500 text-sm">{time}</p>
    </div>
  );
}
