import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiMapPin, FiStar } from 'react-icons/fi';
import { bookingApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  FALLBACK_PROPERTY_IMAGE,
  formatCurrency,
  formatDate,
  getImageUrl,
} from '../utils/formatters';

const STATUS_BADGE = {
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-sky-50 text-sky-700 border-sky-200',
  cancelled: 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

export default function TripsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await bookingApi.getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setBookings([]);
      setError(err.friendlyMessage || 'Could not load your trips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) return;
    setCancellingId(bookingId);
    try {
      await bookingApi.cancel(bookingId, 'Cancelled by guest');
      showToast('Booking cancelled and dates released.', 'info');
      await loadBookings();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not cancel booking', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">My Trips</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Manage upcoming reservations, view past stays, and leave verified reviews
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-36 rounded-2xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 border border-rose-200 bg-rose-50/60 rounded-3xl space-y-4 px-4">
          <p className="text-base font-semibold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={loadBookings}
            className="px-6 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
          >
            Try again
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-neutral-300 rounded-3xl space-y-4">
          <div className="inline-flex w-14 h-14 rounded-full bg-neutral-100 text-neutral-700 items-center justify-center">
            <FiCalendar className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-neutral-900">No trips booked yet</h2>
          <p className="text-sm text-neutral-500">
            Time to dust off your bags and start planning your next adventure.
          </p>
          <Link
            to="/explore"
            className="inline-block px-6 py-2.5 rounded-xl bg-brand-500 text-white text-sm font-semibold"
          >
            Start exploring
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div
              key={booking._id}
              className="flex flex-col sm:flex-row gap-5 p-4 sm:p-5 rounded-2xl border border-neutral-200 bg-white shadow-sm hover:shadow-card transition"
            >
              <Link
                to={booking.property?._id ? `/properties/${booking.property._id}` : '/explore'}
                className="sm:w-52 aspect-[4/3] sm:aspect-auto sm:h-36 rounded-xl overflow-hidden bg-neutral-100 shrink-0"
              >
                <img
                  src={getImageUrl(booking.property?.images?.[0]?.url)}
                  alt={booking.property?.title}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE[booking.status] || STATUS_BADGE.confirmed
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-base font-bold text-neutral-900">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </div>

                  <Link
                    to={`/properties/${booking.property?._id}`}
                    className="block font-bold text-lg text-neutral-900 hover:underline mt-1"
                  >
                    {booking.property?.title || 'StayScape Listing'}
                  </Link>

                  <p className="text-sm text-neutral-500 flex items-center gap-1 mt-0.5">
                    <FiMapPin className="w-3.5 h-3.5" />
                    {booking.property?.location?.city}, {booking.property?.location?.country}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1.5">
                    {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)} ·{' '}
                    {booking.nights} nights · {booking.guestsCount}{' '}
                    {booking.guestsCount === 1 ? 'guest' : 'guests'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-100">
                  <span className="text-xs text-neutral-500">
                    Hosted by {booking.host?.name || 'Host'}
                  </span>

                  <div className="flex items-center gap-2.5">
                    {booking.canReview && (
                      <Link
                        to={`/properties/${booking.property?._id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800"
                      >
                        <FiStar className="w-3.5 h-3.5" /> Write a review
                      </Link>
                    )}

                    {(booking.status === 'pending' || booking.status === 'confirmed') && (
                      <button
                        type="button"
                        disabled={cancellingId === booking._id}
                        onClick={() => handleCancel(booking._id)}
                        className="px-3.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition disabled:opacity-50"
                      >
                        {cancellingId === booking._id ? 'Cancelling...' : 'Cancel booking'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
