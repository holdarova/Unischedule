
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Check, MapPin, Users, BookOpen, Filter, X, Star, MessageSquare, TrendingUp, Info } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import RatingDialog from "../components/courses/RatingDialog";
import CourseRatings from "../components/courses/CourseRatings";
import CourseDetailDialog from "../components/courses/CourseDetailDialog";
import AIChatbot from "../Components/chatbot/AIChatbot.jsx";

export default function Courses() {
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    department: "all",
    campus: "all",
    credits: "all",
    timeOfDay: "all",
    days: [],
    minRating: "all"
  });
  const [showFilters, setShowFilters] = useState(false);
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const queryClient = useQueryClient();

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

  const { data: allCourses, isLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list(),
    initialData: [],
  });

  const { data: catalog } = useQuery({
    queryKey: ['catalog'],
    queryFn: () => base44.entities.CourseCatalog.filter({ created_by: user?.email }),
    enabled: !!user,
    initialData: [],
  });

  const { data: allReviews } = useQuery({
    queryKey: ['reviews'],
    queryFn: () => base44.entities.CourseReview.list('-created_date'),
    initialData: [],
  });

  const { data: registrations } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => base44.entities.Registration.list(),
    initialData: [],
  });

  const addToCatalogMutation = useMutation({
    mutationFn: (course) => base44.entities.CourseCatalog.create({
      course_id: course.id,
      course_code: course.code,
      course_name: course.name,
      base_code: course.base_code
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });

  const removeFromCatalogMutation = useMutation({
    mutationFn: (catalogId) => base44.entities.CourseCatalog.delete(catalogId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: (reviewData) => base44.entities.CourseReview.create({
      course_id: selectedCourse.id,
      course_code: selectedCourse.code,
      reviewer_name: user?.full_name || "Anonymous",
      ...reviewData
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setRatingDialogOpen(false);
      setSelectedCourse(null);
    },
  });

  const getCourseReviews = (courseId) => {
    return allReviews.filter(r => r.course_id === courseId);
  };

  const getCourseAvgRating = (courseId) => {
    const reviews = getCourseReviews(courseId);
    if (reviews.length === 0) return 0;
    return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  };

  const isInCatalog = (courseId) => {
    return catalog.some(c => c.course_id === courseId);
  };

  const getCatalogItem = (courseId) => {
    return catalog.find(c => c.course_id === courseId);
  };

  const getTimeOfDay = (course) => {
    if (!course.schedule || course.schedule.length === 0) return "unknown";
    const hour = parseInt(course.schedule[0].start_time.split(':')[0]);
    if (hour < 12) return "morning";
    if (hour < 17) return "afternoon";
    return "evening";
  };

  const courseMeetsDays = (course, selectedDays) => {
    if (selectedDays.length === 0) return true;
    if (!course.schedule) return false;
    return course.schedule.some(slot => selectedDays.includes(slot.day));
  };

  const filteredCourses = allCourses.filter(course => {
    const matchesSearch = course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.instructor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = filters.department === "all" || course.department === filters.department;
    const matchesCampus = filters.campus === "all" || course.campus === filters.campus;
    const matchesCredits = filters.credits === "all" || course.credits === parseInt(filters.credits);
    const matchesTimeOfDay = filters.timeOfDay === "all" || getTimeOfDay(course) === filters.timeOfDay;
    const matchesDays = courseMeetsDays(course, filters.days);

    const avgRating = getCourseAvgRating(course.id);
    const matchesRating = filters.minRating === "all" || avgRating >= parseFloat(filters.minRating);

    return matchesSearch && matchesDepartment && matchesCampus && matchesCredits && matchesTimeOfDay && matchesDays && matchesRating;
  });

  const departments = [...new Set(allCourses.map(c => c.department))].sort();
  const creditOptions = [...new Set(allCourses.map(c => c.credits))].sort((a, b) => a - b);
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

  const groupedCourses = {};
  filteredCourses.forEach(course => {
    if (!groupedCourses[course.base_code]) {
      groupedCourses[course.base_code] = [];
    }
    groupedCourses[course.base_code].push(course);
  });

  const handleToggleCatalog = (course) => {
    const catalogItem = getCatalogItem(course.id);
    if (catalogItem) {
      removeFromCatalogMutation.mutate(catalogItem.id);
    } else {
      addToCatalogMutation.mutate(course);
    }
  };

  const handleToggleDay = (day) => {
    setFilters(prev => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter(d => d !== day)
        : [...prev.days, day]
    }));
  };

  const clearFilters = () => {
    setFilters({
      department: "all",
      campus: "all",
      credits: "all",
      timeOfDay: "all",
      days: [],
      minRating: "all"
    });
  };

  const activeFilterCount = [
    filters.department !== "all",
    filters.campus !== "all",
    filters.credits !== "all",
    filters.timeOfDay !== "all",
    filters.days.length > 0,
    filters.minRating !== "all"
  ].filter(Boolean).length;

  const handleOpenRating = (course) => {
    setSelectedCourse(course);
    setRatingDialogOpen(true);
  };

  const handleOpenDetail = (course) => {
    setSelectedCourse(course);
    setDetailDialogOpen(true);
  };

  // Get popular course combinations
  const getPopularCombinations = () => {
    const combinations = {};
    const registrationsByUser = {};

    // Group registrations by user
    registrations.forEach(reg => {
      if (reg.created_by) { // Ensure created_by exists
        if (!registrationsByUser[reg.created_by]) {
          registrationsByUser[reg.created_by] = new Set();
        }
        registrationsByUser[reg.created_by].add(reg.course_code);
      }
    });

    // Generate combinations for each user
    for (const userId in registrationsByUser) {
      const userCourseCodes = Array.from(registrationsByUser[userId]);
      if (userCourseCodes.length < 2) continue; // Need at least two courses for a combination

      for (let i = 0; i < userCourseCodes.length; i++) {
        for (let j = i + 1; j < userCourseCodes.length; j++) {
          const code1 = userCourseCodes[i];
          const code2 = userCourseCodes[j];
          const key = [code1, code2].sort().join('-'); // Ensure consistent key order
          combinations[key] = (combinations[key] || 0) + 1;
        }
      }
    }

    return Object.entries(combinations)
      .sort(([, countA], [, countB]) => countB - countA) // Sort by count descending
      .slice(0, 5) // Get top 5 combinations
      .map(([key, count]) => {
        const [code1, code2] = key.split('-');
        return { code1, code2, count };
      });
  };

  const popularCombinations = getPopularCombinations();

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Course Catalog
          </h1>
          <p className="text-gray-600">Browse, rate, and add courses to your schedule</p>
        </div>

        {/* Popular Combinations Section */}
        {popularCombinations.length > 0 && (
          <Card className="p-6 mb-6 border-2 border-emerald-600 bg-gradient-to-br from-emerald-50 to-green-50 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-gray-900">Popular Course Combinations</h3>
              <Badge className="bg-emerald-600 text-white">Data-Driven</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {popularCombinations.map((combo, idx) => (
                <div key={idx} className="p-3 rounded-lg border-2 border-emerald-600 bg-white">
                  <div className="text-center">
                    <p className="text-sm font-bold text-gray-900">{combo.code1}</p>
                    <p className="text-xs text-emerald-600 my-1">+</p>
                    <p className="text-sm font-bold text-gray-900">{combo.code2}</p>
                    <Badge className="mt-2 bg-emerald-100 text-emerald-700 text-xs">
                      {combo.count} students
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-600 mt-3">💡 Students often take these courses together</p>
          </Card>
        )}

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search by course name, code, or instructor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white border-2 border-gray-300 text-gray-900 placeholder:text-gray-500 focus:border-emerald-600"
            />
          </div>

          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="border-2 border-gray-300 text-gray-900 hover:bg-gray-50 hover:border-emerald-600"
          >
            <Filter className="w-4 h-4 mr-2" />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </Button>
        </div>

        {showFilters && (
          <Card className="p-6 mb-6 border-2 border-emerald-600 bg-white shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">Filter Options</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-gray-600 hover:text-emerald-700"
              >
                <X className="w-4 h-4 mr-1" />
                Clear All
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Department</label>
                <Select value={filters.department} onValueChange={(val) => setFilters({...filters, department: val})}>
                  <SelectTrigger className="bg-white border-2 border-gray-300 text-gray-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Campus</label>
                <Select value={filters.campus} onValueChange={(val) => setFilters({...filters, campus: val})}>
                  <SelectTrigger className="bg-white border-2 border-gray-300 text-gray-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Campuses</SelectItem>
                    <SelectItem value="Main Campus">Main Campus</SelectItem>
                    <SelectItem value="North Campus">North Campus</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Credits</label>
                <Select value={filters.credits} onValueChange={(val) => setFilters({...filters, credits: val})}>
                  <SelectTrigger className="bg-white border-2 border-gray-300 text-gray-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Credits</SelectItem>
                    {creditOptions.map(credits => (
                      <SelectItem key={credits} value={credits.toString()}>{credits} Credits</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Time of Day</label>
                <Select value={filters.timeOfDay} onValueChange={(val) => setFilters({...filters, timeOfDay: val})}>
                  <SelectTrigger className="bg-white border-2 border-gray-300 text-gray-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any Time</SelectItem>
                    <SelectItem value="morning">Morning (Before 12 PM)</SelectItem>
                    <SelectItem value="afternoon">Afternoon (12-5 PM)</SelectItem>
                    <SelectItem value="evening">Evening (After 5 PM)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Min Rating</label>
                <Select value={filters.minRating} onValueChange={(val) => setFilters({...filters, minRating: val})}>
                  <SelectTrigger className="bg-white border-2 border-gray-300 text-gray-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any Rating</SelectItem>
                    <SelectItem value="4">4+ Stars</SelectItem>
                    <SelectItem value="3">3+ Stars</SelectItem>
                    <SelectItem value="2">2+ Stars</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Days of Week</label>
              <div className="flex flex-wrap gap-2">
                {daysOfWeek.map(day => (
                  <label key={day} className="flex items-center gap-2 px-3 py-2 rounded-lg border-2 border-gray-300 cursor-pointer hover:bg-emerald-50 transition-colors">
                    <Checkbox
                      checked={filters.days.includes(day)}
                      onCheckedChange={() => handleToggleDay(day)}
                    />
                    <span className="text-sm text-gray-900">{day}</span>
                  </label>
                ))}
              </div>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4 border-2 border-emerald-600 bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-white" />
              <div>
                <p className="text-2xl font-bold text-white">{Object.keys(groupedCourses).length}</p>
                <p className="text-sm text-emerald-50">Available Courses</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-2 border-green-600 bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg">
            <div className="flex items-center gap-3">
              <Plus className="w-8 h-8 text-white" />
              <div>
                <p className="text-2xl font-bold text-white">{catalog.length}</p>
                <p className="text-sm text-green-50">In Your Catalog</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-2 border-teal-600 bg-gradient-to-br from-teal-500 to-cyan-600 shadow-lg">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-8 h-8 text-white" />
              <div>
                <p className="text-2xl font-bold text-white">{allReviews.length}</p>
                <p className="text-sm text-teal-50">Student Reviews</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {isLoading ? (
            <p className="text-gray-600 col-span-2 text-center py-8">Loading courses...</p>
          ) : Object.keys(groupedCourses).length === 0 ? (
            <div className="col-span-2 text-center py-12">
              <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-900 text-lg mb-2">No courses found</p>
              <p className="text-gray-500 text-sm">Try adjusting your filters or search term</p>
            </div>
          ) : (
            Object.entries(groupedCourses).map(([baseCode, sections]) => {
              const firstSection = sections[0];
              const courseReviews = getCourseReviews(firstSection.id);
              const avgRating = getCourseAvgRating(firstSection.id);

              return (
                <Card
                  key={baseCode}
                  className="p-6 border-2 border-emerald-600 bg-white hover:border-green-600 transition-all duration-200 shadow-lg"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-xl text-gray-900">{baseCode}</h3>
                          <Badge className="bg-emerald-600 text-white">
                            {firstSection.credits} Credits
                          </Badge>
                          <Badge variant="outline" className="border-2 border-gray-300 text-gray-700">
                            {firstSection.department}
                          </Badge>
                          {avgRating > 0 && (
                            <Badge className="bg-yellow-500/20 text-yellow-700 border-2 border-yellow-500">
                              <Star className="w-3 h-3 mr-1 fill-yellow-600" />
                              {avgRating.toFixed(1)}
                            </Badge>
                          )}
                        </div>
                        <h4 className="text-gray-900 font-medium mb-2">{firstSection.name}</h4>
                        <p className="text-sm text-gray-600 mb-3">{firstSection.description}</p>
                      </div>
                    </div>

                    {courseReviews.length > 0 && (
                      <div className="border-t-2 border-gray-200 pt-3">
                        <CourseRatings reviews={courseReviews} />
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-gray-700 uppercase">Available Sections ({sections.length})</p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenDetail(firstSection)}
                            className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                          >
                            <Info className="w-4 h-4 mr-1" />
                            Details
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenRating(firstSection)}
                            className="text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50"
                          >
                            <Star className="w-4 h-4 mr-1" />
                            Rate
                          </Button>
                        </div>
                      </div>
                      {sections.map(section => {
                        const inCatalog = isInCatalog(section.id);
                        return (
                          <div
                            key={section.id}
                            className="flex items-center justify-between p-3 rounded-lg border-2 border-gray-300 bg-gray-50 hover:border-emerald-600 transition-colors"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-bold text-gray-900 text-sm">{section.code}</span>
                                <Badge variant="outline" className="text-xs border-2 border-gray-300 text-gray-700">
                                  <MapPin className="w-3 h-3 mr-1" />
                                  {section.campus === "Main Campus" ? "Main" : "North"}
                                </Badge>
                                <Badge variant="outline" className="text-xs border-2 border-gray-300 text-gray-700">
                                  <Users className="w-3 h-3 mr-1" />
                                  {section.enrolled}/{section.capacity}
                                </Badge>
                              </div>
                              <p className="text-xs text-gray-600">{section.instructor}</p>
                              <div className="flex gap-2 mt-1 text-xs text-gray-500">
                                {section.schedule.map((slot, idx) => (
                                  <span key={idx}>
                                    {slot.day.substring(0, 3)} {slot.start_time}-{slot.end_time}
                                  </span>
                                )).reduce((prev, curr) => [prev, ' • ', curr])}
                              </div>
                            </div>

                            <Button
                              size="sm"
                              onClick={() => handleToggleCatalog(section)}
                              className={`ml-3 ${
                                inCatalog
                                  ? 'bg-green-600 hover:bg-green-700 text-white'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {inCatalog ? (
                                <>
                                  <Check className="w-4 h-4 mr-1" />
                                  Added
                                </>
                              ) : (
                                <>
                                  <Plus className="w-4 h-4 mr-1" />
                                  Add
                                </>
                              )}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      <AIChatbot allCourses={allCourses} />

      <RatingDialog
        course={selectedCourse}
        open={ratingDialogOpen}
        onOpenChange={setRatingDialogOpen}
        onSubmit={(data) => submitReviewMutation.mutate(data)}
        isSubmitting={submitReviewMutation.isPending}
      />

      <CourseDetailDialog
        course={selectedCourse}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        allCourses={allCourses}
      />
    </div>
  );
}
