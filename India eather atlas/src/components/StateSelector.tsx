import {Check, ChevronDown, MapPin, Search, X} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  INDIAN_REGIONS,
  IndianRegion,
  RegionGroup,
} from '../data/indianStates';

interface StateSelectorProps {
  selectedId: string;
  onSelect: (regionId: string) => void;
}

const REGION_FILTERS: Array<'All' | RegionGroup> = [
  'All',
  'North',
  'South',
  'West',
  'Central',
  'East',
  'Northeast',
  'Islands',
];

export function StateSelector({selectedId, onSelect}: StateSelectorProps) {
  const [query, setQuery] = useState('');
  const [activeRegionGroup, setActiveRegionGroup] = useState<'All' | RegionGroup>('All');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedRegion = useMemo(
    () => INDIAN_REGIONS.find((r) => r.id === selectedId) ?? INDIAN_REGIONS[0],
    [selectedId]
  );

  const filteredRegions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDIAN_REGIONS.filter((item) => {
      const matchesGroup =
        activeRegionGroup === 'All' || item.region === activeRegionGroup;
      if (!matchesGroup) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.capital.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    });
  }, [query, activeRegionGroup]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, activeRegionGroup]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleChoose = (region: IndianRegion) => {
    onSelect(region.id);
    setDropdownOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setDropdownOpen(true);
      return;
    }
    if (event.key === 'Escape') {
      setDropdownOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        filteredRegions.length === 0 ? 0 : (prev + 1) % filteredRegions.length
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        filteredRegions.length === 0
          ? 0
          : (prev - 1 + filteredRegions.length) % filteredRegions.length
      );
    } else if (event.key === 'Enter' && dropdownOpen && filteredRegions[highlightedIndex]) {
      event.preventDefault();
      handleChoose(filteredRegions[highlightedIndex]);
    }
  };

  return (
    <aside
      id="state-selector"
      aria-label="Indian states and union territories selector"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-slate-900">
          States &amp; Union Territories
        </h2>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {filteredRegions.length} / {INDIAN_REGIONS.length}
        </span>
      </div>

      {/* Searchable Dropdown Trigger + Input */}
      <div ref={containerRef} className="relative">
        <label htmlFor="state-search-input" className="sr-only">
          Search Indian state, union territory, or capital
        </label>
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="state-search-input"
            type="text"
            role="combobox"
            aria-expanded={dropdownOpen}
            aria-controls="state-dropdown-listbox"
            aria-autocomplete="list"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={`Search state or capital (${selectedRegion.name})`}
            className="w-full h-11 pl-9 pr-16 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-colors"
          />
          <div className="absolute right-1.5 flex items-center gap-0.5">
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-label={dropdownOpen ? 'Close state dropdown' : 'Open state dropdown'}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Interactive Searchable Dropdown Listbox */}
        {dropdownOpen && (
          <div
            id="state-dropdown-listbox"
            role="listbox"
            aria-label="Matching Indian states and union territories"
            className="absolute z-30 left-0 right-0 mt-1.5 max-h-64 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1"
          >
            {filteredRegions.length === 0 ? (
              <div className="px-3.5 py-4 text-sm text-slate-500 text-center">
                No state or union territory matches "{query}".
              </div>
            ) : (
              filteredRegions.map((region, idx) => {
                const isSelected = region.id === selectedId;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={region.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleChoose(region)}
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm transition-colors ${
                      isSelected
                        ? 'bg-sky-50 text-sky-900 font-medium'
                        : isHighlighted
                          ? 'bg-slate-50 text-slate-900'
                          : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{region.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {region.capital} · {region.type}
                      </div>
                    </div>
                    {isSelected && (
                      <Check
                        className="w-4 h-4 text-sky-600 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Regional Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter by region of India"
        className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg"
      >
        {REGION_FILTERS.map((group) => {
          const active = activeRegionGroup === group;
          return (
            <button
              key={group}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveRegionGroup(group)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {group}
            </button>
          );
        })}
      </div>

      {/* Direct Browseable List */}
      <div className="border-t border-slate-100 pt-2">
        <div className="max-h-[340px] lg:max-h-[420px] overflow-y-auto divide-y divide-slate-100 pr-1">
          {filteredRegions.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No matching regions found.
            </div>
          ) : (
            filteredRegions.map((region) => {
              const isSelected = region.id === selectedId;
              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => handleChoose(region)}
                  className={`w-full text-left py-2.5 px-3 rounded-lg flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    isSelected
                      ? 'bg-sky-50 text-sky-950'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {isSelected && (
                        <MapPin
                          className="w-3.5 h-3.5 text-sky-600 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`text-sm truncate ${
                          isSelected ? 'font-semibold text-sky-950' : 'font-medium'
                        }`}
                      >
                        {region.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {region.capital} · {region.region}
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                    {region.latitude.toFixed(1)}°N
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
