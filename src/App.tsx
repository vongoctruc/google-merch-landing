import { useState, useEffect, useCallback } from 'react';
import {
  products,
  Product,
  ProductSize,
  ProductCategory,
  CollectionKey,
} from './data/products';
import { Header } from './components/Header';
import { ScrollHeroIntro } from './components/ScrollHeroIntro';
import { ClothingRackHero } from './components/ClothingRackHero';
import { ProductGrid } from './components/ProductGrid';
import { ShoppingBag, Ruler } from 'lucide-react';
import { QuickViewModal } from './components/QuickViewModal';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { EmailSignupForm } from './components/EmailSignupForm';

const CART_STORAGE_KEY = 'google-merch-cart-v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      productId: string;
      size: ProductSize;
      quantity: number;
    }>;
    return parsed
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product || entry.quantity <= 0) return null;
        return {
          key: `${product.id}__${entry.size}`,
          product,
          size: entry.size,
          quantity: entry.quantity,
        };
      })
      .filter((item): item is CartItem => item !== null);
  } catch {
    return [];
  }
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [selectedCollection, setSelectedCollection] = useState<CollectionKey | null>(null);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [activeSection, setActiveSection] = useState('home');
  const [showMobileBar, setShowMobileBar] = useState(false);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      const compact = cart.map((item) => ({
        productId: item.product.id,
        size: item.size,
        quantity: item.quantity,
      }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Track active nav section on scroll
  useEffect(() => {
    const sectionIds = ['home', 'apparel', 'collections', 'about'];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 180;
      const railEl = document.getElementById('rail-section');
      setShowMobileBar(
        railEl ? window.scrollY > railEl.offsetTop + 120 : window.scrollY > 260
      );
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleNavigate = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleAddToCart = useCallback((product: Product, size: ProductSize) => {
    const key = `${product.id}__${size}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { key, product, size, quantity: 1 }];
    });
    setQuickViewProduct(null);
    setIsCartOpen(true);
  }, []);

  const handleUpdateQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedCollection(null);
    setSortBy('featured');
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#111111] flex flex-col">
      <Header
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigate={handleNavigate}
        activeSection={activeSection}
      />

      <main className="flex-1">
        {/* Scroll-Driven Hero Animation (Google dots -> G -> wordmark -> chest reveal) */}
        <ScrollHeroIntro
          onSkipToRail={() => {
            const el = document.getElementById('rail-section');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onExploreApparel={() => handleNavigate('apparel')}
        />

        {/* Existing Curved Chrome Clothing Rail — Kept 100% Intact Below Intro */}
        <div id="rail-section" className="relative bg-white">
          <ClothingRackHero
            products={products}
            searchQuery={searchQuery}
            liftedProductId={quickViewProduct?.id ?? null}
            onSelectProduct={setQuickViewProduct}
            onShopEdit={() => handleNavigate('apparel')}
          />
        </div>

        {/* Scalable Catalog Grid, Collections & About */}
        <ProductGrid
          products={products}
          selectedCategory={selectedCategory}
          selectedCollection={selectedCollection}
          searchQuery={searchQuery}
          sortBy={sortBy}
          onCategoryChange={setSelectedCategory}
          onCollectionChange={setSelectedCollection}
          onSortChange={setSortBy}
          onClearFilters={handleClearFilters}
          onSelectProduct={setQuickViewProduct}
          onQuickAdd={handleAddToCart}
        />
      </main>

      {/* Compact Email Signup Strip directly above Footer */}
      <section className="relative w-full border-t border-neutral-100 bg-gradient-to-b from-[#4285F4]/[0.035] via-neutral-50/70 to-neutral-50/80">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
          <div className="flex items-center justify-center gap-1.5 mb-3" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[#4285F4]" />
            <span className="w-2 h-2 rounded-full bg-[#EA4335]" />
            <span className="w-2 h-2 rounded-full bg-[#FBBC05]" />
            <span className="w-2 h-2 rounded-full bg-[#34A853]" />
          </div>
          <EmailSignupForm
            heading="10% off your first order"
            subtext="Sign up for a welcome code and early notice on limited apparel restocks."
          />
        </div>
      </section>

      {/* Minimalist Footer with signature Google ribbon */}
      <footer className="w-full bg-white pb-20 md:pb-0">
        <div aria-hidden="true" className="w-full h-[3px] google-ribbon" />
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5">
            <span className="font-display text-[14px] font-bold tracking-[0.12em] uppercase">
              <span className="text-[#4285F4]">G</span>
              <span className="text-[#EA4335]">o</span>
              <span className="text-[#FBBC05]">o</span>
              <span className="text-[#4285F4]">g</span>
              <span className="text-[#34A853]">l</span>
              <span className="text-[#EA4335]">e</span>
              <span className="text-[#111111] ml-1.5">Merch</span>
            </span>
            <span className="text-[12px] text-neutral-400">
              Men&apos;s / Unisex Official Collection
            </span>
          </div>

          <div className="flex items-center gap-6 text-[12px] text-neutral-500">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('apparel')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Apparel
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('collections')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              About
            </button>
          </div>
        </div>
      </footer>

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        allProducts={products}
        onClose={() => setQuickViewProduct(null)}
        onSelectProduct={setQuickViewProduct}
        onAddToCart={handleAddToCart}
      />

      {/* Slide-out Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        allProducts={products}
        onClose={() => setIsCartOpen(false)}
        onOpenCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        onAddToCart={handleAddToCart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      {/* One-Page Checkout Screen */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        items={cart}
        onClose={() => setIsCheckoutOpen(false)}
        onBackToBag={() => {
          setIsCheckoutOpen(false);
          setIsCartOpen(true);
        }}
        onOrderComplete={handleClearCart}
      />

      {/* Mobile Sticky Bottom Bar (appears when scrolled past hero, hidden when overlays open) */}
      {showMobileBar && !quickViewProduct && !isCartOpen && !isCheckoutOpen && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200/80 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.06)]">
          <div className="flex items-center gap-2.5 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setQuickViewProduct(products[0])}
              className="flex-1 h-11 rounded-full border border-neutral-300 bg-white active:scale-[0.98] text-[#111111] text-[13.5px] font-medium flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              <Ruler className="w-4 h-4" strokeWidth={1.75} />
              <span>Select Size</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="flex-1 h-11 rounded-full bg-[#111111] active:scale-[0.98] text-white text-[13.5px] font-medium flex items-center justify-center gap-1.5 transition-transform cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              <span>Bag{cartCount > 0 ? ` (${cartCount})` : ''}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
