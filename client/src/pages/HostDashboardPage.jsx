import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiHome,
  FiDollarSign,
  FiCalendar,
  FiClock,
  FiCheck,
  FiX,
} from 'react-icons/fi';
import { FaStar } from 'react-icons/fa';
import { hostApi, propertyApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ListingFormModal from '../components/ListingFormModal';
import {
  FALLBACK_PROPERTY_IMAGE,
  formatCurrency,
  formatDate,
  getImageUrl,
} from '../utils/formatters';

export default function HostDashboardPage() {
  const { isHost, becomeHost } = useAuth();
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('reservations');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [busyBookingId, setBusyBookingId] = useState(null);
  const [deletingPropertyId, setDeletingPropertyId] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!isHost) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await hostApi.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load host dashboard');
      showToast(err.friendlyMessage || 'Could not load host dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [isHost, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleEnableHost = async () => {
    try {
      await becomeHost();
      showToast('Host mode enabled!');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not enable host mode', 'error');
    }
  };

  const handleSaveListing = async (formData) => {
    try {
      if (editingProperty) {
        await propertyApi.update(editingProperty._id, formData);
        showToast('Listing updated successfully!');
      } else {
        await propertyApi.create(formData);
        showToast('New property published!');
      }
      setEditingProperty(null);
      await loadDashboard();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save listing', 'error');
      throw err;
    }
  };

  const handleDeleteListing = async (id) => {
    if (deletingPropertyId) return;
    if (!window.confirm('Are you sure you want to delete this property listing?')) return;
    setDeletingPropertyId(id);
    try {
      await propertyApi.remove(id);
      showToast('Listing deleted.');
      await loadDashboard();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not delete listing', 'error');
    } finally {
      setDeletingPropertyId(null);
    }
  };

  const handleBookingTransition = async (bookingId, status) => {
    if (busyBookingId) return;
    setBusyBookingId(bookingId);
    try {
      await hostApi.updateBookingStatus(bookingId, status);
      showToast(`Booking marked as ${status}.`);
      await loadDashboard();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update booking status', 'error');
    } finally {
      setBusyBookingId(null);
    }
  };

  if (!isHost) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="inline-flex w-16 h-16 rounded-full bg-brand-50 text-brand-500 items-center justify-center">
          <FiHome className="w-7 h-7" />
        </div>
        <h1 className="text-3xl font-bold text-neutral-900">Become a StayScape Host</h1>
        <p className="text-neutral-600">
          Activate host capabilities on your account to publish listings, upload photos, track
          revenue analytics, and manage guest reservations.
        </p>
        <button
          type="button"
          onClick={handleEnableHost}
          className="px-7 py-3 rounded-full bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm transition"
        >
          Enable Host Dashboard
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-neutral-200" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-neutral-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-neutral-900">Unable to load Host Dashboard</h1>
        <p className="text-sm text-rose-700">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-6 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = dashboard?.stats || {};
  const revenueByMonth = dashboard?.revenueByMonth || [];
  const maxMonthRev = Math.max(100, ...revenueByMonth.map((m) => m.revenue));
  const upcomingReservations = dashboard?.upcomingReservations || [];
  const bookings = dashboard?.bookings || [];
  const properties = dashboard?.properties || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">Host Dashboard</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Monitor occupancy, revenue performance, bookings, and listings
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProperty(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold shadow-sm transition self-start"
        >
          <FiPlus className="w-4 h-4" /> Add new listing
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-semibold uppercase">
            <span>Total Revenue</span>
            <FiDollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-neutral-900 mt-2">
            {formatCurrency(stats.totalRevenue)}
          </p>
          <p className="text-xs text-neutral-500 mt-1">Net from confirmed &amp; completed stays</p>
        </div>

        <div className="p-5 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-semibold uppercase">
            <span>Total Properties</span>
            <FiHome className="w-4 h-4 text-brand-500" />
          </div>
          <p className="text-2xl font-extrabold text-neutral-900 mt-2">
            {stats.totalProperties || 0}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {stats.activeProperties || 0} active listings
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-semibold uppercase">
            <span>Total Bookings</span>
            <FiCalendar className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-extrabold text-neutral-900 mt-2">
            {stats.totalBookings || 0}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {stats.confirmedBookings || 0} confirmed · {stats.completedBookings || 0} completed
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-semibold uppercase">
            <span>Pending Requests</span>
            <FiClock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-neutral-900 mt-2">
            {stats.pendingRequests || 0}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {upcomingReservations.length} upcoming reservations
          </p>
        </div>
      </div>

      {/* Revenue Analytics & Upcoming Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <h2 className="text-base font-bold text-neutral-900 mb-1">6-Month Revenue Overview</h2>
          <p className="text-xs text-neutral-500 mb-6">Monthly host earnings across your portfolio</p>
          <div className="h-44 flex items-end gap-3 sm:gap-5">
            {revenueByMonth.map((m) => {
              const heightPct = Math.max(6, Math.round((m.revenue / maxMonthRev) * 100));
              return (
                <div key={m.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-semibold text-neutral-700">
                    {m.revenue > 0 ? formatCurrency(m.revenue) : '$0'}
                  </span>
                  <div className="w-full max-w-[44px] bg-neutral-100 rounded-t-xl h-28 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-brand-500 rounded-t-xl transition-all duration-500"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-neutral-500">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <h2 className="text-base font-bold text-neutral-900 mb-1">Upcoming Reservations</h2>
          <p className="text-xs text-neutral-500 mb-4">Next scheduled guest arrivals</p>
          {upcomingReservations.length === 0 ? (
            <p className="text-sm text-neutral-500 py-8 text-center">
              No upcoming check-ins scheduled yet.
            </p>
          ) : (
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {upcomingReservations.map((res) => (
                <div
                  key={res._id}
                  className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-900 truncate">
                      {res.guest?.name || 'Guest'}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {res.property?.title} · {formatDate(res.checkIn)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-neutral-900 shrink-0">
                    {formatCurrency(res.totalPrice - res.serviceFee)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-neutral-200 flex gap-6">
        {[
          { key: 'reservations', label: `Reservations (${bookings.length})` },
          { key: 'listings', label: `My Listings (${properties.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === tab.key
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'reservations' ? (
        bookings.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-neutral-300 rounded-2xl text-sm text-neutral-500">
            No bookings received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b._id}
                className="p-4 sm:p-5 rounded-2xl border border-neutral-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                        b.status === 'pending'
                          ? 'bg-amber-50 text-amber-700'
                          : b.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : b.status === 'completed'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-sm font-bold text-neutral-900">
                      {b.property?.title}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-700">
                    Guest: <span className="font-semibold">{b.guest?.name}</span> ({b.guest?.email})
                  </p>
                  <p className="text-xs text-neutral-500">
                    {formatDate(b.checkIn)} → {formatDate(b.checkOut)} ({b.nights} nights ·{' '}
                    {b.guestsCount} guests) · Payout:{' '}
                    <span className="font-semibold text-neutral-900">
                      {formatCurrency(b.totalPrice - b.serviceFee)}
                    </span>
                  </p>
                  {b.specialRequests && (
                    <p className="text-xs text-neutral-600 italic">
                      Note: &ldquo;{b.specialRequests}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {b.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busyBookingId === b._id}
                        onClick={() => handleBookingTransition(b._id, 'confirmed')}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                      >
                        <FiCheck className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyBookingId === b._id}
                        onClick={() => handleBookingTransition(b._id, 'cancelled')}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold disabled:opacity-50"
                      >
                        <FiX className="w-3.5 h-3.5" /> Decline
                      </button>
                    </>
                  )}
                  {b.status === 'confirmed' && (
                    <>
                      <button
                        type="button"
                        disabled={busyBookingId === b._id}
                        onClick={() => handleBookingTransition(b._id, 'completed')}
                        className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold disabled:opacity-50"
                      >
                        Mark completed
                      </button>
                      <button
                        type="button"
                        disabled={busyBookingId === b._id}
                        onClick={() => handleBookingTransition(b._id, 'cancelled')}
                        className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : properties.length === 0 ? (
        <div className="text-center py-14 border border-dashed border-neutral-300 rounded-2xl space-y-3">
          <p className="text-sm text-neutral-600">You haven&apos;t published any properties yet.</p>
          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setModalOpen(true);
            }}
            className="px-5 py-2.5 rounded-xl bg-brand-500 text-white text-sm font-semibold"
          >
            Create your first listing
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((prop) => (
            <div
              key={prop._id}
              className="rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-sm flex flex-col"
            >
              <Link to={`/properties/${prop._id}`} className="aspect-[16/10] bg-neutral-100 block">
                <img
                  src={getImageUrl(prop.images?.[0]?.url)}
                  alt={prop.title}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-500">
                      {prop.location?.city}, {prop.location?.country}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-semibold">
                      <FaStar className="w-3 h-3 text-amber-400" />
                      {prop.reviewCount > 0 ? prop.ratingAverage.toFixed(1) : 'New'}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-neutral-900 truncate mt-0.5">
                    {prop.title}
                  </h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    {formatCurrency(prop.pricePerNight)}/night · {prop.bookingsCount} bookings ·{' '}
                    <span className="font-semibold text-emerald-700">
                      {formatCurrency(prop.revenue)} earned
                    </span>
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProperty(prop);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-800"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={deletingPropertyId === prop._id}
                    onClick={() => handleDeleteListing(prop._id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold disabled:opacity-50"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />{' '}
                    {deletingPropertyId === prop._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ListingFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProperty(null);
        }}
        initialData={editingProperty}
        onSubmit={handleSaveListing}
      />
    </div>
  );
}
