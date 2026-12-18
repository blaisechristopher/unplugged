import type { Transition } from 'framer-motion';
import type { AppTab } from '../types/offscreen';

// Material You / Google Pixel Motion Tokens
export const PIXEL_EASE: [number, number, number, number] = [0.2, 0.0, 0.0, 1.0];

export const PIXEL_SPRING: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 28,
  mass: 0.9,
};

export const PIXEL_SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 440,
  damping: 26,
  mass: 0.8,
};

export const PIXEL_TAP = { scale: 0.96 };
export const PIXEL_HOVER = { y: -2 };

export const TAB_ORDER: AppTab[] = ['quest', 'explore', 'friends', 'timer', 'scrapbook'];

export function getTabDirection(from: AppTab, to: AppTab): number {
  const fromIdx = TAB_ORDER.indexOf(from);
  const toIdx = TAB_ORDER.indexOf(to);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return 0;
  return toIdx > fromIdx ? 1 : -1;
}

export function getStaggerDelay(index: number, stepSeconds = 0.03, maxSeconds = 0.36): number {
  if (index <= 0) return 0;
  return Math.min(index * stepSeconds, maxSeconds);
}

export interface WavyArcOptions {
  cx: number;
  cy: number;
  radius: number;
  progress: number;
  amplitude?: number;
  phase?: number;
  waves?: number;
}

export function buildWavyArcPath({
  cx,
  cy,
  radius,
  progress,
  amplitude = 3.5,
  phase = 0,
  waves = 18,
}: WavyArcOptions): string {
  const clamped = Math.min(1, Math.max(0, progress));
  if (clamped <= 0.0005) {
    return '';
  }

  const sweep = clamped * Math.PI * 2;
  const steps = Math.max(16, Math.ceil(220 * clamped));
  const parts: string[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * sweep;
    const waveOffset = amplitude !== 0 ? amplitude * Math.sin(waves * theta - phase) : 0;
    const r = radius + waveOffset;
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  if (clamped >= 0.9995) {
    parts.push('Z');
  }

  return parts.join(' ');
}
