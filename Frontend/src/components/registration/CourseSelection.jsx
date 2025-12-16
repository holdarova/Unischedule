import React from "react";
import { Droppable, Draggable } from "@hello-pangea/dnd";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, GripVertical } from "lucide-react";

export default function CourseSelection({
  catalogCourses,
  selectedBaseCode,
  onSelectBaseCode,
  onRemoveFromCatalog,
  registeredCourseIds,
  onDragStart
}) {
  if (!catalogCourses || catalogCourses.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-emerald-400 mb-2">Your catalog is empty</p>
        <p className="text-sm text-emerald-600">
          Go to Courses page to add courses
        </p>
      </div>
    );
  }

  /* ===============================
     GROUP BY BASE CODE
     =============================== */
  const grouped = {};
  catalogCourses.forEach((c) => {
    if (!grouped[c.base_code]) grouped[c.base_code] = [];
    grouped[c.base_code].push(c);
  });

  const groups = Object.entries(grouped);

  return (
    <Droppable droppableId="catalog">
      {(provided) => (
        <div
          ref={provided.innerRef}
          {...provided.droppableProps}
          className="space-y-3"
        >
          {groups.map(([baseCode, courseGroup], index) => {
            const first = courseGroup[0];
            const isSelected = selectedBaseCode === baseCode;
            const isRegistered = courseGroup.some((c) =>
              registeredCourseIds.includes(c.code)
            );

            return (
              <Draggable
                key={baseCode}
                draggableId={`catalog-${baseCode}`}
                index={index}
              >
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    onMouseDown={() => onDragStart?.(first)}
                    className="cursor-pointer"
                  >
                    <Card
                      onClick={() =>
                        !isRegistered &&
                        onSelectBaseCode(isSelected ? null : baseCode)
                      }
                      className={`p-3 border-2 transition-all relative ${
                        snapshot.isDragging
                          ? "border-white bg-[#ffffff22]"
                          : isSelected
                          ? "border-white bg-[#ffffff22]"
                          : isRegistered
                          ? "opacity-50 border-[#025737]"
                          : "border-[#025737] hover:border-white"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <GripVertical className="w-4 h-4 text-white mt-1" />

                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-white text-sm">
                              {first.base_code}
                            </h3>
                            <Badge className="text-[10px] bg-emerald-700 text-white">
                              {courseGroup.length} section
                              {courseGroup.length > 1 ? "s" : ""}
                            </Badge>
                          </div>

                          <p className="text-xs text-emerald-300 mt-1">
                            {first.name}
                          </p>
                        </div>
                      </div>

                      <Button
                        size="icon"
                        variant="ghost"
                        className="absolute top-2 right-2 text-red-400 hover:bg-red-900/30"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFromCatalog?.(first);
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </Card>
                  </div>
                )}
              </Draggable>
            );
          })}

          {provided.placeholder}
        </div>
      )}
    </Droppable>
  );
}
