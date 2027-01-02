import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowRight, FiMapPin, FiShield, FiStar } from 'react-icons/fi';
import { propertyApi } from '../services/api';
import CategoryBar from '../components/CategoryBar';
import PropertyCard from '../components/PropertyCard';
import { FALLBACK_PROPERTY_IMAGE, formatCurrency, getImageUrl } from '../utils/formatters';

export default function HomePage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [featured, setFeatured] = useState([]);
  const [properties, setProperties] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [metaRes, featRes] = await Promise.all([
          propertyApi.getMeta(),
          propertyApi.getAll({ featured: 'true', limit: 4 }),
        ]);
        if (active) {
          setDestinations(metaRes.data.popularDestinations || []);
          setFeatured(featRes.data.properties || []);
        }
      } catch {
        // ignore
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadGrid() {
      setLoading(true);
      setError('');
      try {
        const params = { limit: 8, sort: 'newest' };
        if (selectedCategory !== 'All') {
          params.category = selectedCategory;
        }
        const { data } = await propertyApi.getAll(params);
        if (active) {
          setProperties(data.properties || []);
        }
      } catch (err) {
        if (active) {
          setProperties([]);
          setError(err.friendlyMessage || 'Could not load stays from the server.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadGrid();
    return () => {
      active = false;
    };
  }, [selectedCategory, reloadKey]);

  return (
    <div>
      {/* Category Strip */}
      <CategoryBar
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onOpenFilters={() => navigate('/explore')}
      />

      {/* Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
        <div className="relative rounded-[2rem] overflow-hidden bg-cocoa text-white min-h-[360px] sm:min-h-[440px] flex items-end shadow-floating">
          <img
            src="https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1600&q=80"
            alt="Oceanfront luxury villa"
            className="absolute inset-0 w-full h-full object-cover opacity-65 scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-burgundy/90 via-cocoa/45 to-transparent" />
          <div className="relative z-10 p-7 sm:p-12 max-w-2xl space-y-4 sm:space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[.16em] bg-ivory/15 backdrop-blur-md px-3.5 py-2 rounded-full">
              <FiStar className="w-3.5 h-3.5 text-rose-gold" /> Handpicked global stays
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Find a place that feels like a story.
            </h1>
            <p className="text-sm sm:text-base text-neutral-200 max-w-xl">
              Discover architectural villas, cozy mountain cabins, and sunlit city lofts with
              real-time availability and instant booking protection.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm transition shadow-lg"
              >
                Explore all stays <FiArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/host/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/95 hover:bg-white text-neutral-900 font-semibold text-sm transition"
              >
                Become a host
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      {selectedCategory === 'All' && featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-2xl font-bold text-neutral-900">Featured stays</h2>
              <p className="text-sm text-neutral-500">
                Top-rated homes loved by travelers worldwide
              </p>
            </div>
            <Link
              to="/explore?sort=featured"
              className="text-sm font-semibold text-neutral-900 hover:underline flex items-center gap-1"
            >
              View all <FiArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((prop) => (
              <PropertyCard key={prop._id} property={prop} />
            ))}
          </div>
        </section>
      )}

      {/* Main Property Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-2xl font-bold text-neutral-900">
              {selectedCategory === 'All' ? 'Explore stays' : `${selectedCategory} stays`}
            </h2>
            <p className="text-sm text-neutral-500">
              Verified listings ready for your next trip
            </p>
          </div>
          <Link
            to={`/explore${
              selectedCategory !== 'All' ? `?category=${encodeURIComponent(selectedCategory)}` : ''
            }`}
            className="text-sm font-semibold text-neutral-900 hover:underline flex items-center gap-1"
          >
            See more &amp; map <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse space-y-3">
                <div className="aspect-[4/3] rounded-2xl bg-neutral-200" />
                <div className="h-4 bg-neutral-200 rounded w-3/4" />
                <div className="h-3 bg-neutral-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-14 border border-rose-200 bg-rose-50/60 rounded-2xl px-4">
            <p className="text-rose-800 font-semibold mb-2">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="px-5 py-2 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition"
            >
              Try again
            </button>
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-neutral-300 rounded-2xl">
            <p className="text-neutral-700 font-semibold mb-2">
              No properties found in {selectedCategory}.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="text-sm font-semibold text-brand-500 hover:underline"
            >
              Reset category filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {properties.map((prop) => (
              <PropertyCard key={prop._id} property={prop} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Destinations */}
      {destinations.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-neutral-900">Popular destinations</h2>
            <p className="text-sm text-neutral-500">
              Iconic cities and coastlines curated from our active listings
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {destinations.map((dest) => (
              <Link
                key={`${dest.city}-${dest.country}`}
                to={`/explore?search=${encodeURIComponent(dest.city)}`}
                className="group relative aspect-[5/4] rounded-2xl overflow-hidden bg-neutral-200"
              >
                <img
                  src={getImageUrl(dest.image)}
                  alt={dest.city}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                  <p className="font-bold text-base flex items-center gap-1">
                    <FiMapPin className="w-3.5 h-3.5" /> {dest.city}
                  </p>
                  <p className="text-xs text-neutral-200">
                    {dest.country} · avg {formatCurrency(dest.avgPrice)}/night
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Trust & Hosting Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-neutral-900 text-white rounded-3xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <FiShield className="w-4 h-4" /> Protected Hosting &amp; Real-time Conflict Prevention
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Share your space with travelers around the world.
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Manage listings, upload high-resolution photography, track monthly revenue, and
              approve guest reservations from one streamlined host dashboard.
            </p>
          </div>
          <Link
            to="/host/dashboard"
            className="px-7 py-3.5 rounded-full bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm transition shrink-0"
          >
            Open Host Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
