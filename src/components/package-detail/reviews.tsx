"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Stars } from "@/components/ui/stars";
import { Star, Loader2 } from "lucide-react";
import { toast } from "sonner";

const PAGE_SIZE = 10;

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { name: string };
}

interface ReviewsProps {
  packageId: string;
}

interface ReviewsResponse {
  reviews: Review[];
  total: number;
  average: number;
}

async function fetchReviews(packageId: string, skip: number): Promise<ReviewsResponse> {
  const res = await fetch(`/api/reviews?packageId=${packageId}&take=${PAGE_SIZE}&skip=${skip}`);
  return res.json();
}

export function Reviews({ packageId }: ReviewsProps) {
  const { data: session } = useSession();
  const isLoggedIn = !!session;
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [average, setAverage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async (skip: number) => {
    const data = await fetchReviews(packageId, skip);
    setReviews((prev) => (skip ? [...prev, ...data.reviews] : data.reviews));
    setTotal(data.total);
    setAverage(data.average);
    setLoading(false);
  }, [packageId]);

  useEffect(() => {
    let cancelled = false;
    fetchReviews(packageId, 0)
      .then((data) => {
        if (cancelled) return;
        setReviews(data.reviews);
        setTotal(data.total);
        setAverage(data.average);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [packageId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) {
      toast.error("Please sign in to leave a review");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, rating, comment }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit review");
      }
      toast.success("Review submitted!");
      setComment("");
      setRating(5);
      await loadReviews(0);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="text-center">
          <div className="text-3xl font-bold">{average.toFixed(1)}</div>
          <Stars rating={Math.round(average)} className="justify-center mt-1" />
          <div className="text-xs text-muted-foreground mt-1">{total} review{total !== 1 ? "s" : ""}</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-lg border">
          <div className="space-y-2">
            <label className="text-sm font-medium">Your Rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
                  <Star className={`h-6 w-6 ${n <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground hover:text-yellow-400"}`} />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Your Review</label>
            <Textarea
              rows={3}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience..."
            />
          </div>
          <Button type="submit" size="sm" disabled={submitting || !isLoggedIn}>
            {submitting && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
            {isLoggedIn ? "Submit Review" : "Sign in to review"}
          </Button>
        </form>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="p-4 rounded-lg border space-y-2">
              <div className="h-4 w-24 bg-muted animate-pulse rounded" />
              <div className="h-3 w-full bg-muted animate-pulse rounded" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No reviews yet. Be the first to review!</p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="p-4 rounded-lg border space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-sm">{review.user.name}</span>
                  <Stars rating={review.rating} className="mt-0.5" />
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
              {review.comment && <p className="text-sm text-muted-foreground">{review.comment}</p>}
            </div>
          ))}
          {reviews.length < total && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loadingMore}
              onClick={async () => {
                setLoadingMore(true);
                try {
                  await loadReviews(reviews.length);
                } finally {
                  setLoadingMore(false);
                }
              }}
            >
              {loadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Show more reviews
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
