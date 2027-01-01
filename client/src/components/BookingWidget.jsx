import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { FaStar } from 'react-icons/fa';
import { FiCalendar, FiCheckCircle, FiAlertTriangle, FiUsers, FiZap } from 'react-icons/fi';
import { bookingApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, toIsoDateParam } from '../utils/formatters';

export default function BookingWidget({ property }) {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const submitLockRef = useRef(false);

  const [dateRange, setDateRange] = useState([null, null]);
  const [startDate, endDate] = dateRange;
  const [guestsCount, setGuestsCount] = useState(1);
  const [specialRequests, setSpecialRequests] = useState('');
  const [bookedRanges, setBookedRanges] = useState([]);
  const [availability, setAvailability] = useState({
    checking: false,
    available: true,
    conflictMessage: null,
    pricing: null,
  });
  const [submitting, setSubmitting] = useState(false);

  const isOwnListing = user && property?.host?._id === user._id;

  useEffect(() => {
    let active = true;
    async function loadBookedDates() {
      try {
        const { data } = await bookingApi.checkAvailability(property._id);
        if (active) {
          setBookedRanges(data.bookedRanges || []);
        }
      } catch {
        // Ignore initial availability fetch error
      }
    }
    if (property?._id) loadBookedDates();
    return () => {
      active = false;
    };
  }, [property?._id]);

  // Convert booked checkIn/checkOut ranges into excluded Date intervals for DatePicker
  const excludedIntervals = useMemo(() => {
    return bookedRanges.map((r) => {
      const s = new Date(r.checkIn);
      const e = new Date(r.checkOut);
      // Exclude nights from checkIn up to day before checkOut
      const endMinusOne = new Date(e.getTime() - 24 * 60 * 60 * 1000);
      return {
        start: new Date(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()),
        end: new Date(
          endMinusOne.getUTCFullYear(),
          endMinusOne.getUTCMonth(),
          endMinusOne.getUTCDate()
        ),
      };
    });
  }, [bookedRanges]);

  useEffect(() => {
    let active = true;
    async function verifyDates() {
      if (!startDate || !endDate) {
        setAvailability({
          checking: false,
          available: true,
          conflictMessage: null,
          pricing: null,
        });
        return;
      }

      const checkInIso = toIsoDateParam(startDate);
      const checkOutIso = toIsoDateParam(endDate);
      if (checkInIso === checkOutIso) {
        setAvailability({
          checking: false,
          available: false,
          conflictMessage: 'Check-out date must be at least 1 night after check-in.',
          pricing: null,
        });
        return;
      }

      setAvailability((prev) => ({ ...prev, checking: true }));
      try {
        const { data } = await bookingApi.checkAvailability(property._id, {
          checkIn: checkInIso,
          checkOut: checkOutIso,
        });
        if (active) {
          setAvailability({
            checking: false,
            available: data.available,
            conflictMessage: data.conflictMessage,
            pricing: data.pricing,
          });
        }
      } catch (err) {
        if (active) {
          setAvailability({
            checking: false,
            available: false,
            conflictMessage: err.friendlyMessage || 'Could not verify dates.',
            pricing: null,
          });
        }
      }
    }
    verifyDates();
    return () => {
      active = false;
    };
  }, [property._id, startDate, endDate]);

  const handleReserve = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (!isAuthenticated) {
      showToast('Please log in to complete your reservation.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!startDate || !endDate) {
      showToast('Please select check-in and check-out dates.', 'error');
      return;
    }
    if (!availability.available) {
      showToast(availability.conflictMessage || 'Selected dates are unavailable.', 'error');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const { data } = await bookingApi.create({
        propertyId: property._id,
        checkIn: toIsoDateParam(startDate),
        checkOut: toIsoDateParam(endDate),
        guestsCount,
        specialRequests: specialRequests.trim(),
      });

      showToast(
        data.booking.status === 'confirmed'
          ? 'Reservation confirmed! View it anytime in My Trips.'
          : 'Booking request sent to host!'
      );
      navigate('/trips');
    } catch (err) {
      showToast(err.friendlyMessage || 'Booking failed.', 'error');
      // Refresh booked ranges safely in case of concurrent conflict
      try {
        const { data } = await bookingApi.checkAvailability(property._id);
        setBookedRanges(data.bookedRanges || []);
      } catch {
        // Ignore secondary refresh failure
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card sticky top-28">
      <div className="flex items-baseline justify-between gap-2 mb-5">
        <div>
          <span className="text-2xl font-bold text-neutral-900">
            {formatCurrency(property.pricePerNight)}
          </span>{' '}
          <span className="text-neutral-600 text-sm">night</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <FaStar className="w-3.5 h-3.5 text-neutral-900" />
          <span className="font-semibold">
            {property.reviewCount > 0 ? property.ratingAverage.toFixed(1) : 'New'}
          </span>
          <span className="text-neutral-400">·</span>
          <span className="text-neutral-500 underline">
            {property.reviewCount} {property.reviewCount === 1 ? 'review' : 'reviews'}
          </span>
        </div>
      </div>

      <form onSubmit={handleReserve} className="space-y-4">
        <div className="border border-neutral-300 rounded-xl overflow-hidden">
          <div className="p-3 border-b border-neutral-300">
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">
              <FiCalendar className="w-3.5 h-3.5" /> Check-in &amp; Check-out
            </label>
            <DatePicker
              selectsRange
              startDate={startDate}
              endDate={endDate}
              onChange={(update) => setDateRange(update)}
              minDate={new Date()}
              excludeDateIntervals={excludedIntervals}
              placeholderText="Select your stay dates"
              className="w-full text-sm font-medium text-neutral-900 focus:outline-none cursor-pointer"
              dateFormat="MMM d, yyyy"
              isClearable
            />
          </div>

          <div className="p-3">
            <label
              htmlFor="booking-guests"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1"
            >
              <FiUsers className="w-3.5 h-3.5" /> Guests
            </label>
            <select
              id="booking-guests"
              value={guestsCount}
              onChange={(e) => setGuestsCount(Number(e.target.value))}
              className="w-full text-sm font-medium text-neutral-900 focus:outline-none bg-transparent cursor-pointer"
            >
              {Array.from({ length: property.maxGuests }, (_, idx) => idx + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'guest' : 'guests'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">
            Special requests (optional)
          </label>
          <textarea
            rows={2}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Arrival time, travel notes..."
            maxLength={500}
            className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none"
          />
        </div>

        {/* Availability status */}
        {startDate && endDate && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
              availability.checking
                ? 'bg-neutral-100 text-neutral-600'
                : availability.available
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {availability.checking ? (
              <span>Checking real-time availability...</span>
            ) : availability.available ? (
              <>
                <FiCheckCircle className="w-4 h-4 shrink-0" />
                <span>Dates are available!</span>
              </>
            ) : (
              <>
                <FiAlertTriangle className="w-4 h-4 shrink-0" />
                <span>{availability.conflictMessage}</span>
              </>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={
            submitting ||
            isOwnListing ||
            availability.checking ||
            (startDate && endDate && !availability.available)
          }
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-base shadow-sm transition flex items-center justify-center gap-2"
        >
          {submitting ? (
            'Reserving...'
          ) : isOwnListing ? (
            'Your own listing'
          ) : property.instantBook ? (
            <>
              <FiZap className="w-4 h-4" /> Reserve instantly
            </>
          ) : (
            'Request to book'
          )}
        </button>

        <p className="text-center text-xs text-neutral-500">
          {property.instantBook
            ? 'Instant confirmation · Free cancellation before check-in'
            : 'Host will review and confirm your booking request'}
        </p>

        {/* Server-calculated price breakdown */}
        {availability.pricing && (
          <div className="pt-4 border-t border-neutral-200 space-y-2.5 text-sm">
            <div className="flex justify-between text-neutral-700">
              <span className="underline">
                {formatCurrency(availability.pricing.pricePerNight)} ×{' '}
                {availability.pricing.nights}{' '}
                {availability.pricing.nights === 1 ? 'night' : 'nights'}
              </span>
              <span>{formatCurrency(availability.pricing.basePrice)}</span>
            </div>
            {availability.pricing.cleaningFee > 0 && (
              <div className="flex justify-between text-neutral-700">
                <span className="underline">Cleaning fee</span>
                <span>{formatCurrency(availability.pricing.cleaningFee)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-700">
              <span className="underline">StayScape service fee (12%)</span>
              <span>{formatCurrency(availability.pricing.serviceFee)}</span>
            </div>
            <div className="pt-3 border-t border-neutral-200 flex justify-between font-bold text-base text-neutral-900">
              <span>Total</span>
              <span>{formatCurrency(availability.pricing.totalPrice)}</span>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
