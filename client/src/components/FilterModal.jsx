import { useEffect, useState } from 'react';
import { FiX } from 'react-icons/fi';

const PROPERTY_TYPES = [
  'All',
  'Apartment',
  'House',
  'Villa',
  'Cabin',
  'Loft',
  'Cottage',
  'Resort',
  'Treehouse',
  'Tiny Home',
];

const AMENITY_OPTIONS = [
  'WiFi',
  'Kitchen',
  'Pool',
  'Air Conditioning',
  'Free Parking',
  'Workspace',
  'TV',
  'Washer',
  'Pet Friendly',
  'Gym',
  'Hot Tub',
  'Fireplace',
];

export default function FilterModal({ isOpen, onClose, filters, onApply, onReset }) {
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    if (isOpen) {
      setDraft(filters);
    }
  }, [isOpen, filters]);

  if (!isOpen) return null;

  const toggleAmenity = (amenity) => {
    const exists = draft.amenities.includes(amenity);
    setDraft({
      ...draft,
      amenities: exists
        ? draft.amenities.filter((a) => a !== amenity)
        : [...draft.amenities, amenity],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-floating overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-neutral-100 transition"
            aria-label="Close filters"
          >
            <FiX className="w-5 h-5" />
          </button>
          <h2 className="font-bold text-base text-neutral-900">Filters &amp; Sorting</h2>
          <div className="w-9" />
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-7">
          {/* Price Range */}
          <div>
            <h3 className="font-semibold text-base text-neutral-900 mb-3">
              Price range (per night)
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1">
                  Min price ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.minPrice}
                  onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
                  placeholder="e.g. 100"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1">
                  Max price ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.maxPrice}
                  onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
                  placeholder="e.g. 500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
                />
              </div>
            </div>
          </div>

          {/* Guests & Bedrooms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-neutral-100">
            <div>
              <label className="block font-semibold text-sm text-neutral-900 mb-2">
                Minimum guests
              </label>
              <select
                value={draft.guests}
                onChange={(e) => setDraft({ ...draft, guests: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white"
              >
                <option value="">Any</option>
                {[1, 2, 3, 4, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}+ guests
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-sm text-neutral-900 mb-2">
                Minimum bedrooms
              </label>
              <select
                value={draft.bedrooms}
                onChange={(e) => setDraft({ ...draft, bedrooms: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white"
              >
                <option value="">Any</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}+ bedrooms
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Property Type */}
          <div className="pt-5 border-t border-neutral-100">
            <h3 className="font-semibold text-base text-neutral-900 mb-3">Property type</h3>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map((type) => {
                const active = draft.propertyType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDraft({ ...draft, propertyType: type })}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition ${
                      active
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Amenities */}
          <div className="pt-5 border-t border-neutral-100">
            <h3 className="font-semibold text-base text-neutral-900 mb-3">Amenities</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {AMENITY_OPTIONS.map((amenity) => {
                const checked = draft.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`px-3.5 py-2.5 rounded-xl border text-sm font-medium text-left transition ${
                      checked
                        ? 'border-neutral-900 bg-neutral-900/5 text-neutral-900 font-semibold'
                        : 'border-neutral-200 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort By */}
          <div className="pt-5 border-t border-neutral-100">
            <h3 className="font-semibold text-base text-neutral-900 mb-3">Sort results by</h3>
            <select
              value={draft.sort}
              onChange={(e) => setDraft({ ...draft, sort: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white"
            >
              <option value="newest">Newest listings</option>
              <option value="featured">Featured &amp; top rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest rated</option>
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-200 flex items-center justify-between bg-white">
          <button
            type="button"
            onClick={() => {
              onReset();
              onClose();
            }}
            className="text-sm font-semibold underline text-neutral-800 hover:text-neutral-600"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition"
          >
            Show stays
          </button>
        </div>
      </div>
    </div>
  );
}
