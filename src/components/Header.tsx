import React, { useState, useRef, useEffect } from 'react';
import { Search, ShoppingBag, X, Menu } from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
  onNavigate: (sectionId: string) => void;
  activeSection: string;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home', accent: '#4285F4' },
  { id: 'apparel', label: 'Apparel', accent: '#EA4335' },
  { id: 'collections', label: 'Collections', accent: '#FBBC05' },
  { id: 'about', label: 'About', accent: '#34A853' },
];

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onNavigate,
  activeSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mobileSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [mobileSearchOpen]);

  const handleLinkClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-neutral-100">
      <div aria-hidden="true" className="w-full h-[3px] google-ribbon" />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Left: Iconic Google 4-Color Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-[16px] sm:text-[17px] font-bold tracking-[0.12em] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4] focus-visible:ring-offset-4 rounded-sm"
        >
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
          <span className="text-[#111111] ml-1.5 font-semibold">Merch</span>
        </button>

        {/* Center: Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 lg:gap-9 text-[13px] font-medium text-neutral-500"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4] focus-visible:ring-offset-4 rounded-sm ${
                  isActive ? 'text-[#111111]' : 'hover:text-[#111111]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                  style={{ backgroundColor: link.accent }}
                />
              </button>
            );
          })}
        </nav>

        {/* Right: Pill Search & Cart Icon with Badge */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop pill search */}
          <div className="hidden sm:flex items-center relative">
            <Search
              className="w-3.5 h-3.5 text-neutral-400 absolute left-3.5 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  onNavigate('apparel');
                }
                if (e.key === 'Escape') {
                  onSearchChange('');
                }
              }}
              placeholder="Search pieces..."
              aria-label="Search apparel"
              className="w-40 lg:w-52 h-9 pl-9 pr-8 rounded-full bg-neutral-100/80 hover:bg-neutral-100 focus:bg-white border border-transparent focus:border-[#4285F4]/60 focus:ring-2 focus:ring-[#4285F4]/15 text-[13px] text-[#111111] placeholder:text-neutral-400 outline-none transition-all duration-150"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 p-0.5 text-neutral-400 hover:text-[#111111] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile search toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle search"
            className="sm:hidden flex items-center justify-center w-10 h-10 rounded-full text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            {mobileSearchOpen ? (
              <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
          </button>

          {/* Cart icon button with badge */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="relative flex items-center justify-center w-10 h-10 rounded-full text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span
                key={cartCount}
                className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#4285F4] text-white text-[10px] font-semibold flex items-center justify-center leading-none tabular-nums shadow-sm"
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile nav menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden flex items-center justify-center w-10 h-10 rounded-full text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-[19px] h-[19px]" strokeWidth={1.75} />
            ) : (
              <Menu className="w-[19px] h-[19px]" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Expandable mobile search bar */}
      {mobileSearchOpen && (
        <div className="sm:hidden px-5 pb-3.5 pt-1 bg-white border-t border-neutral-100 animate-fade-in">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  setMobileSearchOpen(false);
                  onNavigate('apparel');
                }
              }}
              placeholder="Search pieces..."
              aria-label="Search apparel"
              className="w-full h-10 pl-10 pr-9 rounded-full bg-neutral-100 text-[14px] text-[#111111] placeholder:text-neutral-400 outline-none focus:bg-white focus:ring-1 focus:ring-neutral-300"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 p-1 text-neutral-400 hover:text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile navigation sheet */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden px-5 py-4 bg-white border-t border-neutral-100 flex flex-col gap-1 animate-fade-in"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className={`w-full text-left py-2.5 px-2 text-[15px] font-medium rounded-lg transition-colors ${
                activeSection === link.id
                  ? 'text-[#111111] bg-neutral-50'
                  : 'text-neutral-600 hover:text-[#111111]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};
