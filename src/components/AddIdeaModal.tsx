import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { VibeCategory, WhereLocation } from '../types/offscreen';
import { PIXEL_EASE, PIXEL_HOVER, PIXEL_SPRING, PIXEL_TAP } from '../utils/motion';
import { validateCustomIdeaInput } from '../utils/offscreenLogic';
import { useIsMobileViewport } from './MotionPrimitives';

interface AddIdeaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (payload: {
    title: string;
    where: WhereLocation;
    vibe: VibeCategory;
    durationMinutes: number;
  }) => Promise<void>;
}

const WHERE_CHOICES: WhereLocation[] = ['At Home', 'Outside', 'With Friends'];
const VIBE_CHOICES: VibeCategory[] = ['Creative', 'Outdoors', 'Social', 'Cozy Solo', 'Active'];

export const AddIdeaModal: React.FC<AddIdeaModalProps> = ({ isOpen, onClose, onAdd }) => {
  const isMobile = useIsMobileViewport();
  const [title, setTitle] = useState('');
  const [where, setWhere] = useState<WhereLocation>('At Home');
  const [vibe, setVibe] = useState<VibeCategory>('Creative');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setWhere('At Home');
      setVibe('Creative');
      setDurationMinutes(30);
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCustomIdeaInput({ title, where, vibe, durationMinutes });
    if (err) {
      setError(err);
      return;
    }

    try {
      setSaving(true);
      await onAdd({
        title: title.trim(),
        where,
        vibe,
        durationMinutes: Math.round(durationMinutes),
      });
      onClose();
    } catch (submitErr) {
      setError(submitErr instanceof Error ? submitErr.message : 'Unable to save activity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="add-idea-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: PIXEL_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-[#1C1B18]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-idea-title"
        >
          <motion.div
            key="add-idea-sheet"
            initial={
              isMobile
                ? { y: '100%' }
                : { opacity: 0, scale: 0.94, y: 14 }
            }
            animate={
              isMobile
                ? { y: 0 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              isMobile
                ? { y: '100%' }
                : { opacity: 0, scale: 0.95, y: 8 }
            }
            transition={PIXEL_SPRING}
            className="w-full sm:max-w-lg bg-white border border-[#E8E4DC] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 shadow-[0_16px_48px_rgba(28,27,24,0.16)] space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#E8E4DC] mx-auto -mt-2 mb-1" aria-hidden="true" />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 id="add-idea-title" className="font-editorial text-2xl font-semibold text-[#1C1B18]">
                  Add Your Own Side Quest
                </h2>
                <p className="text-xs text-[#6E6A63]">
                  Keep it screen-free, budget-friendly, and easy to start anytime.
                </p>
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close Add Idea dialog"
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="idea-title" className="block text-xs font-semibold text-[#6E6A63]">
                  Activity description
                </label>
                <input
                  id="idea-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g., Make pressed-flower bookmarks from backyard leaves"
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="idea-where" className="block text-xs font-semibold text-[#6E6A63]">
                    Where
                  </label>
                  <select
                    id="idea-where"
                    value={where}
                    onChange={(e) => setWhere(e.target.value as WhereLocation)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                  >
                    {WHERE_CHOICES.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="idea-vibe" className="block text-xs font-semibold text-[#6E6A63]">
                    Vibe
                  </label>
                  <select
                    id="idea-vibe"
                    value={vibe}
                    onChange={(e) => setVibe(e.target.value as VibeCategory)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                  >
                    {VIBE_CHOICES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="idea-duration" className="block text-xs font-semibold text-[#6E6A63]">
                  Estimated minutes
                </label>
                <input
                  id="idea-duration"
                  type="number"
                  min={5}
                  max={480}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 20)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm tabular-nums text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#D96B43]">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <motion.button
                  type="button"
                  onClick={onClose}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#E8E4DC] bg-white text-sm font-medium text-[#6E6A63] hover:text-[#1C1B18] cursor-pointer"
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={saving}
                  whileHover={saving ? undefined : PIXEL_HOVER}
                  whileTap={saving ? undefined : PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] flex-1 px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold transition-colors duration-200 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Adding...' : 'Save Idea'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
