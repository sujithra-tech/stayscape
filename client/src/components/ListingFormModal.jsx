import { useEffect, useState } from 'react';
import { FiX, FiUploadCloud, FiTrash2, FiMapPin } from 'react-icons/fi';
import PropertyMap from './PropertyMap';
import { getImageUrl } from '../utils/formatters';

const CATEGORIES = [
  'Beachfront',
  'Cabins',
  'Trending',
  'Amazing Views',
  'Luxury',
  'Countryside',
  'City',
  'Lakefront',
  'Pool',
  'Camping',
];

const PROPERTY_TYPES = [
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

const AMENITIES = [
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

export default function ListingFormModal({ isOpen, onClose, initialData, onSubmit }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Beachfront',
    propertyType: 'Villa',
    pricePerNight: 180,
    cleaningFee: 40,
    maxGuests: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 1.5,
    address: '',
    city: '',
    country: '',
    lat: 34.0356,
    lng: -118.6894,
    amenities: ['WiFi', 'Kitchen'],
    houseRulesText: 'No smoking indoors\nQuiet hours after 10 PM',
    instantBook: true,
    imageUrlInput: '',
  });
  const [retainedImages, setRetainedImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    if (initialData) {
      setForm({
        title: initialData.title || '',
        description: initialData.description || '',
        category: initialData.category || 'Beachfront',
        propertyType: initialData.propertyType || 'Villa',
        pricePerNight: initialData.pricePerNight || 180,
        cleaningFee: initialData.cleaningFee || 0,
        maxGuests: initialData.maxGuests || 4,
        bedrooms: initialData.bedrooms ?? 1,
        beds: initialData.beds ?? 1,
        bathrooms: initialData.bathrooms ?? 1,
        address: initialData.location?.address || '',
        city: initialData.location?.city || '',
        country: initialData.location?.country || '',
        lat: initialData.location?.coordinates?.lat ?? 34.0356,
        lng: initialData.location?.coordinates?.lng ?? -118.6894,
        amenities: initialData.amenities || [],
        houseRulesText: (initialData.houseRules || []).join('\n'),
        instantBook: initialData.instantBook !== false,
        imageUrlInput: '',
      });
      setRetainedImages(initialData.images || []);
      setFiles([]);
    } else {
      setForm({
        title: '',
        description: '',
        category: 'Beachfront',
        propertyType: 'Villa',
        pricePerNight: 180,
        cleaningFee: 40,
        maxGuests: 4,
        bedrooms: 2,
        beds: 2,
        bathrooms: 1.5,
        address: '',
        city: '',
        country: '',
        lat: 34.0356,
        lng: -118.6894,
        amenities: ['WiFi', 'Kitchen'],
        houseRulesText: 'No smoking indoors\nQuiet hours after 10 PM',
        instantBook: true,
        imageUrlInput: '',
      });
      setRetainedImages([]);
      setFiles([]);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const toggleAmenity = (item) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(item)
        ? prev.amenities.filter((a) => a !== item)
        : [...prev.amenities, item],
    }));
  };

  const handleFileChange = (e) => {
    setFormError('');
    const selected = Array.from(e.target.files || []);
    const allowed = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']);

    if (selected.length > 8) {
      setFormError('You can upload at most 8 images at once.');
      return;
    }
    for (const file of selected) {
      if (!allowed.has(file.type)) {
        setFormError(`Unsupported file type (${file.name}). Use JPEG, PNG, WEBP, or AVIF.`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFormError(`File "${file.name}" exceeds the 5MB limit.`);
        return;
      }
    }
    setFiles(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const urls = form.imageUrlInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (retainedImages.length === 0 && files.length === 0 && urls.length === 0) {
      setFormError('Please upload at least one photo or provide an image URL.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('propertyType', form.propertyType);
      fd.append('pricePerNight', String(form.pricePerNight));
      fd.append('cleaningFee', String(form.cleaningFee));
      fd.append('maxGuests', String(form.maxGuests));
      fd.append('bedrooms', String(form.bedrooms));
      fd.append('beds', String(form.beds));
      fd.append('bathrooms', String(form.bathrooms));
      fd.append('instantBook', String(form.instantBook));
      fd.append(
        'location',
        JSON.stringify({
          address: form.address,
          city: form.city,
          country: form.country,
          coordinates: { lat: Number(form.lat), lng: Number(form.lng) },
        })
      );
      fd.append('amenities', JSON.stringify(form.amenities));
      fd.append(
        'houseRules',
        JSON.stringify(
          form.houseRulesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );

      if (initialData) {
        fd.append('retainedImages', JSON.stringify(retainedImages));
      }

      if (urls.length > 0) {
        fd.append('imageUrls', JSON.stringify(urls));
      }

      for (const file of files) {
        fd.append('images', file);
      }

      await onSubmit(fd);
      onClose();
    } catch (err) {
      setFormError(err?.friendlyMessage || 'Failed to save listing. Please check your inputs.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-floating overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900">
            {initialData ? 'Edit Property Listing' : 'Create New Listing'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-neutral-100 transition"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Listing title
              </label>
              <input
                required
                minLength={5}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Sunlit Cliffside Villa with Ocean Views"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Property type
              </label>
              <select
                value={form.propertyType}
                onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white"
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Description (min 20 characters)
              </label>
              <textarea
                required
                minLength={20}
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the architecture, setting, and what makes this stay special..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
          </div>

          {/* Pricing & Capacity */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-neutral-100">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Price / night ($)
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.pricePerNight}
                onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Cleaning fee ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.cleaningFee}
                onChange={(e) => setForm({ ...form, cleaningFee: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Max guests
              </label>
              <input
                type="number"
                min="1"
                max="30"
                required
                value={form.maxGuests}
                onChange={(e) => setForm({ ...form, maxGuests: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Bedrooms
              </label>
              <input
                type="number"
                min="0"
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Beds</label>
              <input
                type="number"
                min="1"
                value={form.beds}
                onChange={(e) => setForm({ ...form, beds: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Bathrooms
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={form.bathrooms}
                onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
          </div>

          {/* Location & Interactive Map Pin */}
          <div className="pt-4 border-t border-neutral-100 space-y-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
              <FiMapPin className="w-4 h-4 text-brand-500" /> Location &amp; Map Coordinates
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                placeholder="Street address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
              <input
                required
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
              <input
                required
                placeholder="Country"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                  Latitude (click map below to pin)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                  Longitude
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                />
              </div>
            </div>
            <PropertyMap
              heightClass="h-48"
              singlePin={{ lat: Number(form.lat) || 0, lng: Number(form.lng) || 0 }}
              onSelectCoordinates={({ lat, lng }) => setForm((f) => ({ ...f, lat, lng }))}
            />
          </div>

          {/* Amenities */}
          <div className="pt-4 border-t border-neutral-100">
            <label className="block text-sm font-bold text-neutral-900 mb-2">Amenities</label>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const active = form.amenities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      active
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white text-neutral-700 border-neutral-300'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant Book & Rules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-100">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                House rules (one per line)
              </label>
              <textarea
                rows={3}
                value={form.houseRulesText}
                onChange={(e) => setForm({ ...form, houseRulesText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div className="flex items-center gap-3 pt-4">
              <input
                id="instant-book"
                type="checkbox"
                checked={form.instantBook}
                onChange={(e) => setForm({ ...form, instantBook: e.target.checked })}
                className="w-4 h-4 accent-brand-500"
              />
              <label htmlFor="instant-book" className="text-sm font-medium text-neutral-800">
                Enable Instant Book (uncheck to manually approve booking requests)
              </label>
            </div>
          </div>

          {/* Image Uploads & URLs */}
          <div className="pt-4 border-t border-neutral-100 space-y-3">
            <label className="block text-sm font-bold text-neutral-900">Property Photos</label>

            {retainedImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {retainedImages.map((img, idx) => (
                  <div key={idx} className="relative aspect-[4/3] rounded-xl overflow-hidden group">
                    <img
                      src={getImageUrl(img.url)}
                      alt="Property"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRetainedImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition"
                      aria-label="Remove image"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-neutral-300 rounded-2xl p-5 cursor-pointer hover:border-neutral-900 transition bg-neutral-50">
              <FiUploadCloud className="w-7 h-7 text-neutral-500 mb-1.5" />
              <span className="text-sm font-semibold text-neutral-800">
                Upload photos from your device
              </span>
              <span className="text-xs text-neutral-500">
                JPEG, PNG, WEBP up to 5MB each (max 8 files)
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
            </label>

            {files.length > 0 && (
              <p className="text-xs font-medium text-emerald-700">
                {files.length} new image file(s) selected for upload.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Or paste external image URLs (one per line)
              </label>
              <textarea
                rows={2}
                value={form.imageUrlInput}
                onChange={(e) => setForm({ ...form, imageUrlInput: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : initialData ? 'Save changes' : 'Publish listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
