import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiMap, FiGrid, FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import { propertyApi } from '../services/api';
import CategoryBar from '../components/CategoryBar';
import PropertyCard from '../components/PropertyCard';
import FilterModal from '../components/FilterModal';
import PropertyMap from '../components/PropertyMap';

const DEFAULT_FILTERS = {
  minPrice: '',
  maxPrice: '',
  guests: '',
  bedrooms: '',
  propertyType: 'All',
  amenities: [],
  sort: 'newest',
};

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [showMap, setShowMap] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const selectedCategory = searchParams.get('category') || 'All';
  const searchQuery = searchParams.get('search') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const page = Number(searchParams.get('page') || 1);

  const currentFilters = useMemo(
    () => ({
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      guests: searchParams.get('guests') || '',
      bedrooms: searchParams.get('bedrooms') || '',
      propertyType: searchParams.get('propertyType') || 'All',
      amenities: searchParams.get('amenities')
        ? searchParams.get('amenities').split(',').filter(Boolean)
        : [],
      sort: searchParams.get('sort') || 'newest',
    }),
    [searchParams]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (currentFilters.minPrice || currentFilters.maxPrice) count++;
    if (currentFilters.guests) count++;
    if (currentFilters.bedrooms) count++;
    if (currentFilters.propertyType !== 'All') count++;
    if (currentFilters.amenities.length > 0) count++;
    return count;
  }, [currentFilters]);

  useEffect(() => {
    let active = true;
    async function fetchListings() {
      setLoading(true);
      setError('');
      try {
        const params = { page, limit: 12, sort: currentFilters.sort };
        if (selectedCategory !== 'All') params.category = selectedCategory;
        if (searchQuery) params.search = searchQuery;
        if (checkIn && checkOut) {
          params.checkIn = checkIn;
          params.checkOut = checkOut;
        }
        if (currentFilters.minPrice) params.minPrice = currentFilters.minPrice;
        if (currentFilters.maxPrice) params.maxPrice = currentFilters.maxPrice;
        if (currentFilters.guests) params.guests = currentFilters.guests;
        if (currentFilters.bedrooms) params.bedrooms = currentFilters.bedrooms;
        if (currentFilters.propertyType !== 'All')
          params.propertyType = currentFilters.propertyType;
        if (currentFilters.amenities.length > 0)
          params.amenities = currentFilters.amenities.join(',');

        const { data } = await propertyApi.getAll(params);
        if (active) {
          setProperties(data.properties || []);
          setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
        }
      } catch (err) {
        if (active) {
          setProperties([]);
          setError(err.friendlyMessage || 'Failed to load stays. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchListings();
    return () => {
      active = false;
    };
  }, [selectedCategory, searchQuery, checkIn, checkOut, page, currentFilters, reloadKey]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === undefined || val === null || val === '' || val === 'All') {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleApplyFilters = (draft) => {
    updateParams({
      minPrice: draft.minPrice,
      maxPrice: draft.maxPrice,
      guests: draft.guests,
      bedrooms: draft.bedrooms,
      propertyType: draft.propertyType,
      amenities: draft.amenities.join(','),
      sort: draft.sort,
    });
  };

  const handleResetFilters = () => {
    setSearchParams({});
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <CategoryBar
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => updateParams({ category: cat })}
        onOpenFilters={() => setFilterOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Top Result Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl font-bold text-neutral-900">
              {loading
                ? 'Searching stays...'
                : `${pagination.total} ${pagination.total === 1 ? 'stay' : 'stays'} found`}
              {searchQuery ? ` in "${searchQuery}"` : ''}
            </h1>
            {(searchQuery || checkIn || activeFilterCount > 0) && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => updateParams({ search: '' })}
                    className="inline-flex items-center gap-1 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 px-3 py-1 rounded-full"
                  >
                    Search: {searchQuery} <FiX className="w-3 h-3" />
                  </button>
                )}
                {checkIn && checkOut && (
                  <button
                    type="button"
                    onClick={() => updateParams({ checkIn: '', checkOut: '' })}
                    className="inline-flex items-center gap-1 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 px-3 py-1 rounded-full"
                  >
                    Dates: {checkIn} → {checkOut} <FiX className="w-3 h-3" />
                  </button>
                )}
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs font-semibold text-brand-500 hover:underline ml-1"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={currentFilters.sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-neutral-300 text-sm font-medium bg-white"
              aria-label="Sort listings"
            >
              <option value="newest">Sort: Newest</option>
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>

            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition"
            >
              {showMap ? (
                <>
                  <FiGrid className="w-4 h-4" /> Hide Map
                </>
              ) : (
                <>
                  <FiMap className="w-4 h-4" /> Show Map
                </>
              )}
            </button>
          </div>
        </div>

        {/* Listings + Interactive Map Split Layout */}
        <div className={showMap ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : ''}>
          <div className={showMap ? 'lg:col-span-7' : ''}>
            {loading ? (
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  showMap ? 'xl:grid-cols-2' : 'lg:grid-cols-4'
                } gap-6`}
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="animate-pulse space-y-3">
                    <div className="aspect-[4/3] rounded-2xl bg-neutral-200" />
                    <div className="h-4 bg-neutral-200 rounded w-3/4" />
                    <div className="h-3 bg-neutral-200 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-16 border border-rose-200 bg-rose-50/60 rounded-2xl px-4">
                <p className="text-base font-semibold text-rose-800 mb-2">{error}</p>
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
                >
                  Retry search
                </button>
              </div>
            ) : properties.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-neutral-300 rounded-2xl">
                <p className="text-base font-semibold text-neutral-800 mb-2">
                  No matching stays found
                </p>
                <p className="text-sm text-neutral-500 mb-4">
                  Try widening your price range, changing dates, or clearing filters.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <>
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 ${
                    showMap ? 'xl:grid-cols-2' : 'lg:grid-cols-4'
                  } gap-6`}
                >
                  {properties.map((prop) => (
                    <PropertyCard key={prop._id} property={prop} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => goToPage(page - 1)}
                      className="p-2.5 rounded-full border border-neutral-300 disabled:opacity-40 hover:bg-neutral-100 transition"
                      aria-label="Previous page"
                    >
                      <FiChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-semibold text-neutral-700">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => goToPage(page + 1)}
                      className="p-2.5 rounded-full border border-neutral-300 disabled:opacity-40 hover:bg-neutral-100 transition"
                      aria-label="Next page"
                    >
                      <FiChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {showMap && (
            <div className="lg:col-span-5 lg:sticky lg:top-36">
              <PropertyMap
                properties={properties}
                heightClass="h-[380px] lg:h-[calc(100vh-11rem)]"
              />
            </div>
          )}
        </div>
      </div>

      <FilterModal
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={currentFilters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />
    </div>
  );
}
