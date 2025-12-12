import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  Calendar,
  Sparkles,
  BookOpen,
  User,
  LogOut,
} from "lucide-react";

import { UserApi } from "@/localApi/user";
import { createPageUrl } from "@/utils";

const navigation = [
  { title: "Dashboard", icon: LayoutDashboard, url: createPageUrl("Dashboard") },
  { title: "Courses", icon: BookOpen, url: createPageUrl("Courses") },
  { title: "Register Courses", icon: Calendar, url: createPageUrl("Registration") },
  { title: "Generate Schedule", icon: Sparkles, url: createPageUrl("Generate") },
  { title: "Profile", icon: User, url: createPageUrl("Profile") },
];

export default function Layout() {
  const location = useLocation();
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    setUser(UserApi.me());
  }, []);

  const handleLogout = () => UserApi.logout();

  return (
    <div className="w-full h-screen flex bg-gray-50 overflow-hidden">

      {/* ===== FIXED SIDEBAR ===== */}
      <aside
        className="
          fixed left-0 top-0
          w-64 h-full bg-white
          border-r border-gray-200
          shadow-[4px_0_15px_rgba(0,0,0,0.06)]
          flex flex-col
        "
      >
        {/* LOGO HEADER */}
        <div className="p-6 bg-gradient-to-r from-emerald-600 to-green-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="font-bold text-xl leading-tight">UniSchedule</h1>
              <p className="text-xs opacity-90">Smart Course Planning</p>
            </div>
          </div>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 px-4 py-4 space-y-1">
          {navigation.map((item) => {
            const active = location.pathname === item.url;
            return (
              <Link
                key={item.title}
                to={item.url}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl font-medium
                  transition-all
                  ${active
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-gray-700 hover:bg-gray-100"}
                `}
              >
                <item.icon className="w-5 h-5" />
                {item.title}
              </Link>
            );
          })}
        </nav>

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-600 to-green-600 flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {user?.full_name?.[0]?.toUpperCase() || "S"}
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-medium text-sm truncate">{user?.full_name || "Student User"}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email || "student@example.com"}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 justify-center px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-emerald-600"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* ===== MAIN CONTENT ===== */}
      <main className="flex-1 ml-64 overflow-y-auto">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
