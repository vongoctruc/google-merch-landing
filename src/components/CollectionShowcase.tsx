import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Plus, X } from 'lucide-react';
import {
  COLLECTIONS,
  CollectionKey,
  Product,
  ProductSize,
  formatPrice,
} from '../data/products';

interface CollectionShowcaseProps {
  products: Product[];
  onExploreCollection: (col: CollectionKey) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: ProductSize) => void;
}

const isLightHex = (hex: string): boolean => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 195;
};

export const CollectionShowcase: React.FC<CollectionShowcaseProps> = ({
  products,
  onExploreCollection,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [activeId, setActiveId] = useState<CollectionKey>(COLLECTIONS[0].id);
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);

  const activeCollection = useMemo(
    () => COLLECTIONS.find((c) => c.id === activeId) ?? COLLECTIONS[0],
    [activeId]
  );

  const showcaseEntries = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const picked: Array<{ product: Product; badge: string }> = [];

    for (const item of activeCollection.showcaseItems) {
      const product = byId.get(item.id);
      if (product) picked.push({ product, badge: item.badge });
    }

    if (picked.length < 4) {
      const existingIds = new Set(picked.map((e) => e.product.id));
      for (const p of products) {
        if (picked.length >= 4) break;
        if (p.collection === activeCollection.id && !existingIds.has(p.id)) {
          picked.push({ product: p, badge: activeCollection.badge });
        }
      }
    }

    return picked.slice(0, 4);
  }, [activeCollection, products]);

  const collectionPieceCount = useMemo(
    () => products.filter((p) => p.collection === activeCollection.id).length,
    [activeCollection.id, products]
  );

  const handleTabChange = (id: CollectionKey) => {
    setActiveId(id);
    setOpenPickerId(null);
  };

  return (
    <section
      id="collections"
      className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24 border-t border-neutral-100"
    >
      {/* Header + Minimalist Monochrome Collection Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-neutral-400">
            Curated Edits
          </p>
          <h2 className="font-serif-editorial mt-2 text-[clamp(2rem,3.4vw,2.9rem)] font-medium tracking-[-0.02em] text-[#141414]">
            Collections
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Select collection"
          className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-neutral-100/90 border border-neutral-200/70 self-start lg:self-auto"
        >
          {COLLECTIONS.map((col) => {
            const isActive = col.id === activeCollection.id;
            return (
              <button
                key={col.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(col.id)}
                className={`px-4 py-2 rounded-full text-[12.5px] sm:text-[13px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#111111] text-white shadow-[0_4px_12px_-4px_rgba(17,17,17,0.45)]'
                    : 'text-neutral-600 hover:text-[#111111]'
                }`}
              >
                {col.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Overlapping Lookbook Banner + 4 Product Cards */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeCollection.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Full-Width Editorial Lookbook Banner */}
          <div className="relative w-full aspect-[4/5] sm:aspect-[16/9] lg:aspect-[16/7] rounded-2xl sm:rounded-3xl overflow-hidden bg-neutral-100">
            <img
              src={activeCollection.image}
              alt={`${activeCollection.title} editorial lookbook`}
              className={`w-full h-full object-cover ${activeCollection.imagePosition}`}
            />

            {/* Subtle dark gradient scrim at bottom-left for crisp white copy */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/22 to-transparent pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 bg-gradient-to-r from-black/52 via-black/15 to-transparent pointer-events-none"
            />

            {/* Bottom-left editorial title + 1-line description (kept above card overlap) */}
            <div className="absolute inset-x-0 bottom-0 px-5 sm:px-9 lg:px-12 pb-14 sm:pb-20 lg:pb-24 max-w-[680px]">
              <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-white/75">
                {activeCollection.indexLabel} &middot; {collectionPieceCount} Pieces
              </p>
              <h3 className="font-serif-editorial mt-2 text-[clamp(1.85rem,3.6vw,3.15rem)] font-medium tracking-[-0.02em] leading-[1.06] text-white">
                {activeCollection.title}
              </h3>
              <p className="mt-2.5 text-[13.5px] sm:text-[15px] text-white/85 leading-relaxed max-w-[46ch]">
                {activeCollection.description}
              </p>
            </div>
          </div>

          {/* 4 Overlapping Product Cards */}
          <div className="relative z-10 px-2.5 sm:px-6 lg:px-8 -mt-10 sm:-mt-14 lg:-mt-16">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
              {showcaseEntries.map(({ product, badge }) => {
                const swatches = [
                  product.swatch,
                  ...activeCollection.palette.filter(
                    (hex) => hex.toLowerCase() !== product.swatch.toLowerCase()
                  ),
                ].slice(0, 4);

                const isPickerOpen = openPickerId === product.id;

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col bg-white rounded-2xl border border-neutral-200/80 shadow-[0_14px_34px_-18px_rgba(17,17,17,0.18)] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_20px_42px_-18px_rgba(17,17,17,0.24)]"
                  >
                    {/* Image Well + Monochrome Badge + Hover Quick-Add */}
                    <div className="relative aspect-[4/5] bg-neutral-50/90 p-4 sm:p-6 flex items-center justify-center overflow-hidden">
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

                      {/* Minimalist Monochrome Pill Badge (Top-Right) */}
                      <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-sm border border-neutral-200/90 text-[10.5px] font-medium tracking-[0.04em] text-[#111111] shadow-[0_2px_6px_rgba(0,0,0,0.04)] pointer-events-none">
                        {badge}
                      </span>

                      {/* Inline Size Picker (opens from + Quick Add button or hover on desktop) */}
                      {isPickerOpen ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-white/95 backdrop-blur-sm border border-neutral-200 shadow-md p-2 flex flex-col gap-1.5 z-10"
                        >
                          <div className="flex items-center justify-between px-1">
                            <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                              Select size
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
                                className="h-7 min-w-[32px] px-1.5 rounded-md border border-neutral-200 bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-[11px] font-medium text-[#111111] transition-colors cursor-pointer"
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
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
                              className="h-7 min-w-[30px] px-1.5 rounded-md border border-neutral-200/80 bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-[11px] font-medium text-[#111111] transition-colors cursor-pointer"
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Crisp White Metadata Footer */}
                    <div className="p-3.5 sm:p-4 flex flex-col flex-1 gap-2 bg-white border-t border-neutral-100">
                      {/* Color Swatch Dots (thin grey border for light/white swatches) */}
                      <div
                        className="flex items-center gap-1.5"
                        aria-label={`${product.color} colorway`}
                      >
                        {swatches.map((hex, idx) => {
                          const light = isLightHex(hex);
                          return (
                            <span
                              key={`${hex}-${idx}`}
                              aria-hidden="true"
                              className={`w-3 h-3 rounded-full shrink-0 ${
                                idx === 0
                                  ? 'ring-1 ring-offset-1 ring-[#111111]'
                                  : ''
                              } ${light ? 'border border-neutral-300' : 'border border-black/10'}`}
                              style={{ backgroundColor: hex }}
                            />
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left text-[13.5px] sm:text-[14px] font-medium text-[#111111] hover:text-neutral-600 transition-colors leading-snug line-clamp-1 cursor-pointer"
                      >
                        {product.name}
                      </button>

                      <div className="mt-auto pt-1 flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-medium text-[#111111] tabular-nums">
                          {formatPrice(product.price)}
                        </span>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenPickerId((prev) =>
                                prev === product.id ? null : product.id
                              )
                            }
                            aria-label={`Quick add ${product.name}`}
                            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full border border-neutral-200 bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-[10.5px] sm:text-[11px] font-medium text-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3 h-3" strokeWidth={2} />
                            <span className="sm:hidden">Add</span>
                            <span className="hidden sm:inline">Quick Add</span>
                          </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Centered Dark Pill CTA */}
          <div className="mt-9 sm:mt-11 flex justify-center">
            <button
              type="button"
              onClick={() => onExploreCollection(activeCollection.id)}
              className="inline-flex items-center gap-2 h-11 sm:h-12 px-7 sm:px-8 rounded-full bg-[#111111] hover:bg-neutral-800 text-white text-[13.5px] font-medium shadow-[0_10px_24px_-12px_rgba(17,17,17,0.5)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Explore {activeCollection.title}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.85} />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
};
