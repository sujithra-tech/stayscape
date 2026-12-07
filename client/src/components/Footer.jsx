import { Link } from 'react-router-dom';
import { FaAirbnb } from 'react-icons/fa';

export default function Footer() {
  return (
    <footer className="bg-neutral-50 border-t border-neutral-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-neutral-200">
          <div>
            <div className="flex items-center gap-2 text-brand-500 font-extrabold text-lg mb-3">
              <FaAirbnb className="w-6 h-6" />
              <span>stayscape</span>
            </div>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Curated homes, villas, cabins, and boutique stays across iconic destinations worldwide.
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
