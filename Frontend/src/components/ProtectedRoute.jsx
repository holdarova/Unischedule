import React from "react";
import { Navigate } from "react-router-dom";
import { auth } from "@/localApi/auth";

export default function ProtectedRoute({ children }) {
  const isAuthenticated = auth.isAuthenticated();

  if (!isAuthenticated) {
    // Redirect to login if not authenticated
    return <Navigate to="/login" replace />;
  }

  return children;
}
