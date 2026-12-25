import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, ArrowLeft, ArrowRight, Ruler, RefreshCw, Star } from 'lucide-react';
import { Product, ProductCategory, ProductSize, formatPrice } from '../data/products';
import { SizeGuideModal } from './SizeGuideModal';

const CATEGORY_REVIEWS: Record<
  ProductCategory,
  Array<{ author: string; size: string; text: string; rating: number }>
> = {
  Tees: [
    { author: 'Minh T.', size: 'MD', rating: 5, text: 'Soft cotton drape, neckline holds its shape after washing.' },
    { author: 'Hannah L.', size: 'SM', rating: 5, text: 'True to size with an easy unisex shoulder line.' },
    { author: 'David K.', size: 'LG', rating: 4, text: 'Breathable weight for daily wear — minimal shrink on cold wash.' },
  ],
  'Sweatshirts & Hoodies': [
    { author: 'Linh N.', size: 'MD', rating: 5, text: 'Plush fleece interior, structured cuffs, slightly relaxed fit.' },
    { author: 'Ethan R.', size: 'LG', rating: 5, text: 'Substantial fabric that layers cleanly over a tee.' },
    { author: 'Maya C.', size: 'SM', rating: 5, text: 'Ordered my usual size — cozy without feeling bulky.' },
  ],
  'Polos & Shirts': [
    { author: 'Bao P.', size: 'MD', rating: 5, text: 'Crisp collar stays neat all day and fabric breathes well.' },
    { author: 'Chris W.', size: 'LG', rating: 5, text: 'Tailored through the chest without pulling at the buttons.' },
    { author: 'Sam D.', size: 'SM', rating: 4, text: 'Smooth stretch knit — easy transition from desk to weekend.' },
  ],
  Outerwear: [
    { author: 'Khanh V.', size: 'MD', rating: 5, text: 'Blocks wind cleanly and fits easily over a hoodie.' },
    { author: 'Alex G.', size: 'LG', rating: 5, text: 'Boxy modern cut with reliable zip pockets and light feel.' },
    { author: 'Nadia B.', size: 'SM', rating: 5, text: 'Water beads right off — packs down small for travel.' },
  ],
};

