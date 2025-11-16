import React from "react";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, X, GripVertical } from "lucide-react";

export default function CourseSelection({ catalogCourses, selectedBaseCode, onSelectBaseCode, onRemoveFromCatalog, registeredCourseIds }) {
  if (catalogCourses.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-emerald-400 mb-3">Your catalog is empty</p>
        <p className="text-sm text-emerald-600">Go to Courses page to add courses</p>
      </div>
    );
  }

  // Group by base_code
  const groupedCourses = {};
  catalogCourses.forEach(course => {
    if (!groupedCourses[course.base_code]) {
      groupedCourses[course.base_code] = [];
    }
    groupedCourses[course.base_code].push(course);
  });

  const coursesList = Object.entries(groupedCourses);

  const handleDragEnd = (result) => {
    // Just for visual feedback - reordering doesn't affect functionality
    if (!result.destination) return;
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-emerald-500 mb-2 flex items-center gap-1">
        <GripVertical className="w-3 h-3" />
        Drag to reorder • Click to see sections
      </p>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="courses">
          {(provided) => (
            <div
              {...provided.droppableProps}
              ref={provided.innerRef}
              className="space-y-3"
            >
              {coursesList.map(([baseCode, courses], index) => {
                const firstCourse = courses[0];
                const isAnyRegistered = courses.some(c => registeredCourseIds.includes(c.id));
                const isSelected = selectedBaseCode === baseCode;

                return (
                  <Draggable key={baseCode} draggableId={baseCode} index={index}>
                    {(provided, snapshot) => (
                      <Card
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`p-3 border-2 transition-all duration-200 cursor-pointer relative ${
                          snapshot.isDragging
                            ? 'shadow-2xl scale-105 border-emerald-400 bg-[#025737]'
                            : isSelected
                            ? 'border-emerald-400 bg-[#025737] shadow-lg scale-105'
                            : isAnyRegistered
                            ? 'border-emerald-600 bg-[#024d30] opacity-60'
                            : 'border-[#025737] bg-[#01281a] hover:border-emerald-500 hover:bg-[#024d30]'
                        }`}
                        onClick={() => !isAnyRegistered && onSelectBaseCode(isSelected ? null : baseCode)}
                      >
                        <div className="flex items-start gap-2">
                          <div
                            {...provided.dragHandleProps}
                            className="pt-1 cursor-grab active:cursor-grabbing"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <GripVertical className="w-4 h-4 text-emerald-400" />
                          </div>

                          <div className="flex-1 pr-6">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-bold text-white text-sm">{firstCourse.base_code}</h3>
                              <Badge className="text-[10px] bg-emerald-700 text-white">
                                {courses.length} section{courses.length > 1 ? 's' : ''}
                              </Badge>
                            </div>

                            <p className="text-xs text-emerald-300 mb-2">{firstCourse.name}</p>

                            <div className="text-[10px] text-emerald-500">
                              <p className="font-medium">{firstCourse.instructor}</p>
                            </div>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="ghost"
                          className="absolute top-2 right-2 h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-950"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFromCatalog(firstCourse);
                          }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Card>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}
