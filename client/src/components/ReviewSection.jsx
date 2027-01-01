import { useCallback, useEffect, useRef, useState } from 'react';
import { FaStar } from 'react-icons/fa';
import { FiCheckCircle } from 'react-icons/fi';
import { reviewApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getInitials } from '../utils/formatters';

const SUB_RATING_LABELS = [
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'communication', label: 'Communication' },
  { key: 'location', label: 'Location' },
  { key: 'checkIn', label: 'Check-in' },
  { key: 'value', label: 'Value' },
];

export default function ReviewSection({ propertyId, onReviewSubmitted }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [eligibleBookings, setEligibleBookings] = useState([]);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewsError, setReviewsError] = useState('');
  const submitLockRef = useRef(false);

  const loadReviews = useCallback(async () => {
    setReviewsError('');
    try {
      const { data } = await reviewApi.getByProperty(propertyId);
      setReviews(data.reviews || []);
      setStats(data.stats);
    } catch (err) {
      setReviewsError(err.friendlyMessage || 'Could not load reviews.');
    }
  }, [propertyId]);

  const loadEligibility = useCallback(async () => {
    if (!isAuthenticated) {
      setEligibleBookings([]);
      return;
    }
    try {
      const { data } = await reviewApi.getEligible(propertyId);
      const list = data.eligibleBookings || [];
      setEligibleBookings(list);
      if (list.length > 0) {
        setSelectedBookingId(list[0]._id);
      } else {
        setSelectedBookingId('');
      }
    } catch {
      setEligibleBookings([]);
    }
  }, [propertyId, isAuthenticated]);

  useEffect(() => {
    loadReviews();
    loadEligibility();
  }, [loadReviews, loadEligibility]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBookingId || submitLockRef.current || submitting) return;
    if (comment.trim().length < 10) {
      showToast('Please write at least 10 characters for your review.', 'error');
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      await reviewApi.create({
        bookingId: selectedBookingId,
        rating,
        comment: comment.trim(),
      });
      showToast('Thank you! Your verified review has been published.');
      setComment('');
      setRating(5);
      await Promise.all([loadReviews(), loadEligibility()]);
      if (onReviewSubmitted) onReviewSubmitted();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not submit review', 'error');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <section className="py-10 border-t border-neutral-200">
      <div className="flex items-center gap-2.5 mb-6">
        <FaStar className="w-5 h-5 text-neutral-900" />
        <h2 className="text-2xl font-bold text-neutral-900">
          {stats?.count > 0
            ? `${stats.average.toFixed(1)} · ${stats.count} ${
                stats.count === 1 ? 'review' : 'reviews'
              }`
            : 'No reviews yet'}
        </h2>
      </div>

      {/* Sub-rating breakdown bars */}
      {stats?.count > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3 mb-8">
          {SUB_RATING_LABELS.map(({ key, label }) => {
            const val = stats.subRatings?.[key] || 0;
            const pct = Math.min(100, (val / 5) * 100);
            return (
              <div key={key} className="flex items-center justify-between gap-4">
                <span className="text-sm text-neutral-700">{label}</span>
                <div className="flex items-center gap-2.5 w-36">
                  <div className="flex-1 h-1.5 bg-neutral-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-neutral-900 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-neutral-800 w-6 text-right">
                    {val.toFixed(1)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Verified Review Submission Form (only if user has completed booking) */}
      {eligibleBookings.length > 0 && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 p-6 rounded-2xl border border-neutral-200 bg-neutral-50 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <FiCheckCircle className="w-4 h-4" />
            <span>You completed a stay here — share your verified review</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Overall rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 transition hover:scale-110"
                    aria-label={`Rate ${star} stars`}
                  >
                    <FaStar
                      className={`w-6 h-6 ${
                        star <= rating ? 'text-amber-400' : 'text-neutral-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {eligibleBookings.length > 1 && (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Stay dates
                </label>
                <select
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                >
                  {eligibleBookings.map((b) => (
                    <option key={b._id} value={b._id}>
                      {formatDate(b.checkIn)} – {formatDate(b.checkOut)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Your review
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you love about the home, location, and host?"
              className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Publish review'}
          </button>
        </form>
      )}

      {/* Review List */}
      {reviewsError ? (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-sm text-rose-800 flex items-center justify-between gap-4">
          <span>{reviewsError}</span>
          <button
            type="button"
            onClick={loadReviews}
            className="px-3.5 py-1.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-neutral-500">
          Be the first guest to review this stay after completing a booking.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="p-5 rounded-2xl border border-neutral-200 bg-white space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {rev.author?.avatar ? (
                    <img
                      src={rev.author.avatar}
                      alt={rev.author.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-neutral-800 text-white text-xs font-bold flex items-center justify-center">
                      {getInitials(rev.author?.name)}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-sm text-neutral-900">
                      {rev.author?.name || 'Verified Guest'}
                    </p>
                    <p className="text-xs text-neutral-500">{formatDate(rev.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-sm font-semibold">
                  <FaStar className="w-3.5 h-3.5 text-amber-400" />
                  <span>{rev.rating}</span>
                </div>
              </div>
              <p className="text-sm text-neutral-700 leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