interface QuickViewModalProps {
  product: Product | null;
  allProducts: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: ProductSize) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  allProducts,
  onClose,
  onSelectProduct,
  onAddToCart,
}) => {
  const [selectedSize, setSelectedSize] = useState<ProductSize>('MD');
  const [justAdded, setJustAdded] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  useEffect(() => {
    if (product) {
      const defaultSize = product.sizes.includes('MD') ? 'MD' : product.sizes[0];
      setSelectedSize(defaultSize);
      setJustAdded(false);
      setIsSizeGuideOpen(false);
    }
  }, [product?.id]);

  // Escape closes, Left/Right arrows cycle garments
  useEffect(() => {
    if (!product) return;
    const currentIdx = allProducts.findIndex((p) => p.id === product.id);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && currentIdx >= 0) {
        onSelectProduct(
          allProducts[(currentIdx - 1 + allProducts.length) % allProducts.length]
        );
      } else if (e.key === 'ArrowRight' && currentIdx >= 0) {
        onSelectProduct(allProducts[(currentIdx + 1) % allProducts.length]);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [product, allProducts, onClose, onSelectProduct]);

  const currentIdx = product
    ? allProducts.findIndex((p) => p.id === product.id)
    : -1;

  const handleAdd = () => {
    if (!product) return;
    setJustAdded(true);
    onAddToCart(product, selectedSize);
    setTimeout(() => setJustAdded(false), 700);
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="detail-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspection-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white/95 backdrop-blur-sm fixed inset-0 z-50 overflow-y-auto"
        >
          {/* Top-right minimalist "Close ×" button (exact video corner placement) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="fixed top-6 right-7 sm:top-8 sm:right-10 z-40 inline-flex items-center gap-2 text-[13px] font-medium text-neutral-500 hover:text-[#141414] transition-colors cursor-pointer py-2 px-3 rounded-full hover:bg-neutral-100"
          >
            <span>Close</span>
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>

          <div className="min-h-screen w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-16 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* LEFT SIDE: Selected garment suspended on a single vertical black rod extending from the top edge */}
            <div className="lg:col-span-6 relative flex flex-col items-center justify-start pt-0 pb-6 lg:pb-12 min-h-[460px] lg:min-h-[100svh]">
              {/* Minimalist vertical black rod dropping from top edge */}
              <motion.div
                aria-hidden="true"
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                exit={{ scaleY: 0.3, opacity: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="origin-top w-[2px] h-16 sm:h-20 lg:h-[13vh] bg-[#141414]"
              />

              {/* Small horizontal anchor pin holding the hook */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, delay: 0.12 }}
                className="w-5 h-[3px] rounded-full bg-[#141414] -mt-[1px] relative z-20"
              />

              {/* Hanging garment display stage */}
              <div className="relative w-full max-w-[440px] flex flex-col items-center -mt-[8px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 36, scale: 0.9, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: 20, scale: 0.94, filter: 'blur(4px)' }}
                    transition={{
                      type: 'spring',
                      stiffness: 220,
                      damping: 26,
                      mass: 0.95,
                    }}
                    className="relative w-full flex justify-center"
                  >
                    <div
                      className="animate-ambient-sway relative w-[300px] sm:w-[360px] lg:w-[405px] h-[390px] sm:h-[465px] lg:h-[525px] flex items-start justify-center"
                      style={
                        {
                          transformOrigin: `${product.frontMeta.hookX * 100}% 1%`,
                          '--sway-amp': '1.25deg',
                          '--sway-dur': '4.8s',
                          '--sway-delay': '0s',
                        } as React.CSSProperties
                      }
                    >
                      <img
                        src={product.frontImage}
                        alt={product.name}
                        draggable={false}
                        className={`w-full h-full object-contain object-top select-none ${
                          product.isLightTone ? 'garment-cutout-light' : 'garment-cutout'
                        }`}
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div
                  aria-hidden="true"
                  className="mt-1 w-48 sm:w-56 h-3 rounded-full bg-neutral-900/[0.06] blur-md"
                />
              </div>
            </div>

            {/* RIGHT SIDE: Minimalist editorial index, serif title, bordered attribute tags */}
            <motion.div
              initial={{ opacity: 0, x: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: 12, filter: 'blur(4px)' }}
              transition={{ duration: 0.36, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 lg:pl-6 pb-16 lg:pb-0 flex flex-col gap-6 max-w-[460px] w-full mx-auto lg:mx-0"
            >
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] text-neutral-400 tabular-nums">
                  {String(currentIdx + 1).padStart(2, '0')} &nbsp;/&nbsp; {allProducts.length}
                </p>
                <h2
                  id="inspection-title"
                  className="font-serif-editorial mt-3 text-[clamp(2.15rem,3.9vw,3.1rem)] font-medium tracking-[-0.02em] leading-[1.08] text-[#141414]"
                >
                  {product.name}
                </h2>
                <p className="mt-3 text-[14px] leading-[1.7] text-neutral-500">
                  {product.description}
                </p>
              </div>

              {/* Minimalist bordered attribute tags (matching video 00:10 / 00:17) */}
              <div className="flex flex-wrap gap-2">
                {product.attributes.map((attr) => (
                  <span
                    key={attr}
                    className="inline-flex items-center px-3 py-1.5 rounded-[4px] border border-neutral-200 bg-white text-[12px] font-normal text-neutral-600"
                  >
                    {attr}
                  </span>
                ))}
              </div>

              {/* Compact clean size selector, Size Guide & Add to cart */}
              <div className="pt-5 border-t border-neutral-200/80 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium text-neutral-500">
                    Select size
                    {product.stock?.[selectedSize] !== undefined && (
                      <span className="ml-2 font-normal text-neutral-400 tabular-nums">
                        ({product.stock[selectedSize]} available)
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#141414] underline underline-offset-4 decoration-neutral-300 hover:decoration-[#141414] transition-colors cursor-pointer shrink-0"
                  >
                    <Ruler className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Size Guide</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Select size">
                  {product.sizes.map((size) => {
                    const isSelected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedSize(size)}
                        className={`h-10 min-w-[52px] px-3 rounded-lg border text-[12.5px] font-medium transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-[#141414] text-white border-[#141414]'
                            : 'bg-white text-[#141414] border-neutral-200 hover:border-neutral-900'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="mt-1 w-full h-12 rounded-full bg-[#141414] hover:bg-neutral-800 active:scale-[0.99] text-white text-[13.5px] font-medium tracking-[0.01em] transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" strokeWidth={2.2} />
                      Added to bag
                    </>
                  ) : (
                    <>Add to cart &mdash; {formatPrice(product.price)}</>
                  )}
                </button>

                {/* Exchange guarantee */}
                <p className="flex items-center justify-center gap-1.5 text-[12px] text-neutral-500">
                  <RefreshCw className="w-3.5 h-3.5 text-neutral-400 shrink-0" strokeWidth={1.75} />
                  <span>Free 30-day size exchange</span>
                  <span className="text-neutral-300">&middot;</span>
                  <span>Free shipping over $100</span>
                </p>

                {/* Concise fit & fabric reviews */}
                <div className="mt-2 pt-4 border-t border-neutral-100 flex flex-col gap-2.5">
                  {CATEGORY_REVIEWS[product.category].map((rev) => (
                    <div key={rev.author} className="text-[12px] leading-relaxed">
                      <div className="flex items-center gap-1.5 text-[#141414]">
                        <span className="inline-flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="w-2.5 h-2.5 fill-[#141414] text-[#141414]"
                            />
                          ))}
                        </span>
                        <span className="font-medium">{rev.author}</span>
                        <span className="text-neutral-400">&middot; Size {rev.size}</span>
                      </div>
                      <p className="text-neutral-500 mt-0.5">{rev.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Previous / Next traversal */}
              <div className="pt-1 flex items-center justify-between text-[12px] text-neutral-400">
                <button
                  type="button"
                  onClick={() =>
                    onSelectProduct(
                      allProducts[(currentIdx - 1 + allProducts.length) % allProducts.length]
                    )
                  }
                  className="inline-flex items-center gap-1.5 hover:text-[#141414] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Previous piece</span>
                </button>
                <span className="tabular-nums">
                  {product.code.replace('.webp', '')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onSelectProduct(allProducts[(currentIdx + 1) % allProducts.length])
                  }
                  className="inline-flex items-center gap-1.5 hover:text-[#141414] transition-colors cursor-pointer"
                >
                  <span>Next piece</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </motion.div>
          </div>
          <SizeGuideModal
            isOpen={isSizeGuideOpen}
            category={product.category}
            onClose={() => setIsSizeGuideOpen(false)}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
