import React, { useEffect, useMemo, useState } from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag, CheckCircle2, Truck } from 'lucide-react';
import { Product, ProductSize, formatPrice } from '../data/products';
import { EmailSignupForm } from './EmailSignupForm';

export interface CartItem {
  key: string; // `${product.id}__${size}`
  product: Product;
  size: ProductSize;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  allProducts: Product[];
  onClose: () => void;
  onOpenCheckout: () => void;
  onAddToCart: (product: Product, size: ProductSize) => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const FREE_SHIPPING_THRESHOLD = 100;
const STANDARD_SHIPPING_FEE = 6.95;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  allProducts,
  onClose,
  onOpenCheckout,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [orderConfirmed, setOrderConfirmed] = useState<{
    id: string;
    method: string;
    total: number;
    purchasedItems: Array<{ name: string; size: string; quantity: number }>;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen && orderConfirmed) {
      setOrderConfirmed(null);
    }
  }, [isOpen, orderConfirmed]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const estimatedTotal = subtotal + shippingCost;

  // Smart cross-sell: pick up to 3 in-stock products NOT already in cart that help hit free shipping
  const crossSellItems = useMemo(() => {
    if (remainingForFreeShipping <= 0 || items.length === 0) return [];
    const inCartIds = new Set(items.map((i) => i.product.id));
    const candidates = allProducts.filter(
      (p) => !inCartIds.has(p.id) && p.sizes.length > 0
    );
    const covering = candidates
      .filter((p) => p.price >= remainingForFreeShipping && p.price <= remainingForFreeShipping + 45)
      .sort((a, b) => a.price - b.price);
    const affordable = candidates
      .filter((p) => !covering.includes(p))
      .sort((a, b) => a.price - b.price);
    return [...covering, ...affordable].slice(0, 3);
  }, [allProducts, items, remainingForFreeShipping]);

  if (!isOpen) return null;

  const handleCheckout = (method: string) => {
    if (items.length === 0) return;
    const orderNum = `GM-${Math.floor(1000 + Math.random() * 9000)}`;
    const snapshot = items.map((item) => ({
      name: item.product.name,
      size: item.size,
      quantity: item.quantity,
    }));
    setOrderConfirmed({
      id: orderNum,
      method,
      total: estimatedTotal,
      purchasedItems: snapshot,
    });
    onClearCart();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] h-full bg-white shadow-[-24px_0_64px_-20px_rgba(0,0,0,0.16)] flex flex-col animate-drawer-in"
      >
        {/* Drawer Header */}
        <div className="px-6 sm:px-7 h-16 border-b border-neutral-100 flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#111111]">
              Your Bag
            </h2>
            <span className="text-[12px] text-neutral-400 tabular-nums">
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-full hover:bg-neutral-100 flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
        </div>

        {/* Free shipping progress indicator */}
        {!orderConfirmed && items.length > 0 && (
          <div className="px-6 sm:px-7 py-3 bg-neutral-50/80 border-b border-neutral-100 shrink-0">
            <p className="flex items-center gap-1.5 text-[12px] text-neutral-600 tabular-nums">
              <Truck
                className={`w-3.5 h-3.5 shrink-0 ${
                  remainingForFreeShipping === 0 ? 'text-[#34A853]' : 'text-[#4285F4]'
                }`}
                strokeWidth={2}
              />
              {remainingForFreeShipping > 0 ? (
                <span>
                  Add{' '}
                  <span className="font-semibold text-[#111111]">
                    {formatPrice(remainingForFreeShipping)}
                  </span>{' '}
                  more for Free Shipping.
                </span>
              ) : (
                <span className="font-medium text-[#34A853]">
                  Free standard shipping unlocked (3–5 business days).
                </span>
              )}
            </p>
            <div className="mt-2 h-[3px] w-full bg-neutral-200 overflow-hidden rounded-full">
              <div
                className="h-full google-gradient-bar transition-all duration-300"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-5">
          {orderConfirmed ? (
            <div className="min-h-full flex flex-col items-center justify-center text-center py-6 gap-5 animate-fade-in">
              <CheckCircle2 className="w-11 h-11 text-[#111111]" strokeWidth={1.5} />
              <div>
                <p className="text-[11px] font-medium tracking-[0.16em] uppercase text-neutral-400">
                  Order Confirmed
                </p>
                <h3 className="font-display mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-[#111111] tabular-nums">
                  {orderConfirmed.id}
                </h3>
                <p className="mt-1 text-[12px] font-medium text-neutral-500">
                  {orderConfirmed.method} &middot; {formatPrice(orderConfirmed.total)}
                </p>
                {orderConfirmed.purchasedItems.length > 0 && (
                  <ul className="mt-3 px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-100 text-[12px] text-neutral-700 space-y-1 text-left max-w-[320px] mx-auto">
                    {orderConfirmed.purchasedItems.map((it, idx) => (
                      <li key={`${it.name}-${it.size}-${idx}`} className="truncate">
                        <span className="font-medium text-[#111111] tabular-nums">{it.quantity}&times;</span>{' '}
                        {it.name} &mdash; Size {it.size}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2.5 text-[13.5px] text-neutral-500 max-w-[290px] leading-relaxed">
                  Thank you for your order. Your Google Merch pieces are being prepared for dispatch.
                </p>
              </div>

              {/* Compact Email Signup inside Order Confirmed */}
              <div className="w-full pt-5 border-t border-neutral-100">
                <EmailSignupForm
                  compact
                  heading="Get 10% off your next order"
                  subtext="Join for exclusive offers and early access to limited restocks."
                  buttonLabel="Send my 10% code"
                />
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-8 h-11 rounded-full bg-[#111111] text-white text-[13px] font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Continue browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-4">
              <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400">
                <ShoppingBag className="w-6 h-6" strokeWidth={1.5} />
              </div>
              <div>
                <p className="font-display text-[16px] font-medium text-[#111111]">
                  Your bag is empty
                </p>
                <p className="mt-1 text-[13px] text-neutral-500 max-w-[240px]">
                  Explore the rack and select a piece to add it to your collection.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-7 h-10 rounded-full border border-neutral-300 hover:border-[#111111] text-[13px] font-medium text-[#111111] transition-colors cursor-pointer"
              >
                Explore pieces
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-neutral-100">
                {items.map((item) => (
                  <li key={item.key} className="py-4 first:pt-1 flex gap-4">
                    <div className="w-20 h-24 rounded-xl bg-neutral-50 p-2 shrink-0 flex items-center justify-center">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-contain ${
                          item.product.isLightTone ? 'garment-blend-light' : 'garment-blend'
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[14px] font-medium text-[#111111] leading-snug truncate">
                            {item.product.name}
                          </h3>
                          <p className="mt-0.5 text-[12px] text-neutral-500">
                            Size: <span className="text-[#111111] font-medium">{item.size}</span>
                            <span className="mx-1.5 text-neutral-300">&middot;</span>
                            {item.product.color}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`Remove ${item.product.name}`}
                          className="p-1 text-neutral-400 hover:text-[#111111] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-neutral-200 h-8">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-full flex items-center justify-center text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer rounded-l-full"
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <span className="w-7 text-center text-[13px] font-medium text-[#111111] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-full flex items-center justify-center text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer rounded-r-full"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>

                        <p className="text-[14px] font-medium text-[#111111] tabular-nums">
                          {formatPrice(item.product.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Compact Cross-sell Suggestions to unlock Free Shipping */}
              {crossSellItems.length > 0 && (
                <div className="mt-5 pt-4 border-t border-neutral-100">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-400 mb-3">
                    Add to unlock free shipping
                  </p>
                  <div className="flex flex-col gap-2.5">
                    {crossSellItems.map((rec) => {
                      const defaultSize = rec.sizes.includes('MD') ? 'MD' : rec.sizes[0];
                      return (
                        <div
                          key={rec.id}
                          className="flex items-center gap-3 p-2 rounded-xl bg-neutral-50/80 border border-neutral-100"
                        >
                          <div className="w-12 h-14 rounded-lg bg-white p-1.5 shrink-0 flex items-center justify-center">
                            <img
                              src={rec.image}
                              alt={rec.name}
                              loading="lazy"
                              className={`w-full h-full object-contain ${
                                rec.isLightTone ? 'garment-blend-light' : 'garment-blend'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[12.5px] font-medium text-[#111111] truncate">
                              {rec.name}
                            </p>
                            <p className="text-[11.5px] text-neutral-500 tabular-nums">
                              {formatPrice(rec.price)} &middot; Size {defaultSize}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddToCart(rec, defaultSize)}
                            className="h-8 px-3 rounded-full bg-white border border-neutral-200 hover:bg-[#111111] hover:text-white hover:border-[#111111] text-[11.5px] font-medium text-[#111111] transition-colors shrink-0 cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Drawer Footer with Clear Shipping Estimate & 1-Tap Express Pay */}
        {!orderConfirmed && items.length > 0 && (
          <div className="px-6 sm:px-7 py-4 border-t border-neutral-100 bg-white shrink-0">
            <div className="space-y-1.5 text-[13px] mb-3">
              <div className="flex items-center justify-between text-neutral-500">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#111111]">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-neutral-500">
                <span>Est. shipping (3–5 days)</span>
                <span className="tabular-nums font-medium text-[#111111]">
                  {shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}
                </span>
              </div>
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
                <span className="text-[14px] font-medium text-[#111111]">Estimated total</span>
                <span className="font-display text-[18px] font-semibold text-[#111111] tabular-nums">
                  {formatPrice(estimatedTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenCheckout}
              className="w-full h-12 rounded-full bg-[#111111] hover:bg-neutral-800 active:scale-[0.99] text-white text-[14px] font-medium tracking-[0.01em] transition-all duration-150 cursor-pointer"
            >
              Check out
            </button>

            {/* 1-Tap Express Pay Buttons */}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCheckout('Paid with Google Pay')}
                aria-label="Pay with Google Pay"
                className="h-10 rounded-full border border-neutral-200 bg-white hover:border-neutral-400 active:scale-[0.99] text-[#111111] text-[13px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.28a12 12 0 0 0 0 10.8l4-3.11z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11c.95-2.84 3.6-4.95 6.72-4.95z"
                  />
                </svg>
                <span>Pay</span>
              </button>

              <button
                type="button"
                onClick={() => handleCheckout('Paid with Apple Pay')}
                aria-label="Pay with Apple Pay"
                className="h-10 rounded-full bg-black hover:bg-neutral-800 active:scale-[0.99] text-white text-[13px] font-medium flex items-center justify-center gap-1 transition-all cursor-pointer"
              >
                <svg width="13" height="15" viewBox="0 0 170 205" fill="currentColor" aria-hidden="true">
                  <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.9-9.16-10.75-19.65-14.55-31.49-3.81-11.84-5.71-23.22-5.71-34.14 0-12.66 3.16-23.38 9.48-32.16 6.32-8.78 14.53-13.38 24.63-13.81 4.69 0 10.15 1.38 16.38 4.12 6.23 2.75 10.22 4.14 11.98 4.14 1.34 0 5.79-1.63 13.32-4.88 7.53-3.25 13.87-4.61 19.04-4.08 14.08 1.14 24.66 6.72 31.74 16.73-12.61 7.64-18.82 18.35-18.62 32.12.2 10.74 4.1 19.68 11.71 26.82 3.51 3.32 7.45 5.89 11.82 7.72-.94 2.78-1.94 5.44-3 7.98zM119.22 4.46c0 8.37-3.06 16.18-9.18 23.43-7.38 8.63-16.31 13.61-26.01 12.81-.13-1.01-.2-2.08-.2-3.2 0-8.04 3.49-16.66 9.68-23.72 3.09-3.54 7.01-6.48 11.77-8.83 4.75-2.35 9.25-3.65 13.5-3.89.29 1.16.44 2.29.44 3.4z" />
                </svg>
                <span>Pay</span>
              </button>
            </div>

            <p className="mt-2.5 text-center text-[11px] text-neutral-400">
              Free 30-day size exchange &middot; Taxes included
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
