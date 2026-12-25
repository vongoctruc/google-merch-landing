import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
  Truck,
  X,
} from 'lucide-react';
import { formatPrice } from '../data/products';
import { CartItem } from './CartDrawer';
import { EmailSignupForm } from './EmailSignupForm';

interface CheckoutModalProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onBackToBag: () => void;
  onOrderComplete: () => void;
}

type PaymentMethod = 'card' | 'gpay' | 'applepay';
type ShippingOption = 'standard' | 'free';

const FREE_SHIPPING_THRESHOLD = 100;
const STANDARD_SHIPPING_FEE = 6.95;

const GoogleGIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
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
);

const AppleIcon = () => (
  <svg width="14" height="16" viewBox="0 0 170 205" fill="currentColor" aria-hidden="true">
    <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.9-9.16-10.75-19.65-14.55-31.49-3.81-11.84-5.71-23.22-5.71-34.14 0-12.66 3.16-23.38 9.48-32.16 6.32-8.78 14.53-13.38 24.63-13.81 4.69 0 10.15 1.38 16.38 4.12 6.23 2.75 10.22 4.14 11.98 4.14 1.34 0 5.79-1.63 13.32-4.88 7.53-3.25 13.87-4.61 19.04-4.08 14.08 1.14 24.66 6.72 31.74 16.73-12.61 7.64-18.82 18.35-18.62 32.12.2 10.74 4.1 19.68 11.71 26.82 3.51 3.32 7.45 5.89 11.82 7.72-.94 2.78-1.94 5.44-3 7.98zM119.22 4.46c0 8.37-3.06 16.18-9.18 23.43-7.38 8.63-16.31 13.61-26.01 12.81-.13-1.01-.2-2.08-.2-3.2 0-8.04 3.49-16.66 9.68-23.72 3.09-3.54 7.01-6.48 11.77-8.83 4.75-2.35 9.25-3.65 13.5-3.89.29 1.16.44 2.29.44 3.4z" />
  </svg>
);

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  items,
  onClose,
  onBackToBag,
  onOrderComplete,
}) => {
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );
  const qualifiesForFree = subtotal >= FREE_SHIPPING_THRESHOLD;

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingOption, setShippingOption] = useState<ShippingOption>(
    qualifiesForFree ? 'free' : 'standard'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [formError, setFormError] = useState('');
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  const [confirmed, setConfirmed] = useState<{
    id: string;
    method: string;
    total: number;
    receiptEmail: string;
    shippingLabel: string;
    purchasedItems: Array<{ name: string; size: string; quantity: number }>;
  } | null>(null);

  // Reset shipping option & view state whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setShippingOption(qualifiesForFree ? 'free' : 'standard');
      setFormError('');
      setActiveStep(1);
    } else {
      setConfirmed(null);
      setPromoError('');
      setFormError('');
    }
  }, [isOpen, qualifiesForFree]);

  // Body scroll lock & Escape handler
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  // Advance indicator from 1 -> 2 when guest fields look ready
  useEffect(() => {
    if (confirmed) {
      setActiveStep(3);
      return;
    }
    const ready =
      email.includes('@') &&
      fullName.trim().length >= 2 &&
      address.trim().length >= 5 &&
      phone.trim().length >= 6;
    setActiveStep(ready ? 2 : 1);
  }, [email, fullName, address, phone, confirmed]);

  const discountAmount = promoApplied ? subtotal * 0.1 : 0;
  const effectiveSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingCost =
    shippingOption === 'free' && qualifiesForFree ? 0 : STANDARD_SHIPPING_FEE;
  const finalTotal = effectiveSubtotal + shippingCost;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'WELCOME10') {
      setPromoApplied(true);
      setPromoError('');
    } else {
      setPromoApplied(false);
      setPromoError('Invalid code. Try WELCOME10.');
    }
  };

  const completeOrder = (methodLabel: string, receiptEmailOverride?: string) => {
    const orderNum = `GM-${Math.floor(1000 + Math.random() * 9000)}`;
    const snapshot = items.map((item) => ({
      name: item.product.name,
      size: item.size,
      quantity: item.quantity,
    }));
    setConfirmed({
      id: orderNum,
      method: methodLabel,
      total: finalTotal,
      receiptEmail: receiptEmailOverride ?? (email.trim() || 'your email'),
      shippingLabel:
        shippingCost === 0
          ? 'Free Shipping (3–5 business days)'
          : 'Standard Shipping (3–5 business days)',
      purchasedItems: snapshot,
    });
    setActiveStep(3);
    onOrderComplete();
  };

  const handleExpressPay = (provider: 'Google Pay' | 'Apple Pay') => {
    setFormError('');
    completeOrder(`Paid with ${provider}`, email.trim() || undefined);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'gpay') {
      handleExpressPay('Google Pay');
      return;
    }
    if (paymentMethod === 'applepay') {
      handleExpressPay('Apple Pay');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address for your receipt.');
      return;
    }
    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter your shipping address.');
      return;
    }
    if (phone.trim().length < 6) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    if (cardNumber.replace(/\D/g, '').length < 12) {
      setFormError('Please enter a valid card number.');
      return;
    }

    setFormError('');
    completeOrder('Paid by Card (Visa / Mastercard)');
  };

  const progressSteps = [
    { num: 1, label: 'Details & Shipping' },
    { num: 2, label: 'Payment' },
    { num: 3, label: 'Confirmed' },
  ] as const;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="One-Page Checkout"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[60] bg-white overflow-y-auto"
        >
          {/* Sticky Top Bar + Block 1: Progress Steps */}
          <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-100">
            <div className="max-w-[1080px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
              {confirmed ? (
                <span className="font-display text-[13px] font-bold tracking-[0.14em] uppercase text-[#111111]">
                  GOOGLE MERCH
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onBackToBag}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-500 hover:text-[#111111] transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                  <span>Back to bag</span>
                </button>
              )}

              {/* Compact 3-Step Progress Bar */}
              <ol
                aria-label="Checkout progress"
                className="hidden sm:flex items-center gap-3 text-[12px]"
              >
                {progressSteps.map((step, idx) => {
                  const done = activeStep > step.num;
                  const current = activeStep === step.num;
                  return (
                    <li key={step.num} className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center transition-colors ${
                          done || current
                            ? 'bg-[#111111] text-white'
                            : 'bg-neutral-100 text-neutral-400'
                        }`}
                      >
                        {done ? <Check className="w-3 h-3" strokeWidth={2.5} /> : step.num}
                      </span>
                      <span
                        className={
                          current
                            ? 'font-semibold text-[#111111]'
                            : done
                            ? 'text-neutral-600'
                            : 'text-neutral-400'
                        }
                      >
                        {step.label}
                      </span>
                      {idx < progressSteps.length - 1 && (
                        <span className="text-neutral-300 mx-0.5">&rarr;</span>
                      )}
                    </li>
                  );
                })}
              </ol>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout"
                className="w-9 h-9 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-500 hover:text-[#111111] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            {/* Mobile Progress Bar */}
            <div className="sm:hidden px-4 pb-3 flex items-center justify-center gap-2 text-[11px]">
              {progressSteps.map((step, idx) => {
                const done = activeStep > step.num;
                const current = activeStep === step.num;
                return (
                  <React.Fragment key={step.num}>
                    <span
                      className={`inline-flex items-center gap-1 whitespace-nowrap ${
                        current
                          ? 'font-semibold text-[#111111]'
                          : done
                          ? 'text-neutral-600'
                          : 'text-neutral-400'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full text-[10px] font-semibold flex items-center justify-center ${
                          done || current
                            ? 'bg-[#111111] text-white'
                            : 'bg-neutral-100 text-neutral-400'
                        }`}
                      >
                        {done ? <Check className="w-2.5 h-2.5" strokeWidth={2.5} /> : step.num}
                      </span>
                      {step.num === 1 ? 'Shipping' : step.label}
                    </span>
                    {idx < progressSteps.length - 1 && (
                      <span className="text-neutral-300">&rarr;</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </header>

          {/* Main Body */}
          {confirmed ? (
            <div className="max-w-[520px] mx-auto px-5 py-16 sm:py-20 text-center flex flex-col items-center gap-5">
              <CheckCircle2 className="w-12 h-12 text-[#111111]" strokeWidth={1.5} />
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-neutral-400">
                  Order Confirmed
                </p>
                <h1 className="font-display mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-[#111111] tabular-nums">
                  {confirmed.id}
                </h1>
                <p className="mt-1 text-[13px] font-medium text-neutral-600">
                  {confirmed.method} &middot; {formatPrice(confirmed.total)}
                </p>
                {confirmed.purchasedItems.length > 0 && (
                  <ul className="mt-3 px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-[12.5px] text-neutral-700 space-y-1 text-left max-w-[380px] mx-auto">
                    {confirmed.purchasedItems.map((it, idx) => (
                      <li key={`${it.name}-${it.size}-${idx}`} className="flex items-center justify-between gap-3">
                        <span className="truncate">
                          <span className="font-medium text-[#111111] tabular-nums">{it.quantity}&times;</span>{' '}
                          {it.name} &mdash; Size {it.size}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 text-[14px] text-neutral-500 leading-relaxed max-w-[380px] mx-auto">
                  Thank you for your order. A receipt has been sent to{' '}
                  <span className="text-[#111111] font-medium">{confirmed.receiptEmail}</span>.
                  Estimated delivery: {confirmed.shippingLabel}.
                </p>
              </div>

              <div className="w-full pt-6 mt-2 border-t border-neutral-100">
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
                className="mt-2 px-9 h-12 rounded-full bg-[#111111] hover:bg-neutral-800 text-white text-[14px] font-medium transition-colors cursor-pointer"
              >
                Continue browsing
              </button>
            </div>
          ) : (
            <div className="max-w-[1080px] mx-auto px-4 sm:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* LEFT: Single Scroll Flow (Blocks 2, 3, 4) */}
              <div className="lg:col-span-7 flex flex-col gap-7">
                {/* Block 2: Express Checkout at the very top */}
                <section aria-label="Express checkout">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400 mb-3 text-center">
                    Express Checkout
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleExpressPay('Google Pay')}
                      className="h-12 rounded-full border border-neutral-300 bg-white hover:border-[#111111] active:scale-[0.99] text-[#111111] text-[14px] font-medium flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <GoogleGIcon />
                      <span>Pay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExpressPay('Apple Pay')}
                      className="h-12 rounded-full bg-black hover:bg-neutral-800 active:scale-[0.99] text-white text-[14px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    >
                      <AppleIcon />
                      <span>Pay</span>
                    </button>
                  </div>
                  <div className="relative mt-6 flex items-center">
                    <div className="flex-1 border-t border-neutral-200" />
                    <span className="px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                      Or pay as guest
                    </span>
                    <div className="flex-1 border-t border-neutral-200" />
                  </div>
                </section>

                <form id="checkout-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
                  {/* Block 3: Compact Guest Shipping Form */}
                  <section aria-labelledby="shipping-heading">
                    <div className="flex items-baseline justify-between mb-3.5">
                      <h2
                        id="shipping-heading"
                        className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#111111]"
                      >
                        1. Contact &amp; Shipping
                      </h2>
                      <span className="text-[12px] text-neutral-400">No account required</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label htmlFor="co-email" className="sr-only">
                          Email for receipt
                        </label>
                        <input
                          id="co-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email for receipt"
                          autoComplete="email"
                          required
                          className="w-full h-11 px-4 rounded-xl border border-neutral-200 focus:border-[#111111] outline-none text-[14px] text-[#111111] placeholder:text-neutral-400 bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="co-name" className="sr-only">
                          Full name
                        </label>
                        <input
                          id="co-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Full name"
                          autoComplete="name"
                          required
                          className="w-full h-11 px-4 rounded-xl border border-neutral-200 focus:border-[#111111] outline-none text-[14px] text-[#111111] placeholder:text-neutral-400 bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="co-phone" className="sr-only">
                          Phone number
                        </label>
                        <input
                          id="co-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Phone number"
                          autoComplete="tel"
                          required
                          className="w-full h-11 px-4 rounded-xl border border-neutral-200 focus:border-[#111111] outline-none text-[14px] text-[#111111] placeholder:text-neutral-400 bg-white transition-colors"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="co-address" className="sr-only">
                          Shipping address
                        </label>
                        <input
                          id="co-address"
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Street address, city, postal code"
                          autoComplete="street-address"
                          required
                          className="w-full h-11 px-4 rounded-xl border border-neutral-200 focus:border-[#111111] outline-none text-[14px] text-[#111111] placeholder:text-neutral-400 bg-white transition-colors"
                        />
                      </div>
                    </div>

                    {/* Shipping Method Selector */}
                    <div className="mt-4 flex flex-col gap-2" role="radiogroup" aria-label="Shipping method">
                      <label
                        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                          shippingOption === 'standard'
                            ? 'border-[#111111] bg-neutral-50/70'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <span className="flex items-center gap-3 text-[13.5px]">
                          <input
                            type="radio"
                            name="shipping"
                            checked={shippingOption === 'standard'}
                            onChange={() => setShippingOption('standard')}
                            className="accent-[#111111] w-4 h-4"
                          />
                          <Truck className="w-4 h-4 text-neutral-500 shrink-0" strokeWidth={1.75} />
                          <span className="font-medium text-[#111111]">
                            Standard (3–5 days)
                          </span>
                        </span>
                        <span className="text-[13.5px] font-semibold text-[#111111] tabular-nums">
                          {formatPrice(STANDARD_SHIPPING_FEE)}
                        </span>
                      </label>

                      <label
                        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-colors ${
                          qualifiesForFree
                            ? shippingOption === 'free'
                              ? 'border-[#111111] bg-neutral-50/70 cursor-pointer'
                              : 'border-neutral-200 hover:border-neutral-300 cursor-pointer'
                            : 'border-neutral-100 bg-neutral-50/50 opacity-65 cursor-not-allowed'
                        }`}
                      >
                        <span className="flex items-center gap-3 text-[13.5px]">
                          <input
                            type="radio"
                            name="shipping"
                            disabled={!qualifiesForFree}
                            checked={shippingOption === 'free' && qualifiesForFree}
                            onChange={() => setShippingOption('free')}
                            className="accent-[#111111] w-4 h-4"
                          />
                          <span className="flex flex-col">
                            <span className="font-medium text-[#111111]">
                              Free Shipping (Orders $100+)
                            </span>
                            {!qualifiesForFree && (
                              <span className="text-[11.5px] text-neutral-500 tabular-nums">
                                Add {formatPrice(remainingForFree)} more to unlock
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="text-[13.5px] font-semibold text-[#111111]">
                          Free
                        </span>
                      </label>
                    </div>
                  </section>

                  {/* Block 4: Payment & Final Pay CTA */}
                  <section aria-labelledby="payment-heading" className="pt-2 border-t border-neutral-100">
                    <h2
                      id="payment-heading"
                      className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#111111] mb-3.5"
                    >
                      2. Payment
                    </h2>

                    <div className="flex flex-col gap-2" role="radiogroup" aria-label="Payment method">
                      <label
                        className={`flex flex-col rounded-xl border transition-colors ${
                          paymentMethod === 'card'
                            ? 'border-[#111111] bg-neutral-50/50'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between px-4 py-3 cursor-pointer">
                          <span className="flex items-center gap-3 text-[13.5px] font-medium text-[#111111]">
                            <input
                              type="radio"
                              name="payment"
                              checked={paymentMethod === 'card'}
                              onChange={() => setPaymentMethod('card')}
                              className="accent-[#111111] w-4 h-4"
                            />
                            <CreditCard className="w-4 h-4 text-neutral-500" strokeWidth={1.75} />
                            <span>Card (Visa / Mastercard)</span>
                          </span>
                        </div>

                        {paymentMethod === 'card' && (
                          <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardNumber}
                              onChange={(e) => setCardNumber(e.target.value)}
                              placeholder="Card number (1234 5678 9012 3456)"
                              aria-label="Card number"
                              autoComplete="cc-number"
                              className="col-span-2 h-10 px-3.5 rounded-lg border border-neutral-200 focus:border-[#111111] outline-none text-[13.5px] bg-white tabular-nums"
                            />
                            <input
                              type="text"
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              placeholder="MM / YY"
                              aria-label="Expiration date"
                              className="h-10 px-3.5 rounded-lg border border-neutral-200 focus:border-[#111111] outline-none text-[13.5px] bg-white tabular-nums"
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value)}
                              placeholder="CVC"
                              aria-label="Security code"
                              className="h-10 px-3.5 rounded-lg border border-neutral-200 focus:border-[#111111] outline-none text-[13.5px] bg-white tabular-nums"
                            />
                          </div>
                        )}
                      </label>

                      <label
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                          paymentMethod === 'gpay'
                            ? 'border-[#111111] bg-neutral-50/70'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === 'gpay'}
                          onChange={() => setPaymentMethod('gpay')}
                          className="accent-[#111111] w-4 h-4"
                        />
                        <GoogleGIcon />
                        <span className="text-[13.5px] font-medium text-[#111111]">
                          Google Pay
                        </span>
                      </label>

                      <label
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                          paymentMethod === 'applepay'
                            ? 'border-[#111111] bg-neutral-50/70'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === 'applepay'}
                          onChange={() => setPaymentMethod('applepay')}
                          className="accent-[#111111] w-4 h-4"
                        />
                        <AppleIcon />
                        <span className="text-[13.5px] font-medium text-[#111111]">
                          Apple Pay
                        </span>
                      </label>
                    </div>

                    {formError && (
                      <p role="alert" className="mt-3 text-[12.5px] text-red-600">
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="mt-5 w-full h-12 rounded-full bg-[#111111] hover:bg-neutral-800 active:scale-[0.99] text-white text-[14.5px] font-medium tracking-[0.01em] transition-all cursor-pointer tabular-nums shadow-[0_6px_18px_rgba(17,17,17,0.14)]"
                    >
                      Pay now &mdash; {formatPrice(finalTotal)}
                    </button>

                    <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[12px] text-neutral-500">
                      <Lock className="w-3.5 h-3.5 text-neutral-400" strokeWidth={1.75} />
                      <span>SSL Secured</span>
                      <span className="text-neutral-300">&middot;</span>
                      <RefreshCw className="w-3.5 h-3.5 text-neutral-400" strokeWidth={1.75} />
                      <span>Free 30-day size exchange</span>
                    </p>
                  </section>
                </form>
              </div>

              {/* RIGHT: Clean Minimal Order Summary */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl bg-neutral-50/80 border border-neutral-100 p-5 sm:p-6">
                <h2 className="font-display text-[15px] font-semibold text-[#111111] mb-4">
                  Order Summary ({items.reduce((s, i) => s + i.quantity, 0)})
                </h2>

                <ul className="divide-y divide-neutral-200/70 max-h-[300px] overflow-y-auto pr-1">
                  {items.map((item) => (
                    <li key={item.key} className="py-3 first:pt-0 flex items-center gap-3">
                      <div className="relative w-14 h-16 rounded-lg bg-white p-1.5 border border-neutral-100 shrink-0 flex items-center justify-center">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className={`w-full h-full object-contain ${
                            item.product.isLightTone ? 'garment-blend-light' : 'garment-blend'
                          }`}
                        />
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#111111] text-white text-[10.5px] font-semibold flex items-center justify-center tabular-nums">
                          {item.quantity}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium text-[#111111] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-[11.5px] text-neutral-500">
                          Size {item.size} &middot; {item.product.color}
                        </p>
                      </div>
                      <span className="text-[13px] font-medium text-[#111111] tabular-nums shrink-0">
                        {formatPrice(item.product.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Optional Promo Code (supports WELCOME10) */}
                <form onSubmit={handleApplyPromo} className="mt-4 pt-4 border-t border-neutral-200/70 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      if (promoError) setPromoError('');
                    }}
                    placeholder="Promo code (e.g. WELCOME10)"
                    aria-label="Promo code"
                    className="flex-1 h-9 px-3 rounded-lg border border-neutral-200 bg-white text-[12.5px] focus:border-[#111111] outline-none uppercase placeholder:normal-case"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg border border-neutral-300 bg-white hover:border-[#111111] text-[12.5px] font-medium text-[#111111] transition-colors cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </form>
                {promoError && (
                  <p className="mt-1.5 text-[11.5px] text-red-600">{promoError}</p>
                )}
                {promoApplied && (
                  <p className="mt-1.5 text-[11.5px] text-[#111111] font-medium">
                    WELCOME10 applied (10% off)
                  </p>
                )}

                <div className="mt-4 pt-4 border-t border-neutral-200/70 space-y-2 text-[13px]">
                  <div className="flex justify-between text-neutral-500">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#111111]">{formatPrice(subtotal)}</span>
                  </div>
                  {promoApplied && (
                    <div className="flex justify-between text-[#111111]">
                      <span>Discount (10%)</span>
                      <span className="tabular-nums">&minus;{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-500">
                    <span>Shipping</span>
                    <span className="tabular-nums font-medium text-[#111111]">
                      {shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-500">
                    <span>Tax</span>
                    <span className="text-[#111111]">Included</span>
                  </div>
                  <div className="pt-2.5 border-t border-neutral-200/70 flex justify-between items-baseline">
                    <span className="text-[14px] font-semibold text-[#111111]">Total</span>
                    <span className="font-display text-[20px] font-semibold text-[#111111] tabular-nums">
                      {formatPrice(finalTotal)}
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
