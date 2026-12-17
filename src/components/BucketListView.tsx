import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { BucketCategory, BucketItem } from '../types/offscreen';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_SPRING_SNAPPY,
  PIXEL_TAP,
} from '../utils/motion';
import { formatJournalDate, validateBucketItemInput } from '../utils/offscreenLogic';

interface BucketListViewProps {
  items: BucketItem[];
  onAddItem: (title: string, category: BucketCategory) => Promise<void>;
  onCheckOffToMemory: (item: BucketItem) => void;
  onDeleteItem: (id: string) => void;
}

const CATEGORIES: BucketCategory[] = [
  'Skill to Learn',
  'Book & Media',
  'Neighborhood',
  'Hangout',
];

export const BucketListView: React.FC<BucketListViewProps> = ({
  items,
  onAddItem,
  onCheckOffToMemory,
  onDeleteItem,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BucketCategory>('Skill to Learn');
  const [filterCategory, setFilterCategory] = useState<'All' | BucketCategory>('All');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bouncingId, setBouncingId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (filterCategory === 'All') return items;
    return items.filter((item) => item.category === filterCategory);
  }, [items, filterCategory]);

  const activeItems = useMemo(
    () => filteredItems.filter((item) => !item.completed),
    [filteredItems],
  );
  const completedItems = useMemo(
    () => filteredItems.filter((item) => item.completed),
    [filteredItems],
  );

  const handleCheckBounce = (item: BucketItem) => {
    setBouncingId(item.id);
    window.setTimeout(() => {
      setBouncingId((curr) => (curr === item.id ? null : curr));
      onCheckOffToMemory(item);
    }, 170);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateBucketItemInput(title, category);
    if (err) {
      setError(err);
      return;
    }

    try {
      setSubmitting(true);
      await onAddItem(title.trim(), category);
      setTitle('');
      setError(null);
    } catch (submitErr) {
      setError(submitErr instanceof Error ? submitErr.message : 'Unable to save item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="bucket-heading" className="space-y-8">
      <div className="space-y-2">
        <h1
          id="bucket-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
          style={{ textWrap: 'balance' }}
        >
          IRL Bucket List
        </h1>
        <p className="text-sm sm:text-base text-[#6E6A63] max-w-xl">
          Collect skills to learn, books to read, and nearby neighborhood adventures. Checking one off logs it straight into your Scrapbook.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Bucket Goal Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
        >
          <h2 className="font-editorial text-xl font-semibold text-[#1C1B18]">
            Add a goal
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="bucket-title-input" className="block text-xs font-semibold text-[#6E6A63]">
              What do you want to try?
            </label>
            <input
              id="bucket-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Fold 50 origami cranes"
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bucket-category-select" className="block text-xs font-semibold text-[#6E6A63]">
              Category
            </label>
            <select
              id="bucket-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as BucketCategory)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#D96B43]">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={submitting}
            whileHover={submitting ? undefined : PIXEL_HOVER}
            whileTap={submitting ? undefined : PIXEL_TAP}
            transition={PIXEL_SPRING}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Adding...' : 'Add to Bucket List'}</span>
          </motion.button>
        </form>

        {/* Checklist Area */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter bucket list by category">
            {(['All', ...CATEGORIES] as const).map((cat) => {
              const active = filterCategory === cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterCategory(cat)}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className={`relative min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    active
                      ? 'text-[#FAF8F5]'
                      : 'bg-white text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="bucket-filter-pill"
                      transition={PIXEL_SPRING}
                      className="absolute inset-0 rounded-xl bg-[#1C1B18]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="bg-white border border-[#E8E4DC] rounded-2xl shadow-[0_2px_12px_rgba(28,27,24,0.04)] divide-y divide-[#E8E4DC] overflow-hidden">
            {activeItems.length === 0 && completedItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#6E6A63]">
                No bucket list goals in this category yet. Add your first one on the left!
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {activeItems.map((item, idx) => {
                  const isBouncing = bouncingId === item.id;
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 20, height: 0, overflow: 'hidden' }}
                      transition={{
                        duration: 0.26,
                        delay: getStaggerDelay(idx, 0.03, 0.36),
                        ease: PIXEL_EASE,
                      }}
                      className="p-4 sm:p-5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <motion.button
                          type="button"
                          onClick={() => handleCheckBounce(item)}
                          aria-label={`Complete "${item.title}" and log memory`}
                          whileTap={{ scale: 0.9 }}
                          transition={PIXEL_SPRING_SNAPPY}
                          className="mt-0.5 min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center group cursor-pointer shrink-0"
                        >
                          <motion.span
                            animate={
                              isBouncing
                                ? { scale: [1, 1.28, 0.94, 1] }
                                : { scale: 1 }
                            }
                            transition={{ duration: 0.22, ease: PIXEL_EASE }}
                            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${
                              isBouncing
                                ? 'border-[#2D4F3E] bg-[#2D4F3E]'
                                : 'border-[#D96B43] group-hover:bg-[#D96B43]/15'
                            }`}
                          >
                            <Check
                              className={`w-3.5 h-3.5 transition-opacity ${
                                isBouncing
                                  ? 'text-white opacity-100'
                                  : 'text-[#D96B43] opacity-0 group-hover:opacity-100'
                              }`}
                            />
                          </motion.span>
                        </motion.button>

                        <div className="min-w-0 space-y-1 py-1">
                          <p className="text-sm sm:text-base font-medium text-[#1C1B18] leading-snug">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#6E6A63]">
                            {item.category} · Tap box to log memory
                          </p>
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Delete bucket list item "${item.title}"`}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#D96B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </motion.div>
                  );
                })}

                {completedItems.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 20, height: 0, overflow: 'hidden' }}
                    transition={{
                      duration: 0.26,
                      delay: getStaggerDelay(activeItems.length + idx, 0.03, 0.36),
                      ease: PIXEL_EASE,
                    }}
                    className="p-4 sm:p-5 flex items-center justify-between gap-3 bg-[#FAF8F5]/60"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <motion.div
                        initial={{ scale: 0.65 }}
                        animate={{ scale: 1 }}
                        transition={PIXEL_SPRING_SNAPPY}
                        className="mt-2.5 ml-0.5 w-6 h-6 rounded-lg bg-[#2D4F3E] text-white flex items-center justify-center shrink-0"
                        aria-label="Completed"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </motion.div>
                      <div className="min-w-0 space-y-1 py-1">
                        <p className="text-sm sm:text-base font-medium text-[#6E6A63] line-through leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#2D4F3E]">
                          {item.category} · Completed{' '}
                          {item.completedAt ? formatJournalDate(item.completedAt) : ''}
                        </p>
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete completed bucket list item "${item.title}"`}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#D96B43] hover:bg-white transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </motion.button>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
