import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import {
  FiSearch,
  FiMenu,
  FiUser,
  FiHeart,
  FiCalendar,
  FiHome,
  FiLogOut,
  FiBriefcase,
} from 'react-icons/fi';
import { FaAirbnb } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials, toIsoDateParam } from '../utils/formatters';

export default function Navbar({ onSearchSubmit }) {
  const { user, isAuthenticated, isHost, logout, becomeHost, wishlistIds } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [locationQuery, setLocationQuery] = useState('');
  const [dateRange, setDateRange] = useState([null, null]);
  const [startDate, endDate] = dateRange;
  const [guests, setGuests] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (locationQuery.trim()) params.set('search', locationQuery.trim());
    if (startDate && !endDate) {
      showToast('Please select a check-out date as well.', 'info');
      return;
    }
    if (startDate && endDate) {
      const checkInIso = toIsoDateParam(startDate);
      const checkOutIso = toIsoDateParam(endDate);
      if (checkInIso === checkOutIso) {
        showToast('Check-out date must be at least 1 night after check-in.', 'info');
        return;
      }
      params.set('checkIn', checkInIso);
      params.set('checkOut', checkOutIso);
    }
    if (guests > 1) params.set('guests', String(guests));

    setShowMobileSearch(false);
    if (onSearchSubmit) {
      onSearchSubmit(params);
    } else {
      navigate(`/explore?${params.toString()}`);
    }
  };

  const handleHostAction = async () => {
    setMenuOpen(false);
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!isHost) {
      try {
        await becomeHost();
        showToast('Host mode enabled! Welcome to your Host Dashboard.');
      } catch (err) {
        showToast(err.friendlyMessage || 'Could not switch to host mode', 'error');
        return;
      }
    }
    navigate('/host/dashboard');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-20 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 text-brand-500 font-extrabold text-xl tracking-tight shrink-0"
          >
            <FaAirbnb className="w-8 h-8" />
            <span className="hidden sm:inline">stayscape</span>
          </Link>

          {/* Desktop Pill Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex items-center bg-white border border-neutral-300 rounded-full shadow-sm hover:shadow-md transition pl-4 pr-1.5 py-1.5 max-w-2xl w-full"
          >
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Where to? (e.g. Malibu, Kyoto)"
              className="w-44 lg:w-52 text-sm font-medium text-neutral-800 placeholder-neutral-400 focus:outline-none bg-transparent"
            />
            <span className="h-6 w-px bg-neutral-200 mx-2" />
            <div className="flex-1 min-w-[155px]">
              <DatePicker
                selectsRange
                startDate={startDate}
                endDate={endDate}
                onChange={(update) => setDateRange(update)}
                minDate={new Date()}
                placeholderText="Check in – Check out"
                className="w-full text-sm font-medium text-neutral-700 placeholder-neutral-400 focus:outline-none bg-transparent cursor-pointer"
                dateFormat="MMM d"
                isClearable
              />
            </div>
            <span className="h-6 w-px bg-neutral-200 mx-2" />
            <div className="flex items-center gap-1.5 mr-2">
              <label htmlFor="nav-guests" className="text-xs text-neutral-500 font-medium">
                Guests
              </label>
              <select
                id="nav-guests"
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="text-sm font-semibold text-neutral-800 focus:outline-none bg-transparent cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                  <option key={num} value={num}>
                    {num}+
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="bg-brand-500 hover:bg-brand-600 text-white p-2.5 rounded-full transition flex items-center justify-center shrink-0"
              aria-label="Search stays"
            >
              <FiSearch className="w-4 h-4" />
            </button>
          </form>

          {/* Mobile Compact Search Trigger */}
          <button
            type="button"
            onClick={() => setShowMobileSearch((v) => !v)}
            className="md:hidden flex-1 flex items-center gap-2.5 px-4 py-2.5 rounded-full border border-neutral-300 shadow-sm text-left"
          >
            <FiSearch className="w-4 h-4 text-neutral-700 shrink-0" />
            <div className="truncate">
              <p className="text-xs font-semibold text-neutral-900 truncate">
                {locationQuery || 'Anywhere'}
              </p>
              <p className="text-[11px] text-neutral-500 truncate">
                Any week · {guests} {guests === 1 ? 'guest' : 'guests'}
              </p>
            </div>
          </button>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleHostAction}
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold text-neutral-800 hover:bg-neutral-100 transition"
            >
              {isHost ? 'Host Dashboard' : 'StayScape your home'}
            </button>

            <Link
              to="/explore"
              className="hidden sm:inline-flex px-3 py-2 rounded-full text-sm font-medium text-neutral-700 hover:bg-neutral-100 transition"
            >
              Explore
            </Link>

            {/* User Dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 border border-neutral-300 rounded-full py-1.5 pl-3 pr-2 hover:shadow-md transition bg-white"
                aria-label="Account menu"
                aria-expanded={menuOpen}
              >
                <FiMenu className="w-4 h-4 text-neutral-700" />
                {isAuthenticated && user?.avatar && !avatarFailed ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    onError={() => setAvatarFailed(true)}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-neutral-700 text-white text-xs font-bold flex items-center justify-center">
                    {isAuthenticated ? getInitials(user?.name) : <FiUser className="w-4 h-4" />}
                  </div>
                )}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-60 bg-white rounded-2xl shadow-floating border border-neutral-200 py-2 z-50">
                  {isAuthenticated ? (
                    <>
                      <div className="px-4 py-2.5 border-b border-neutral-100">
                        <p className="text-sm font-semibold text-neutral-900 truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-neutral-500 truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/trips"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 font-medium"
                      >
                        <FiCalendar className="w-4 h-4" /> My Trips
                      </Link>
                      <Link
                        to="/wishlist"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center justify-between px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 font-medium"
                      >
                        <span className="flex items-center gap-3">
                          <FiHeart className="w-4 h-4" /> Wishlist
                        </span>
                        {wishlistIds.size > 0 && (
                          <span className="text-xs bg-brand-50 text-brand-600 font-semibold px-2 py-0.5 rounded-full">
                            {wishlistIds.size}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 font-medium"
                      >
                        <FiUser className="w-4 h-4" /> Profile
                      </Link>
                      <button
                        type="button"
                        onClick={handleHostAction}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 font-medium text-left"
                      >
                        {isHost ? (
                          <>
                            <FiBriefcase className="w-4 h-4" /> Host Dashboard
                          </>
                        ) : (
                          <>
                            <FiHome className="w-4 h-4" /> Become a Host
                          </>
                        )}
                      </button>
                      <div className="my-1 border-t border-neutral-100" />
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setMenuOpen(false);
                          showToast('Signed out successfully');
                          navigate('/');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 font-medium text-left"
                      >
                        <FiLogOut className="w-4 h-4" /> Log out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
                      >
                        Log in
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                      >
                        Sign up
                      </Link>
                      <div className="my-1 border-t border-neutral-100" />
                      <Link
                        to="/explore"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                      >
                        Browse all stays
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Expanded Search Panel */}
        {showMobileSearch && (
          <form
            onSubmit={handleSearch}
            className="md:hidden pb-4 pt-2 space-y-3 border-t border-neutral-100"
          >
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Search destination, city, or title"
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <DatePicker
                selectsRange
                startDate={startDate}
                endDate={endDate}
                onChange={(update) => setDateRange(update)}
                minDate={new Date()}
                placeholderText="Select dates"
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none"
                dateFormat="MMM d"
              />
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                  <option key={num} value={num}>
                    {num}+ guests
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-500 text-white text-sm font-semibold hover:bg-brand-600 transition"
            >
              Search stays
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
