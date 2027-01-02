import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="bg-blush/25 border-t border-rose-gold/25 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-neutral-200">
          <div>
            <div className="mb-3"><BrandLogo compact /></div>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Discover. Escape. Stay. Find thoughtful places for the stories you bring home.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-neutral-900 mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/explore?category=Beachfront" className="hover:text-neutral-900">
                  Beachfront villas
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Cabins" className="hover:text-neutral-900">
                  Mountain cabins
                </Link>
              </li>
              <li>
                <Link to="/explore?category=City" className="hover:text-neutral-900">
                  City sky lofts
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Luxury" className="hover:text-neutral-900">
                  Luxury retreats
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-neutral-900 mb-3">Hosting</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/host/dashboard" className="hover:text-neutral-900">
                  Host dashboard
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-neutral-900">
                  Become a host
                </Link>
              </li>
              <li>
                <Link to="/trips" className="hover:text-neutral-900">
                  Booking protection
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-neutral-900 mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/wishlist" className="hover:text-neutral-900">
                  Saved wishlist
                </Link>
              </li>
              <li>
                <Link to="/trips" className="hover:text-neutral-900">
                  Trip history
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-neutral-900">
                  Profile settings
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} StayScape Full-Stack Platform. Built with MERN Stack.</p>
          <p>Privacy · Terms · Sitemap</p>
        </div>
      </div>
    </footer>
  );
}
