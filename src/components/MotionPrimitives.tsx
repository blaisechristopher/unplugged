import React, { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { PIXEL_EASE } from '../utils/motion';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  formatLocale?: boolean;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  suffix = '',
  formatLocale = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      prevRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startValue = prevRef.current;
    prevRef.current = value;

    const controls = animate(startValue, value, {
      duration: 0.65,
      ease: PIXEL_EASE,
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  const factor = Math.pow(10, decimals);
  const rounded = Math.round(displayValue * factor) / factor;
  const formatted =
    decimals > 0
      ? Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(decimals)
      : formatLocale
        ? Math.round(rounded).toLocaleString()
        : String(Math.round(rounded));

  return (
    <>
      {formatted}
      {suffix}
    </>
  );
};

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}
