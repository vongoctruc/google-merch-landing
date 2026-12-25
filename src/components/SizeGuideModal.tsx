import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { ProductCategory } from '../data/products';

interface SizeGuideModalProps {
  isOpen: boolean;
  category: ProductCategory;
  onClose: () => void;
}

interface SizeRow {
  size: string;
  chestIn: string;
  lengthIn: string;
  shoulderIn: string;
  chestCm: string;
  lengthCm: string;
  shoulderCm: string;
}

const TEE_SIZES: SizeRow[] = [
  { size: 'XS', chestIn: '34–36', lengthIn: '26.5', shoulderIn: '16.5', chestCm: '86–91', lengthCm: '67', shoulderCm: '42' },
  { size: 'SM', chestIn: '36–38', lengthIn: '27.5', shoulderIn: '17.3', chestCm: '91–97', lengthCm: '70', shoulderCm: '44' },
  { size: 'MD', chestIn: '39–41', lengthIn: '28.5', shoulderIn: '18.1', chestCm: '99–104', lengthCm: '72', shoulderCm: '46' },
  { size: 'LG', chestIn: '42–44', lengthIn: '29.5', shoulderIn: '18.9', chestCm: '107–112', lengthCm: '75', shoulderCm: '48' },
  { size: 'XL', chestIn: '45–48', lengthIn: '30.5', shoulderIn: '19.7', chestCm: '114–122', lengthCm: '77', shoulderCm: '50' },
  { size: '2XL', chestIn: '49–52', lengthIn: '31.5', shoulderIn: '20.5', chestCm: '124–132', lengthCm: '80', shoulderCm: '52' },
  { size: '3XL', chestIn: '53–56', lengthIn: '32.5', shoulderIn: '21.3', chestCm: '135–142', lengthCm: '83', shoulderCm: '54' },
];

const FLEECE_SIZES: SizeRow[] = [
  { size: 'XS', chestIn: '38–40', lengthIn: '25.5', shoulderIn: '18.1', chestCm: '97–102', lengthCm: '65', shoulderCm: '46' },
  { size: 'SM', chestIn: '41–43', lengthIn: '26.5', shoulderIn: '18.9', chestCm: '104–109', lengthCm: '67', shoulderCm: '48' },
  { size: 'MD', chestIn: '44–46', lengthIn: '27.5', shoulderIn: '19.7', chestCm: '112–117', lengthCm: '70', shoulderCm: '50' },
  { size: 'LG', chestIn: '47–49', lengthIn: '28.5', shoulderIn: '20.5', chestCm: '119–124', lengthCm: '72', shoulderCm: '52' },
  { size: 'XL', chestIn: '50–53', lengthIn: '29.5', shoulderIn: '21.3', chestCm: '127–135', lengthCm: '75', shoulderCm: '54' },
  { size: '2XL', chestIn: '54–57', lengthIn: '30.5', shoulderIn: '22.0', chestCm: '137–145', lengthCm: '77', shoulderCm: '56' },
  { size: '3XL', chestIn: '58–61', lengthIn: '31.5', shoulderIn: '22.8', chestCm: '147–155', lengthCm: '80', shoulderCm: '58' },
];

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  category,
  onClose,
}) => {
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const isLayering =
    category === 'Sweatshirts & Hoodies' || category === 'Outerwear';
  const rows = isLayering ? FLEECE_SIZES : TEE_SIZES;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-2xl bg-white border border-neutral-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
              <div>
                <h3 className="font-display text-[17px] font-semibold text-[#111111]">
                  Size Guide
                </h3>
                <p className="text-[12px] text-neutral-500 mt-0.5">
                  {isLayering
                    ? 'Sweatshirts, Hoodies & Outerwear (Unisex)'
                    : 'Tees, Polos & Shirts (Unisex)'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close size guide"
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-500 hover:text-[#111111] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[12.5px] text-neutral-500">
                  Between sizes? Size up for a relaxed drape.
                </p>
                <div className="inline-flex rounded-full border border-neutral-200 p-0.5 text-[11.5px] font-medium shrink-0">
                  {(['cm', 'in'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`px-2.5 py-1 rounded-full uppercase transition-colors cursor-pointer ${
                        unit === u
                          ? 'bg-[#141414] text-white'
                          : 'text-neutral-500 hover:text-[#111111]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-[0.08em] text-neutral-400">
                      <th className="py-2.5 text-left font-medium">Size</th>
                      <th className="py-2.5 text-right font-medium">
                        Chest ({unit})
                      </th>
                      <th className="py-2.5 text-right font-medium">
                        Length ({unit})
                      </th>
                      <th className="py-2.5 text-right font-medium">
                        Shoulder ({unit})
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {rows.map((row) => (
                      <tr key={row.size} className="hover:bg-neutral-50/70">
                        <td className="py-2.5 font-medium text-[#111111]">
                          {row.size}
                        </td>
                        <td className="py-2.5 text-right text-neutral-600">
                          {unit === 'cm' ? row.chestCm : row.chestIn}
                        </td>
                        <td className="py-2.5 text-right text-neutral-600">
                          {unit === 'cm' ? row.lengthCm : row.lengthIn}
                        </td>
                        <td className="py-2.5 text-right text-neutral-600">
                          {unit === 'cm' ? row.shoulderCm : row.shoulderIn}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 pt-3 border-t border-neutral-100 text-[12px] text-neutral-500">
                Free 30-day size exchange if the fit isn&apos;t quite right.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
