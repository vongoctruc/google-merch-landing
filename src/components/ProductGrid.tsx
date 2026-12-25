import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import {
  Product,
  ProductSize,
  ProductCategory,
  CollectionKey,
  CATEGORIES,
  COLLECTIONS,
  formatPrice,
} from '../data/products';
import { CollectionShowcase } from './CollectionShowcase';

type SortOption = 'featured' | 'price-asc' | 'price-desc';

interface ProductGridProps {
  products: Product[];
  selectedCategory: 'All' | ProductCategory;
  selectedCollection: CollectionKey | null;
  searchQuery: string;
  sortBy: SortOption;
  onCategoryChange: (cat: 'All' | ProductCategory) => void;
  onCollectionChange: (col: CollectionKey | null) => void;
  onSortChange: (sort: SortOption) => void;
  onClearFilters: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: ProductSize) => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  selectedCategory,
  selectedCollection,
  searchQuery,
  sortBy,
  onCategoryChange,
  onCollectionChange,
  onSortChange,
  onClearFilters,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const carouselRef = useRef<HTMLDivElement>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedCollection && p.collection !== selectedCollection) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.color.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, selectedCategory, selectedCollection, searchQuery, sortBy]);

  const activeCollectionLabel = selectedCollection
    ? COLLECTIONS.find((c) => c.id === selectedCollection)?.title
    : null;

  const updateScrollButtons = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = carouselRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'auto' });
      updateScrollButtons();
    }
  }, [selectedCategory, selectedCollection, searchQuery, sortBy, isExpanded, updateScrollButtons]);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [filteredProducts.length, updateScrollButtons]);

  const scrollCarousel = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const renderProductCard = (product: Product, isCarouselItem: boolean) => (
    <article
      key={product.id}
      className={`group flex flex-col ${
        isCarouselItem
          ? 'w-[72%] sm:w-[44%] md:w-[30.5%] lg:w-[23.2%] shrink-0 snap-start'
          : ''
      }`}
    >
      <div className="relative w-full aspect-[4/5] rounded-2xl bg-neutral-50/80 overflow-hidden flex items-center justify-center p-5 sm:p-7 transition-colors duration-200 group-hover:bg-neutral-100/80">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`Inspect ${product.name}`}
          className="w-full h-full flex items-center justify-center cursor-pointer focus-visible:outline-none"
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-contain transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] ${
              product.isLightTone ? 'garment-blend-light' : 'garment-blend'
            }`}
          />
        </button>

        {/* Desktop hover / Mobile toggle inline Quick-Add Size Picker */}
        {openPickerId === product.id ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-white/95 backdrop-blur-sm border border-neutral-200/90 shadow-md p-2 flex flex-col gap-1.5 z-10"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                Quick add size
              </span>
              <button
                type="button"
                onClick={() => setOpenPickerId(null)}
                aria-label="Close size picker"
                className="text-neutral-400 hover:text-[#111111] p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" strokeWidth={2} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    onQuickAdd(product, size);
                    setOpenPickerId(null);
                  }}
                  className="h-7 min-w-[34px] px-2 rounded-md border border-neutral-200 bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-[11px] font-medium text-[#111111] transition-colors cursor-pointer"
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop: direct 1-tap size strip on hover */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="hidden lg:flex absolute inset-x-2.5 bottom-2.5 rounded-xl bg-white/95 backdrop-blur-sm border border-neutral-200/90 shadow-sm px-2 py-2 flex-wrap justify-center gap-1 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200"
            >
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onQuickAdd(product, size)}
                  aria-label={`Quick add ${product.name} size ${size}`}
                  className="h-7 min-w-[32px] px-1.5 rounded-md border border-neutral-200/80 bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-[11px] font-medium text-[#111111] transition-colors cursor-pointer"
                >
                  {size}
                </button>
              ))}
            </div>

            {/* Mobile/tablet: clean single button to expand sizes */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenPickerId(product.id);
              }}
              aria-label={`Choose size to quick add ${product.name}`}
              className="lg:hidden absolute bottom-2.5 right-2.5 h-8 px-3 rounded-full bg-white/95 border border-neutral-200/90 text-[#111111] text-[11.5px] font-medium flex items-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Size</span>
            </button>
          </>
        )}
      </div>

      {/* Unboxed clean typographic metadata with subtle swatch dot */}
      <div className="mt-3.5 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] uppercase text-neutral-400">
          <span
            className="w-2.5 h-2.5 rounded-full ring-1 ring-inset ring-black/15 shrink-0"
            style={{ backgroundColor: product.swatch }}
            aria-hidden="true"
          />
          <span className="truncate">{product.color}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="text-left text-[14.5px] font-medium text-[#111111] hover:text-neutral-600 transition-colors leading-snug cursor-pointer line-clamp-1"
          >
            {product.name}
          </button>
          <span className="text-[14px] font-medium text-[#111111] tabular-nums shrink-0">
            {formatPrice(product.price)}
          </span>
        </div>
      </div>
    </article>
  );

  return (
    <>
      {/* APPAREL CATALOG — Clean Horizontal Peek Carousel (like reference layout) */}
      <section
        id="apparel"
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-20 border-t border-neutral-100"
      >
        <div className="flex flex-col gap-5 pb-7 border-b border-neutral-100">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-neutral-400">
              Official Catalog &middot; {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
            </p>
            <h2 className="font-serif-editorial mt-1.5 text-[clamp(2rem,3.4vw,2.85rem)] font-medium tracking-[-0.02em] text-[#141414]">
              {activeCollectionLabel ?? 'All Apparel'}
            </h2>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Clean category filter row on the left */}
            <div
              role="tablist"
              aria-label="Filter by category"
              className="flex flex-wrap items-center gap-1.5"
            >
              {CATEGORIES.map((category) => {
                const isActive = selectedCategory === category && !selectedCollection;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      onCollectionChange(null);
                      onCategoryChange(category);
                    }}
                    className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-full border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#4285F4] text-white border-[#4285F4] shadow-[0_3px_10px_rgba(66,133,244,0.28)]'
                        : 'bg-white text-neutral-600 border-neutral-200 hover:border-[#4285F4]/50 hover:text-[#4285F4]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Sort selector + View all / Show less link on the right */}
            <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
              <label className="flex items-center gap-2 text-[12px] text-neutral-500 shrink-0">
                <span className="sr-only">Sort products</span>
                <select
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as SortOption)}
                  className="h-8 pl-3 pr-7 rounded-full border border-neutral-200 bg-white text-[12.5px] text-[#111111] outline-none hover:border-neutral-400 focus:border-neutral-900 cursor-pointer"
                >
                  <option value="featured">Featured order</option>
                  <option value="price-asc">Price: Low to high</option>
                  <option value="price-desc">Price: High to low</option>
                </select>
              </label>

              {filteredProducts.length > 4 && (
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#4285F4] hover:text-[#3367D6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isExpanded ? 'Show row' : `View all (${filteredProducts.length})`}</span>
                  <ArrowRight
                    className={`w-3.5 h-3.5 transition-transform ${isExpanded ? '-rotate-90' : ''}`}
                    strokeWidth={2}
                  />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active filter notice */}
        {(selectedCollection || searchQuery.trim()) && (
          <div className="mt-5 flex flex-wrap items-center gap-3 text-[13px] text-neutral-500">
            <span>
              Showing {filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'}
              {activeCollectionLabel ? ` in ${activeCollectionLabel}` : ''}
              {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''}
            </span>
            <button
              type="button"
              onClick={onClearFilters}
              className="text-[#111111] underline underline-offset-4 hover:text-neutral-600 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}

        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-display text-[18px] font-medium text-[#111111]">
              No matching garments found
            </p>
            <p className="mt-1.5 text-[14px] text-neutral-500">
              Try clearing your search term or switching back to all apparel.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-5 px-6 h-10 rounded-full bg-[#111111] text-white text-[13px] font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              View all pieces
            </button>
          </div>
        ) : isExpanded ? (
          /* Expanded full grid when user clicks View all */
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-6 gap-y-10">
            {filteredProducts.map((product) => renderProductCard(product, false))}
          </div>
        ) : (
          /* Default crisp horizontal peek carousel (4 cards + peek of 5th) */
          <div className="relative mt-8">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll products left"
                className="hidden sm:flex absolute left-2 lg:-left-4 top-[36%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-neutral-200/90 shadow-[0_6px_18px_rgba(0,0,0,0.09)] items-center justify-center text-[#111111] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={2} />
              </button>
            )}

            <div
              ref={carouselRef}
              onScroll={updateScrollButtons}
              className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2 -mx-5 px-5 sm:mx-0 sm:px-0"
            >
              {filteredProducts.map((product) => renderProductCard(product, true))}
            </div>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll products right"
                className="hidden sm:flex absolute right-2 lg:-right-4 top-[36%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-neutral-200/90 shadow-[0_6px_18px_rgba(0,0,0,0.09)] items-center justify-center text-[#111111] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={2} />
              </button>
            )}
          </div>
        )}
      </section>

      {/* CURATED COLLECTIONS — Overlapping Editorial Lookbook Showcase */}
      <CollectionShowcase
        products={products}
        onExploreCollection={(colId) => {
          onCategoryChange('All');
          onCollectionChange(colId);
          const el = document.getElementById('apparel');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        onSelectProduct={onSelectProduct}
        onQuickAdd={onQuickAdd}
      />

      {/* ABOUT / PHILOSOPHY */}
      <section
        id="about"
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24 border-t border-neutral-100"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-neutral-400">
              About the Collection
            </p>
            <h2 className="font-display mt-3 text-[clamp(1.75rem,3vw,2.65rem)] font-semibold tracking-[-0.03em] leading-[1.12] text-[#111111] text-balance">
              Restrained essentials made to outlast seasons.
            </h2>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-8">
            <p className="text-[16px] leading-[1.7] text-neutral-600 max-w-[62ch]">
              Designed around everyday proportions and tactile fabrics, the Men&apos;s / Unisex Official Collection pairs crisp organic jerseys, heavyweight loopback cotton, and packable weather shells. No loud graphics or seasonal excess — just layers that hang right and wear better over time.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-6 border-t border-neutral-100">
              <div className="pt-3 border-t-2 border-[#4285F4]">
                <p className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#111111] tabular-nums">
                  180&ndash;400 GSM
                </p>
                <p className="mt-1 text-[13px] text-neutral-500 leading-relaxed">
                  Balanced fabric weights from airy eco tees to structured fleece hoodies.
                </p>
              </div>
              <div className="pt-3 border-t-2 border-[#FBBC05]">
                <p className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#111111]">
                  XS to 3XL
                </p>
                <p className="mt-1 text-[13px] text-neutral-500 leading-relaxed">
                  Relaxed unisex grading tailored to layer effortlessly across seasons.
                </p>
              </div>
              <div className="pt-3 border-t-2 border-[#34A853]">
                <p className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#111111]">
                  Recycled Blends
                </p>
                <p className="mt-1 text-[13px] text-neutral-500 leading-relaxed">
                  Organic combed cotton paired with durable recycled technical fibers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
