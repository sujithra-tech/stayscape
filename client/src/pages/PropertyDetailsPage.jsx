import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FaStar, FaHeart } from 'react-icons/fa';
import {
  FiHeart,
  FiMapPin,
  FiUsers,
  FiHome,
  FiCheck,
  FiShield,
  FiX,
} from 'react-icons/fi';
import { propertyApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BookingWidget from '../components/BookingWidget';
import PropertyMap from '../components/PropertyMap';
import ReviewSection from '../components/ReviewSection';
import {
  FALLBACK_PROPERTY_IMAGE,
  getImageUrl,
  getInitials,
} from '../utils/formatters';

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxImg, setLightboxImg] = useState(null);
  const [hostAvatarFailed, setHostAvatarFailed] = useState(false);

  const loadProperty = useCallback(async () => {
    setError('');
    try {
      const { data } = await propertyApi.getById(id);
      setProperty(data.property);
      setHostAvatarFailed(false);
    } catch (err) {
      setProperty(null);
      if (err.statusCode !== 404) {
        setError(err.friendlyMessage || 'Could not load property details.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadProperty();
  }, [loadProperty]);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      showToast('Log in to save properties to your wishlist.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }
    try {
      const saved = await toggleWishlist(property._id);
      showToast(saved ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update wishlist', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse space-y-6">
        <div className="h-8 bg-neutral-200 rounded w-1/2" />
        <div className="h-96 bg-neutral-200 rounded-3xl" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-neutral-900">
          {error ? 'Unable to load property' : 'Property not found'}
        </h1>
        {error && <p className="text-sm text-neutral-600">{error}</p>}
        <div className="flex items-center justify-center gap-3">
          {error && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadProperty();
              }}
              className="px-6 py-2.5 rounded-xl bg-brand-500 text-white text-sm font-semibold"
            >
              Try again
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="px-6 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
          >
            Back to explore
          </button>
        </div>
      </div>
    );
  }

  const images = property.images?.length
    ? property.images
    : [{ url: FALLBACK_PROPERTY_IMAGE }];
  const isSaved = wishlistIds.has(property._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            {property.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-neutral-700">
            <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
              <FaStar className="w-3.5 h-3.5" />
              {property.reviewCount > 0
                ? `${property.ratingAverage.toFixed(1)} (${property.reviewCount} reviews)`
                : 'New listing'}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-medium underline">
              <FiMapPin className="w-4 h-4" />
              {property.location?.city}, {property.location?.country}
            </span>
            <span>·</span>
            <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-xs font-semibold">
              {property.category}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-sm font-semibold self-start"
        >
          {isSaved ? (
            <>
              <FaHeart className="w-4 h-4 text-brand-500" /> Saved
            </>
          ) : (
            <>
              <FiHeart className="w-4 h-4" /> Save
            </>
          )}
        </button>
      </div>

      {/* Photo Gallery */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 rounded-3xl overflow-hidden mb-10">
        <button
          type="button"
          onClick={() => setLightboxImg(getImageUrl(images[0]?.url))}
          className="md:col-span-2 md:row-span-2 aspect-[4/3] md:aspect-auto md:h-[420px] overflow-hidden bg-neutral-100"
        >
          <img
            src={getImageUrl(images[0]?.url)}
            alt={property.title}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
            }}
            className="w-full h-full object-cover hover:scale-105 transition duration-500"
          />
        </button>
        {images.slice(1, 5).map((img, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setLightboxImg(getImageUrl(img.url))}
            className="hidden md:block h-[205px] overflow-hidden bg-neutral-100"
          >
            <img
              src={getImageUrl(img.url)}
              alt={img.caption || property.title}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
              }}
              className="w-full h-full object-cover hover:scale-105 transition duration-500"
            />
          </button>
        ))}
      </div>

      {/* Main Content + Sticky Booking Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Host & Quick Specs */}
          <div className="flex items-center justify-between pb-6 border-b border-neutral-200">
            <div>
              <h2 className="text-xl font-bold text-neutral-900">
                {property.propertyType} hosted by {property.host?.name || 'StayScape Host'}
              </h2>
              <p className="text-sm text-neutral-600 mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <FiUsers className="w-4 h-4" /> {property.maxGuests} guests
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <FiHome className="w-4 h-4" /> {property.bedrooms} bedrooms
                </span>
                <span>·</span>
                <span>{property.beds} beds</span>
                <span>·</span>
                <span>{property.bathrooms} baths</span>
              </p>
            </div>
            {property.host?.avatar && !hostAvatarFailed ? (
              <img
                src={property.host.avatar}
                alt={property.host.name}
                onError={() => setHostAvatarFailed(true)}
                className="w-14 h-14 rounded-full object-cover border border-neutral-200"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-neutral-900 text-white font-bold flex items-center justify-center">
                {getInitials(property.host?.name)}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="pb-6 border-b border-neutral-200 space-y-3">
            <h3 className="text-lg font-bold text-neutral-900">About this space</h3>
            <p className="text-neutral-700 leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
            {property.host?.bio && (
              <p className="text-sm text-neutral-500 pt-2">
                <span className="font-semibold text-neutral-700">Host note:</span>{' '}
                {property.host.bio}
              </p>
            )}
          </div>

          {/* Amenities */}
          <div className="pb-6 border-b border-neutral-200">
            <h3 className="text-lg font-bold text-neutral-900 mb-4">What this place offers</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(property.amenities || []).map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2.5 text-sm text-neutral-800 bg-neutral-50 px-3.5 py-2.5 rounded-xl border border-neutral-100"
                >
                  <FiCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* House Rules */}
          {property.houseRules?.length > 0 && (
            <div className="pb-6 border-b border-neutral-200">
              <h3 className="text-lg font-bold text-neutral-900 mb-3">House rules</h3>
              <ul className="space-y-2">
                {property.houseRules.map((rule, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2.5 text-sm text-neutral-700"
                  >
                    <FiShield className="w-4 h-4 text-neutral-500 shrink-0" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Location Map */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-neutral-900">Where you&apos;ll be</h3>
            <p className="text-sm text-neutral-600">
              {property.location?.address}, {property.location?.city},{' '}
              {property.location?.country}
            </p>
            <PropertyMap
              heightClass="h-80"
              singlePin={{
                lat: property.location?.coordinates?.lat,
                lng: property.location?.coordinates?.lng,
                label: `${property.location?.city}, ${property.location?.country}`,
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-5">
          <BookingWidget property={property} />
        </div>
      </div>

      {/* Reviews */}
      <div className="mt-10">
        <ReviewSection propertyId={property._id} onReviewSubmitted={loadProperty} />
      </div>

      {/* Lightbox Modal */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-5 right-5 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25"
            aria-label="Close image preview"
          >
            <FiX className="w-6 h-6" />
          </button>
          <img
            src={lightboxImg}
            alt="Property enlarged view"
            className="max-h-[88vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
