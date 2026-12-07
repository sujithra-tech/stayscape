import {
  FiGrid,
  FiSun,
  FiHome,
  FiTrendingUp,
  FiCompass,
  FiAward,
  FiMapPin,
  FiDroplet,
  FiSliders,
} from 'react-icons/fi';
import { FaUmbrellaBeach, FaCampground, FaTree, FaWater } from 'react-icons/fa';

const CATEGORY_ITEMS = [
  { key: 'All', label: 'All stays', icon: FiGrid },
  { key: 'Beachfront', label: 'Beachfront', icon: FaUmbrellaBeach },
  { key: 'Cabins', label: 'Cabins', icon: FaTree },
  { key: 'Trending', label: 'Trending', icon: FiTrendingUp },
  { key: 'Amazing Views', label: 'Amazing views', icon: FiCompass },
  { key: 'Luxury', label: 'Luxury', icon: FiAward },
  { key: 'Countryside', label: 'Countryside', icon: FiHome },
  { key: 'City', label: 'City', icon: FiMapPin },
  { key: 'Lakefront', label: 'Lakefront', icon: FaWater },
  { key: 'Pool', label: 'Amazing pools', icon: FiDroplet },
  { key: 'Camping', label: 'Camping', icon: FaCampground },
];

export default function CategoryBar({
  selectedCategory = 'All',
  onSelectCategory,
  onOpenFilters,
  activeFilterCount = 0,
}) {
  return (
    <div className="bg-white border-b border-neutral-100 sticky top-20 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 py-3">
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar py-1">
          {CATEGORY_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = selectedCategory === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectCategory(item.key)}
                className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-neutral-900 text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800 hover:border-neutral-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>

        {onOpenFilters && (
          <button
            type="button"
            onClick={onOpenFilters}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 hover:border-neutral-900 text-xs font-semibold text-neutral-800 transition shrink-0 bg-white"
          >
            <FiSliders className="w-4 h-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="bg-brand-500 text-white text-[11px] px-1.5 py-0.5 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
