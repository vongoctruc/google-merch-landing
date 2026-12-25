import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';

interface EmailSignupFormProps {
  compact?: boolean;
  heading?: string;
  subtext?: string;
  buttonLabel?: string;
}

const EMAIL_STORAGE_KEY = 'google-merch-newsletter-email';

export const EmailSignupForm: React.FC<EmailSignupFormProps> = ({
  compact = false,
  heading,
  subtext,
  buttonLabel = 'Get 10% off your first apparel order',
}) => {
  const [email, setEmail] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(EMAIL_STORAGE_KEY);
      if (saved) setSubmittedEmail(saved);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmittedEmail(trimmed);
    setEmail('');
    try {
      localStorage.setItem(EMAIL_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage quota errors
    }
  };

  if (submittedEmail) {
    return (
      <div
        className={`flex flex-col items-center text-center ${
          compact ? 'py-2' : 'py-2'
        }`}
      >
        <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#111111]">
          <span className="w-5 h-5 rounded-full bg-[#34A853] text-white flex items-center justify-center shrink-0">
            <Check className="w-3 h-3" strokeWidth={2.5} />
          </span>
          <span>You&apos;re subscribed</span>
        </div>
        <p className="mt-1.5 text-[12.5px] text-neutral-500">
          {compact ? '10% off your next order:' : '10% off your first apparel order:'}{' '}
          <span className="font-mono font-semibold tracking-[0.06em] text-[#111111] bg-neutral-100 px-2 py-0.5 rounded">
            WELCOME10
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className={compact ? 'w-full text-left' : 'w-full max-w-[760px] mx-auto text-center'}>
      {heading && (
        <h3
          className={
            compact
              ? 'text-[13.5px] font-semibold text-[#111111]'
              : 'font-serif-editorial text-[clamp(1.5rem,2.6vw,2rem)] font-medium tracking-[-0.02em] text-[#141414]'
          }
        >
          {heading}
        </h3>
      )}
      {subtext && (
        <p
          className={
            compact
              ? 'mt-1 text-[12px] text-neutral-500 leading-relaxed'
              : 'mt-1.5 text-[13.5px] text-neutral-500'
          }
        >
          {subtext}
        </p>
      )}
      <form
        onSubmit={handleSubmit}
        noValidate
        className={`mt-3.5 flex flex-col ${
          compact ? 'gap-2' : 'sm:flex-row items-stretch sm:items-center gap-2.5'
        }`}
      >
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError('');
          }}
          placeholder="you@example.com"
          aria-label="Email address"
          className={`flex-1 bg-white border border-neutral-200 focus:border-[#4285F4] focus:ring-2 focus:ring-[#4285F4]/15 outline-none text-[#111111] placeholder:text-neutral-400 transition-all rounded-full ${
            compact ? 'h-10 px-4 text-[13px]' : 'h-11 px-5 text-[13.5px]'
          }`}
        />
        <button
          type="submit"
          className={`rounded-full bg-[#4285F4] hover:bg-[#3367D6] active:scale-[0.99] text-white font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_14px_rgba(66,133,244,0.28)] ${
            compact
              ? 'h-10 px-4 text-[12px]'
              : 'h-11 px-6 text-[13px]'
          }`}
        >
          {buttonLabel}
        </button>
      </form>
      {error && (
        <p
          role="alert"
          className={`mt-1.5 text-[12px] text-red-600 ${compact ? 'text-left' : 'text-center'}`}
        >
          {error}
        </p>
      )}
    </div>
  );
};
