import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PropertyCard from '../components/PropertyCard';

export default function WishlistPage() {
  const { wishlistIds } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await authApi.getWishlist();
      setItems(data.wishlist || []);
    } catch (err) {
      setItems([]);
      setError(err.friendlyMessage || 'Could not load your wishlist.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  // Keep visible cards immediately synchronized when a user unsaves an item
  const visibleItems = useMemo(
    () => items.filter((prop) => wishlistIds.has(prop._id)),
    [items, wishlistIds]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Your Wishlist</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Saved properties ready whenever you are planning your next trip
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse space-y-3">
              <div className="aspect-[4/3] rounded-2xl bg-neutral-200" />
              <div className="h-4 bg-neutral-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 border border-rose-200 bg-rose-50/60 rounded-3xl space-y-4 px-4">
          <p className="text-base font-semibold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={loadWishlist}
            className="px-6 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
          >
            Try again
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-neutral-300 rounded-3xl space-y-4">
          <div className="inline-flex w-14 h-14 rounded-full bg-brand-50 text-brand-500 items-center justify-center">
            <FiHeart className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-neutral-900">No saved stays yet</h2>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Tap the heart icon on any home or villa to build your personal travel shortlist.
          </p>
          <Link
            to="/explore"
            className="inline-block px-6 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
          >
            Explore stays
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleItems.map((prop) => (
            <PropertyCard key={prop._id} property={prop} />
          ))}
        </div>
      )}
    </div>
  );
}
