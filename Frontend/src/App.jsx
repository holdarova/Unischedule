// src/App.jsx

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./Layout";
import ProtectedRoute from "./components/ProtectedRoute";

// Auth Pages (Public)
import Login from "./Pages/Login";
import Register from "./Pages/Register";

// Protected Pages
import Dashboard from "./Pages/Dashboard";
import Courses from "./Pages/Courses";
import Registration from "./Pages/Registration";
import Generate from "./Pages/Generate";
import Profile from "./Pages/Profile";
import Calendar from "./Pages/Calendar";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes - Auth Pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes - Main App */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/registration" element={<Registration />} />
          <Route path="/generate" element={<Generate />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/calendar" element={<Calendar />} />
        </Route>

        {/* Catch all - redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
