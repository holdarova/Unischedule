import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Star, ThumbsUp, ThumbsDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";

export default function RatingDialog({ course, open, onOpenChange, onSubmit, isSubmitting }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [semesterTaken, setSemesterTaken] = useState("");
  const [wouldRecommend, setWouldRecommend] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) {
      alert("Please select a rating");
      return;
    }
    onSubmit({
      rating,
      comment,
      semester_taken: semesterTaken,
      would_recommend: wouldRecommend
    });

    setRating(0);
    setComment("");
    setSemesterTaken("");
    setWouldRecommend(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gradient-to-br from-slate-900 to-slate-800 border-2 border-indigo-500/30 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            Rate {course?.code}
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            {course?.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label className="text-slate-200">Your Rating</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= (hoverRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-sm text-slate-400">
              {rating === 0 ? 'Click to rate' :
               rating === 1 ? 'Poor' :
               rating === 2 ? 'Fair' :
               rating === 3 ? 'Good' :
               rating === 4 ? 'Very Good' : 'Excellent'}
            </p>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-200">Semester Taken (Optional)</Label>
            <Input
              placeholder="e.g., Fall 2024"
              value={semesterTaken}
              onChange={(e) => setSemesterTaken(e.target.value)}
              className="bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              checked={wouldRecommend}
              onCheckedChange={setWouldRecommend}
              id="recommend"
            />
            <Label htmlFor="recommend" className="text-slate-200 cursor-pointer flex items-center gap-2">
              {wouldRecommend ? (
                <><ThumbsUp className="w-4 h-4 text-green-400" /> I would recommend this course</>
              ) : (
                <><ThumbsDown className="w-4 h-4 text-red-400" /> I would not recommend this course</>
              )}
            </Label>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-200">Your Review (Optional)</Label>
            <Textarea
              placeholder="Share your experience with this course..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-500 min-h-[100px]"
            />
          </div>

          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || rating === 0}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
