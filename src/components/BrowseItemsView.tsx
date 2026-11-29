import React, { useEffect, useState, useCallback } from 'react';
import { Search, MapPin, RotateCcw, PackageOpen, SlidersHorizontal } from 'lucide-react';
import { type SerializedItem } from '../models/ReTraceModels';
import { api } from '../services/api';
import { ItemVisual, StatusBanner, formatDisplayDate } from './ItemVisual';

interface BrowseItemsViewProps {
  initialQuery?: string;
  initialType?: string;
  initialCategory?: string;
  onSelectItem: (item: SerializedItem) => void;
  refreshKey?: number;
}

export const BrowseItemsView: React.FC<BrowseItemsViewProps> = ({
  initialQuery = '',
  initialType = 'all',
  initialCategory = 'all',
  onSelectItem,
  refreshKey = 0,
}) => {
  const [items, setItems] = useState<SerializedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [category, setCategory] = useState(initialCategory);
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [sort, setSort] = useState('newest');
  const [moreFilters, setMoreFilters] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.browseItems({
        q,
        type,
        category,
        status,
        dateFrom,
        sort,
      });
      setItems(res.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, type, category, status, dateFrom, sort]);

  useEffect(() => {
    setQ(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems, refreshKey]);

  const hasActiveFilter =
    q !== '' ||
    type !== 'all' ||
    category !== 'all' ||
    status !== 'all' ||
    dateFrom !== '';

  const resetFilters = () => {
    setQ('');
    setType('all');
    setCategory('all');
    setStatus('all');
    setDateFrom('');
    setSort('newest');
  };

  return (
    <div className="space-y-5">
      {/* Simple, Immediately Accessible Filter Bar */}
      <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search item name, room, or reference number..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
              {[
                { key: 'all', label: 'All' },
                { key: 'lost', label: 'Lost' },
                { key: 'found', label: 'Found' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setType(tab.key)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    type === tab.key
                      ? 'bg-white dark:bg-[#171516] text-[#69191C] dark:text-[#FCA5A5] shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-[#231F20] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMoreFilters((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                moreFilters
                  ? 'border-[#B91C23] dark:border-[#F87171] bg-[#B91C23]/5 dark:bg-[#B91C23]/15 text-[#69191C] dark:text-[#FCA5A5]'
                  : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Date &amp; Status
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-[#B91C23] dark:text-[#F87171] hover:bg-[#B91C23]/5 dark:hover:bg-[#B91C23]/15 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {moreFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 focus:outline-none focus:border-[#B91C23]"
              >
                <option value="all">Any Status</option>
                <option value="Published">Published</option>
                <option value="Matched">Matched</option>
                <option value="Under Claim">Under Claim</option>
                <option value="Ready for Pickup">Ready for Pickup</option>
                <option value="Recovered">Recovered</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Reported From
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 focus:outline-none focus:border-[#B91C23]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Order
              </label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 focus:outline-none focus:border-[#B91C23]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-300">
        <span className="tabular-nums">
          Showing <strong className="text-[#231F20] dark:text-neutral-100">{items.length}</strong>{' '}
          {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-pulse"
            >
              <div className="h-48 bg-neutral-200 dark:bg-neutral-800" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-1/3 bg-neutral-200 dark:bg-neutral-800 rounded" />
                <div className="h-5 w-4/5 bg-neutral-200 dark:bg-neutral-800 rounded" />
                <div className="h-3 w-2/3 bg-neutral-200 dark:bg-neutral-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-12 text-center space-y-3">
          <PackageOpen className="w-10 h-10 text-neutral-400 dark:text-neutral-500 mx-auto" />
          <h3 className="font-display text-base font-semibold text-[#231F20] dark:text-neutral-100">
            No items match your search
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-300 max-w-md mx-auto">
            Try clearing your filters or searching a different keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            Show All Items
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <article
              key={item.id}
              onClick={() => onSelectItem(item)}
              className="cursor-pointer bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col hover:border-[#B91C23]/50 dark:hover:border-[#F87171]/50 hover:shadow-md dark:hover:shadow-black/40 transition-all"
            >
              <div className="relative h-48 bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <ItemVisual
                  src={item.imageUrl}
                  alt={item.title}
                  category={item.category}
                  className="w-full h-full"
                />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end justify-between px-4 pb-2.5 text-white text-xs">
                  <span className="font-mono-code font-medium">{item.referenceNumber}</span>
                  <span className="font-semibold">
                    {item.itemType === 'lost' ? 'Lost Item' : 'Found Item'}
                  </span>
                </div>
              </div>

              <StatusBanner status={item.status} rightLabel={item.category} />

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="font-display text-base font-semibold text-[#231F20] dark:text-neutral-100 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>

                  <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                    <span className="truncate">{item.location}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {formatDisplayDate(item.dateOccurred)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectItem(item);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#231F20] text-white text-xs font-semibold hover:bg-[#69191C] transition-colors whitespace-nowrap shrink-0"
                  >
                    {item.itemType === 'found' ? 'View & Claim' : 'View Details'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
