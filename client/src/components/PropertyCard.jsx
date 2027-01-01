import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiHeart, FiChevronLeft, FiChevronRight, FiZap } from 'react-icons/fi';
import { FaStar, FaHeart } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  FALLBACK_PROPERTY_IMAGE,
  formatCurrency,
  getImageUrl,
} from '../utils/formatters';

export default function PropertyCard({ property }) {
  const { isAuthenticated, wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [imgIndex, setImgIndex] = useState(0);
  const [savingWish, setSavingWish] = useState(false);

  const images = property.images?.length ? property.images : [{ url: FALLBACK_PROPERTY_IMAGE }];
  const isSaved = wishlistIds.has(property._id);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please log in to save stays to your wishlist.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }
    if (savingWish) return;
    setSavingWish(true);
    try {
      const saved = await toggleWishlist(property._id);
      showToast(saved ? 'Saved to your wishlist' : 'Removed from wishlist', 'info');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update wishlist', 'error');
    } finally {
      setSavingWish(false);
    }
  };

  const prevImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <Link to={`/properties/${property._id}`} className="group block">
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-neutral-100 mb-3">
        <img
          src={getImageUrl(images[imgIndex]?.url)}
          alt={property.title}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
          }}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
        />

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 p-2 rounded-full bg-black/25 hover:bg-black/40 backdrop-blur-sm transition z-10"
        >
          {isSaved ? (
            <FaHeart className="w-4 h-4 text-brand-500" />
          ) : (
            <FiHeart className="w-4 h-4 text-white stroke-[2.2]" />
          )}
        </button>

        {/* Category or Featured pill */}
        {property.isFeatured ? (
          <span className="absolute top-3 left-3 bg-white/95 text-neutral-900 text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
            Guest favorite
          </span>
        ) : (
          <span className="absolute top-3 left-3 bg-white/90 text-neutral-800 text-[11px] font-medium px-2.5 py-1 rounded-full shadow-sm">
            {property.category}
          </span>
        )}

        {/* Carousel arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="opacity-0 group-hover:opacity-100 absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center transition"
            >
              <FiChevronLeft className="w-4 h-4 text-neutral-800" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="opacity-0 group-hover:opacity-100 absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center transition"
            >
              <FiChevronRight className="w-4 h-4 text-neutral-800" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1">
              {images.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === imgIndex ? 'w-3 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-[15px] text-neutral-900 truncate">
            {property.location?.city}, {property.location?.country}
          </h3>
          <div className="flex items-center gap-1 text-sm shrink-0">
            <FaStar className="w-3.5 h-3.5 text-neutral-900" />
            <span className="font-medium text-neutral-900">
              {property.reviewCount > 0 ? property.ratingAverage.toFixed(1) : 'New'}
            </span>
          </div>
        </div>

        <p className="text-sm text-neutral-500 truncate">{property.title}</p>
        <p className="text-xs text-neutral-500">
          {property.maxGuests} guests · {property.bedrooms} bedrooms · {property.propertyType}
        </p>

        <div className="pt-1 flex items-center justify-between">
          <p className="text-[15px]">
            <span className="font-bold text-neutral-900">
              {formatCurrency(property.pricePerNight)}
            </span>{' '}
            <span className="text-neutral-600 text-sm">night</span>
          </p>
          {property.instantBook && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <FiZap className="w-3 h-3" /> Instant
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
