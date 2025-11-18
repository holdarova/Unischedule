import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, ThumbsUp } from "lucide-react";

export default function CourseRatings({ reviews }) {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-sm text-slate-400 italic">
        No reviews yet. Be the first to review!
      </div>
    );
  }

  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const recommendCount = reviews.filter(r => r.would_recommend).length;
  const recommendPercent = Math.round((recommendCount / reviews.length) * 100);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
          <span className="text-2xl font-bold text-white">
            {avgRating.toFixed(1)}
          </span>
          <span className="text-sm text-slate-400">
            ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
          </span>
        </div>

        {recommendPercent > 0 && (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <ThumbsUp className="w-3 h-3 mr-1" />
            {recommendPercent}% recommend
          </Badge>
        )}
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-slate-300">Recent Reviews</h4>
        {reviews.slice(0, 3).map((review, idx) => (
          <Card key={idx} className="p-4 bg-slate-800/50 border-slate-700">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= review.rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                {review.would_recommend && (
                  <Badge variant="outline" className="text-xs border-green-500/30 text-green-400">
                    Recommended
                  </Badge>
                )}
              </div>
              <span className="text-xs text-slate-400">
                {new Date(review.created_date).toLocaleDateString()}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-200">{review.reviewer_name}</span>
                {review.semester_taken && (
                  <span className="text-slate-400">• {review.semester_taken}</span>
                )}
              </div>

              {review.comment && (
                <p className="text-sm text-slate-300 mt-2">{review.comment}</p>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
