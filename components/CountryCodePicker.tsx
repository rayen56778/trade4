
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ChevronUpDownIcon } from './icons';

interface Country {
  name: string;
  dial_code: string;
  code: string;
  flag: string;
}

interface CountryCodePickerProps {
  selectedCode: string;
  onSelectCode: (code: string) => void;
}

const CountryItem: React.FC<{country: Country; onSelect: (code: string) => void; isSelected: boolean}> = React.memo(({ country, onSelect, isSelected }) => (
    <li
        onClick={() => onSelect(country.dial_code)}
        className={`flex items-center px-4 py-2 text-sm cursor-pointer ${isSelected ? 'bg-brand-accent/20 text-white' : 'text-brand-text hover:bg-brand-accent/10'}`}
        role="option"
        aria-selected={isSelected}
    >
        <span className="text-lg mr-3">{country.flag}</span>
        <span className="flex-1 font-medium">{country.name}</span>
        <span className="text-brand-text-secondary">{country.dial_code}</span>
    </li>
));

const CountryCodePicker: React.FC<CountryCodePickerProps> = ({ selectedCode, onSelectCode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [countriesList, setCountriesList] = useState<Country[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    import('../data/countries').then(module => {
        setCountriesList(module.countries);
    });
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sortedCountries = useMemo(() => {
    if (countriesList.length === 0) return [];
    return [...countriesList].sort((a, b) => a.name.localeCompare(b.name));
  }, [countriesList]);

  const filteredCountries = useMemo(() => {
    if (!search) return sortedCountries;
    return sortedCountries.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.dial_code.includes(search) ||
      c.code.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, sortedCountries]);

  const selectedCountry = useMemo(() => {
      if (countriesList.length === 0) {
        return { name: "United States", dial_code: "+1", code: "US", flag: "🇺🇸" };
      }
      return countriesList.find(c => c.dial_code === selectedCode) || countriesList.find(c => c.code === 'US');
  }, [selectedCode, countriesList]);
  
  const handleSelect = (code: string) => {
    onSelectCode(code);
    setSearch('');
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center h-full pl-4 pr-2 py-3 text-brand-text focus:outline-none cursor-pointer"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="text-xl mr-2">{selectedCountry?.flag || '🇺🇸'}</span>
        <span className="text-sm font-medium">{selectedCountry?.dial_code || '+1'}</span>
        <ChevronUpDownIcon className="w-4 h-4 text-brand-text-secondary ml-1" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-brand-bg border border-brand-border-light rounded-lg shadow-glass z-20">
          <div className="p-2">
            <input
              type="text"
              placeholder="Search country..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-brand-surface border border-brand-border rounded-md px-3 py-1.5 text-brand-text placeholder-brand-text-secondary focus:outline-none focus:border-brand-accent/70"
            />
          </div>
          <ul className="max-h-60 overflow-y-auto custom-scrollbar" tabIndex={-1} role="listbox">
            {filteredCountries.length > 0 ? (
                filteredCountries.map(c => <CountryItem key={c.code} country={c} onSelect={handleSelect} isSelected={selectedCode === c.dial_code} />)
            ) : (
                <li className="px-4 py-2 text-sm text-brand-text-secondary text-center">No results found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CountryCodePicker;
