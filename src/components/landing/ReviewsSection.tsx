"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Rating, TextField } from "@mui/material";
import { motion } from "framer-motion";
import { CheckCircle2, Quote, Send, Star } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import {
  createReviewSchema,
  type CreateReviewInput,
} from "@/lib/validations/review";
import { useUiStore } from "@/stores/ui.store";
import type { ReviewDTO } from "@/types";
import { formatShortDate } from "@/utils/format";

interface ReviewsSectionProps {
  reviews: ReviewDTO[];
  averageRating: number;
  totalReviews: number;
}

export function ReviewsSection({
  reviews,
  averageRating,
  totalReviews,
}: ReviewsSectionProps) {
  const showToast = useUiStore((s) => s.showToast);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      rating: 5,
      comment: "",
      orderReference: "",
    },
  });

  const onSubmit = async (values: CreateReviewInput) => {
    setSubmitError(null);
    setSubmitMessage(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();

      if (!res.ok) {
        const msg = json?.error?.message || "Could not submit your review.";
        setSubmitError(msg);
        showToast(msg, "error");
        return;
      }

      const successMsg =
        json?.message ||
        "Thank you! Your review has been received and awaits admin approval.";
      setSubmitMessage(successMsg);
      showToast(successMsg, "success");
      reset();
    } catch {
      const msg = "Network error while submitting review. Please try again.";
      setSubmitError(msg);
      showToast(msg, "error");
    }
  };

  return (
    <section id="reviews" className="bg-[#F2E6D8] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Left: Approved Customer Reviews */}
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8F4E22]">
              Customer Love
            </p>
            <h2 className="mt-2 font-display text-4xl font-bold text-[#24140D] sm:text-5xl">
              Words From Our Brownie Buddies
            </h2>

            <div className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-[#DFCBB6] bg-white px-4 py-2.5">
              <div className="flex items-center gap-1 text-[#B86B35]">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${
                      n <= Math.round(averageRating)
                        ? "fill-[#B86B35] text-[#B86B35]"
                        : "text-[#DFCBB6]"
                    }`}
                  />
                ))}
              </div>
              <span className="font-display text-xl font-bold text-[#24140D]">
                {averageRating.toFixed(1)} / 5
              </span>
              <span className="text-xs text-[#6E5547]">
                ({totalReviews} approved reviews)
              </span>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {reviews.map((review, index) => (
                <motion.article
                  key={review.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.2) }}
                  className="flex flex-col justify-between rounded-2xl border border-[#E6D5C3] bg-white p-6 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5 text-[#B86B35]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= review.rating
                                ? "fill-[#B86B35] text-[#B86B35]"
                                : "text-[#E6D5C3]"
                            }`}
                          />
                        ))}
                      </div>
                      <Quote className="h-4 w-4 text-[#DFCBB6]" />
                    </div>
                    <p className="mt-3.5 text-sm leading-relaxed text-[#4C362A]">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F2E6D8] pt-3.5">
                    <div>
                      <p className="font-semibold text-sm text-[#24140D]">
                        {review.customerName}
                      </p>
                      <p className="text-[11px] text-[#7D6354]">
                        {formatShortDate(review.createdAt)}
                      </p>
                    </div>
                    {review.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6F4E]">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </div>

          {/* Right: Review Submission Form */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#DFCBB6] bg-[#FBF6EF] p-6 shadow-[0_18px_40px_rgba(36,20,13,0.06)] sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B86B35]">
                Share Your Bite
              </p>
              <h3 className="mt-1 font-display text-3xl font-bold text-[#24140D]">
                Leave a Review
              </h3>
              <p className="mt-1.5 text-sm text-[#6E5547]">
                Tried our brownies recently? Tell us what you loved. Reviews are
                moderated before publishing to prevent spam.
              </p>

              {submitMessage && (
                <Alert severity="success" sx={{ mt: 2.5, borderRadius: 2.5 }}>
                  {submitMessage}
                </Alert>
              )}
              {submitError && (
                <Alert severity="error" sx={{ mt: 2.5, borderRadius: 2.5 }}>
                  {submitError}
                </Alert>
              )}

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="mt-6 space-y-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5A301F]">
                    Your Rating *
                  </label>
                  <Controller
                    name="rating"
                    control={control}
                    render={({ field }) => (
                      <Rating
                        value={field.value}
                        onChange={(_, val) => field.onChange(val ?? 5)}
                        size="large"
                        sx={{
                          "& .MuiRating-iconFilled": { color: "#B86B35" },
                        }}
                      />
                    )}
                  />
                  {errors.rating && (
                    <p className="mt-1 text-xs text-[#B5382A]">
                      {errors.rating.message}
                    </p>
                  )}
                </div>

                <TextField
                  fullWidth
                  label="Your Name *"
                  size="small"
                  {...register("customerName")}
                  error={Boolean(errors.customerName)}
                  helperText={errors.customerName?.message}
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    fullWidth
                    label="Mobile Number"
                    size="small"
                    placeholder="+91 98230 00000"
                    {...register("customerPhone")}
                    error={Boolean(errors.customerPhone)}
                    helperText={errors.customerPhone?.message}
                  />
                  <TextField
                    fullWidth
                    label="Email Address"
                    size="small"
                    placeholder="you@example.com"
                    {...register("customerEmail")}
                    error={Boolean(errors.customerEmail)}
                    helperText={
                      errors.customerEmail?.message ||
                      "Mobile or email is required"
                    }
                  />
                </div>

                <TextField
                  fullWidth
                  label="Order Reference (Optional)"
                  size="small"
                  placeholder="e.g. BB-2026-1098"
                  {...register("orderReference")}
                  error={Boolean(errors.orderReference)}
                  helperText={errors.orderReference?.message}
                />

                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Your Review *"
                  placeholder="Tell us about your favorite brownie, texture, packaging, or cafe experience..."
                  {...register("comment")}
                  error={Boolean(errors.comment)}
                  helperText={errors.comment?.message}
                />

                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  size="large"
                  fullWidth
                  disabled={isSubmitting}
                  endIcon={<Send className="h-4 w-4" />}
                >
                  {isSubmitting ? "Submitting Review..." : "Submit Review"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
