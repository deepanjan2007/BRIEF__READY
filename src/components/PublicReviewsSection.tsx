import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { LogIn, MessageSquare, Star, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createPublicReview,
  deletePublicReview,
  REVIEWER_ROLES,
  type PublicReviewRecord,
  type ReviewerRole,
} from '../lib/briefService';
import type { UiStrings } from '../lib/i18n';
import { Reveal, StaggerGrid, StaggerItem } from './ScrollPrimitives';

interface PublicReviewsSectionProps {
  user: User | null;
  authReady: boolean;
  reviews: PublicReviewRecord[];
  t: UiStrings;
  onSignIn: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function formatReviewDate(review: PublicReviewRecord): string {
  const date = review.createdAt?.toDate?.();
  if (!date) return 'Just now';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function PublicReviewsSection({
  user,
  authReady,
  reviews,
  t,
  onSignIn,
  onNotify,
}: PublicReviewsSectionProps) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState<ReviewerRole>('Hackathon Judge');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName.slice(0, 60));
    }
  }, [user, authorName]);

  const stats = useMemo(() => {
    const total = reviews.length;
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    let sum = 0;
    for (const r of reviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating))) as
        | 1
        | 2
        | 3
        | 4
        | 5;
      counts[clamped] += 1;
      sum += clamped;
    }
    const avg = total > 0 ? sum / total : 0;
    return { total, avg, counts };
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onSignIn();
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 8) {
      onNotify('Please write at least 8 characters for your review.');
      return;
    }
    setSubmitting(true);
    try {
      await createPublicReview({
        authorName:
          authorName.trim() || user.displayName || 'Community Member',
        authorRole,
        rating,
        comment: trimmed,
      });
      setComment('');
      setRating(5);
      onNotify('Thank you! Your public review is live.');
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Could not publish review right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    setDeletingId(reviewId);
    try {
      await deletePublicReview(reviewId);
      onNotify('Review removed');
    } catch {
      onNotify('Could not delete review.');
    } finally {
      setDeletingId(null);
    }
  };

  const activeStars = hoverRating ?? rating;

  return (
    <section
      id="reviews"
      className="mx-auto max-w-[1180px] scroll-mt-20 px-5 pb-20 sm:px-8"
    >
      <Reveal direction="up" className="mb-6 max-w-2xl">
        <p className="text-sm font-semibold text-[#1d4ed8]">
          {t.reviewsKicker}
        </p>
        <h2 className="mt-1.5 text-balance text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.03em] text-slate-950">
          {t.reviewsTitlePrefix}{' '}
          <span className="heading-mark">{t.reviewsTitleHighlight}</span>
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
          {t.reviewsSub}
        </p>
      </Reveal>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[5fr_7fr]">
        {/* Left: Live Rating Summary + Verified Submission Form */}
        <Reveal direction="up" delay={0.04}>
          <div className="sticker-card rounded-xl bg-white p-5 sm:p-7">
            {/* Rating Breakdown Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold tracking-tight text-slate-950 tabular-nums">
                    {stats.total > 0 ? stats.avg.toFixed(1) : '—'}
                  </span>
                  <span className="text-sm font-medium text-slate-500">
                    / 5.0
                  </span>
                </div>
                <div
                  className="mt-1.5 flex items-center gap-0.5"
                  aria-label={`Average rating ${stats.avg.toFixed(1)} out of 5`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${
                        stats.total > 0 && n <= Math.round(stats.avg)
                          ? 'fill-amber-400 text-amber-500'
                          : 'fill-transparent text-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
                  {stats.total}{' '}
                  {stats.total === 1 ? 'public review' : 'public reviews'}
                </p>
              </div>

              <div className="min-w-[160px] flex-1 space-y-1.5">
                {([5, 4, 3, 2, 1] as const).map((starVal) => {
                  const pct =
                    stats.total > 0
                      ? Math.round((stats.counts[starVal] / stats.total) * 100)
                      : 0;
                  return (
                    <div
                      key={starVal}
                      className="flex items-center gap-2 text-xs font-medium text-slate-600 tabular-nums"
                    >
                      <span className="w-6 text-right">{starVal}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-[width] duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-slate-500">
                        {stats.counts[starVal]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Review Form or Sign-In Prompt */}
            {!authReady ? (
              <p className="py-6 text-sm text-slate-500">
                Checking account status…
              </p>
            ) : !user ? (
              <div className="mt-5">
                <p className="text-sm leading-relaxed text-slate-600">
                  Reviews are verified through Google Sign-In so community
                  ratings stay authentic. Your email is never published.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e293b]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{t.reviewsSignInToPost}</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="mt-5 space-y-4"
              >
                <div>
                  <span className="block text-xs font-medium text-slate-600">
                    {t.reviewsYourRating}
                  </span>
                  <div
                    className="mt-1.5 flex items-center gap-1"
                    onMouseLeave={() => setHoverRating(null)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`Rate ${n} out of 5`}
                        onMouseEnter={() => setHoverRating(n)}
                        onClick={() => setRating(n)}
                        className="cursor-pointer rounded-md p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            n <= activeStars
                              ? 'fill-amber-400 text-amber-500'
                              : 'fill-transparent text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-slate-700 tabular-nums">
                      {activeStars} / 5
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="review-author-name"
                      className="block text-xs font-medium text-slate-600"
                    >
                      {t.reviewsYourName}
                    </label>
                    <input
                      id="review-author-name"
                      type="text"
                      required
                      maxLength={60}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Your display name"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-author-role"
                      className="block text-xs font-medium text-slate-600"
                    >
                      {t.reviewsYourRole}
                    </label>
                    <select
                      id="review-author-role"
                      value={authorRole}
                      onChange={(e) =>
                        setAuthorRole(e.target.value as ReviewerRole)
                      }
                      className="mt-1 w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                    >
                      {REVIEWER_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="review-comment"
                      className="block text-xs font-medium text-slate-600"
                    >
                      {t.reviewsYourOpinion}
                    </label>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {comment.length} / 600
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    rows={3}
                    required
                    minLength={8}
                    maxLength={600}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t.reviewsPlaceholder}
                    className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1d4ed8] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e40af] disabled:opacity-65"
                >
                  <span>{submitting ? 'Publishing…' : t.reviewsPostBtn}</span>
                </button>
              </form>
            )}
          </div>
        </Reveal>

        {/* Right: Real Public Community Reviews Feed */}
        <Reveal direction="up" delay={0.08}>
          <div className="sticker-card rounded-xl bg-white p-5 sm:p-7">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Recent community opinions
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                Synced with Cloud Firestore
              </span>
            </div>

            {reviews.length === 0 ? (
              <div className="py-12 text-center">
                <MessageSquare
                  className="mx-auto h-8 w-8 text-slate-400"
                  aria-hidden="true"
                />
                <p className="mt-3 text-base font-semibold text-slate-900">
                  {t.reviewsEmpty}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Verified opinions posted by visitors appear here in real time.
                </p>
              </div>
            ) : (
              <StaggerGrid
                stagger={0.04}
                className="mt-5 max-h-[540px] space-y-3 overflow-y-auto pr-1"
              >
                {reviews.map((rev) => {
                  const isOwner = user?.uid === rev.authorId;
                  return (
                    <StaggerItem key={rev.id} yOffset={12}>
                      <motion.article
                        whileHover={{ y: -1 }}
                        transition={{ duration: 0.14 }}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <strong className="text-sm font-semibold text-slate-900">
                              {rev.authorName}
                            </strong>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-xs font-medium text-[#1d4ed8]">
                              {rev.authorRole}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-xs text-slate-500">
                              {formatReviewDate(rev)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <div
                              className="flex items-center gap-0.5"
                              aria-label={`${rev.rating} out of 5 stars`}
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3.5 w-3.5 ${
                                    n <= rev.rating
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'fill-transparent text-slate-300'
                                  }`}
                                  aria-hidden="true"
                                />
                              ))}
                            </div>

                            {isOwner && (
                              <button
                                type="button"
                                disabled={deletingId === rev.id}
                                onClick={() => void handleDelete(rev.id)}
                                aria-label="Delete your review"
                                className="cursor-pointer rounded p-1 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="mt-2.5 font-[var(--font-serif)] text-[1rem] leading-relaxed text-slate-800">
                          “{rev.comment}”
                        </p>
                      </motion.article>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
