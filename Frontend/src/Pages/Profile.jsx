import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

import { User, Mail, Calendar, Award, Save, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createPageUrl } from "@/utils";

// ✅ Correct import
import { UserApi } from "@/localApi/user";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
  });

  const queryClient = useQueryClient();

  /** ----------------------------
   *            LOAD USER
   * ---------------------------- */
  useEffect(() => {
    const me = UserApi.me();
    setUser(me);
    setFormData({
      full_name: me.full_name || "",
      email: me.email || "",
    });
  }, []);

  /** ----------------------------
   *     UPDATE PROFILE MUTATION
   * ---------------------------- */
  const updateMutation = useMutation({
    mutationFn: (data) => UserApi.update(data),
    onSuccess: () => {
      alert("Profile updated!");
      queryClient.invalidateQueries();
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  const initials =
    user.full_name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "U";

  /** ----------------------------
   *              UI
   * ---------------------------- */

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            My Profile
          </h1>
          <p className="text-gray-600">Manage your account information</p>
        </div>

        {/* PROFILE CARD */}
        <Card className="border-2 border-emerald-600 shadow-lg bg-white">
          <CardHeader className="bg-gradient-to-r from-emerald-50 to-green-50 border-b-2 border-emerald-600">
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20 border-4 border-emerald-600">
                <AvatarFallback className="text-2xl font-bold bg-gradient-to-br from-emerald-600 to-green-600 text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div>
                <CardTitle className="text-2xl text-gray-900">
                  {user.full_name}
                </CardTitle>
                <p className="text-emerald-600 text-sm font-medium">Student</p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* NAME FIELD */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-900 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Full Name
                </Label>
                <Input
                  id="name"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                  className="bg-white border-2 border-gray-300 text-gray-900 focus:border-emerald-600"
                />
              </div>

              {/* EMAIL FIELD */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-900 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  disabled
                  className="bg-gray-50 border-2 border-gray-300 text-gray-600 cursor-not-allowed"
                />
                <p className="text-xs text-gray-500">Email cannot be changed</p>
              </div>

              {/* SAVE BUTTON */}
              <Button
                type="submit"
                className="bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* BOTTOM CARDS */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* ACCOUNT DETAILS */}
          <Card className="border-2 border-emerald-600 shadow-lg bg-white">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-green-50 border-b-2 border-emerald-600">
              <CardTitle className="text-lg text-gray-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                Account Details
              </CardTitle>
            </CardHeader>

            <CardContent className="p-6 space-y-4 text-sm">
              <div>
                <p className="text-gray-600 mb-1">Member Since</p>
                <p className="text-gray-900 font-medium">
                  {new Date(user.created_date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>

              <div>
                <p className="text-gray-600 mb-1">Account Status</p>
                <Badge className="bg-emerald-600 text-white">Active</Badge>
              </div>
            </CardContent>
          </Card>

          {/* QUICK ACTIONS */}
          <Card className="border-2 border-emerald-600 shadow-lg bg-white">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-green-50 border-b-2 border-emerald-600">
              <CardTitle className="text-lg text-gray-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                Quick Actions
              </CardTitle>
            </CardHeader>

            <CardContent className="p-6 space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start border-2 border-emerald-600 text-gray-900 hover:bg-emerald-50"
                onClick={() => (window.location.href = createPageUrl("Dashboard"))}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                View Dashboard
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start border-2 border-gray-300 text-gray-900 hover:bg-gray-50"
                onClick={() => UserApi.logout()}
              >
                Logout
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
