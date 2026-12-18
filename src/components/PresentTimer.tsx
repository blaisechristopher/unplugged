import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Play, Pause, CheckCircle2, RotateCcw, Compass, Clock } from 'lucide-react';
import type { ActiveSession, Activity, TimerPresetMinutes } from '../types/offscreen';
import { formatHoursMinutesLong, isFourHourNoticeActive } from '../utils/activeSessionLogic';
import {
  buildWavyArcPath,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { formatClockSeconds } from '../utils/offscreenLogic';

export type { TimerPresetMinutes };

interface PresentTimerProps {
  quest: Activity | null;
  activeSession?: ActiveSession | null;
  customSessionTitle: string;
  onChangeCustomTitle: (val: string) => void;
  goalMinutes: TimerPresetMinutes;
  onSelectGoal: (minutes: TimerPresetMinutes) => void;
  elapsedSeconds: number;
  isRunning: boolean;
  hasStarted: boolean;
  onStartOrResume: () => void;
  onPause: () => void;
  onReset: () => void;
  onCompleteSession: () => void;
  onPickQuestFromRoulette: () => void;
}

const PRESETS: { label: string; minutes: TimerPresetMinutes }[] = [
  { label: '20m', minutes: 20 },
  { label: '45m', minutes: 45 },
  { label: '1h', minutes: 60 },
  { label: '2h', minutes: 120 },
  { label: 'Open-Ended', minutes: null },
];

export const PresentTimer: React.FC<PresentTimerProps> = ({
  quest,
  activeSession,
  customSessionTitle,
  onChangeCustomTitle,
  goalMinutes,
  onSelectGoal,
  elapsedSeconds,
  isRunning,
  hasStarted,
  onStartOrResume,
  onPause,
  onReset,
  onCompleteSession,
  onPickQuestFromRoulette,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const effectiveGoalMinutes = activeSession ? activeSession.goalMinutes : goalMinutes;
  const targetSeconds = effectiveGoalMinutes ? effectiveGoalMinutes * 60 : null;
  const remainingSeconds = targetSeconds !== null ? Math.max(0, targetSeconds - elapsedSeconds) : elapsedSeconds;
  const displayTime = formatClockSeconds(remainingSeconds);
  const progressRatio =
    targetSeconds && targetSeconds > 0
      ? Math.min(1, elapsedSeconds / targetSeconds)
      : Math.min(1, (elapsedSeconds % 3600) / 3600);
  const visualTargetProgress = hasStarted ? Math.max(0.08, progressRatio) : progressRatio;

  const radius = 92;
  const isGoalReached = targetSeconds !== null && elapsedSeconds >= targetSeconds;
  const elapsedMs = elapsedSeconds * 1000;
  const showFourHourBanner = hasStarted && isFourHourNoticeActive(elapsedMs);

  const wavePathRef = useRef<SVGPathElement | null>(null);
  const animStateRef = useRef({
    progress: visualTargetProgress,
    amplitude: isRunning ? 3.5 : 0,
    phase: 0,
    lastTime: 0,
  });
  const targetsRef = useRef({
    progress: visualTargetProgress,
    isRunning,
    reduceMotion: Boolean(shouldReduceMotion),
  });

  targetsRef.current = {
    progress: visualTargetProgress,
    isRunning,
    reduceMotion: Boolean(shouldReduceMotion),
  };

  useEffect(() => {
    const pathEl = wavePathRef.current;
    if (!pathEl) return;

    if (shouldReduceMotion) {
      const staticAmp = isRunning ? 2.5 : 0;
      pathEl.setAttribute(
        'd',
        buildWavyArcPath({
          cx: 106,
          cy: 106,
          radius,
          progress: visualTargetProgress,
          amplitude: staticAmp,
          phase: 0,
          waves: 18,
        }),
      );
      return;
    }

    let rafId = 0;
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const state = animStateRef.current;
      const targets = targetsRef.current;
      const dt = state.lastTime ? Math.min(0.05, (now - state.lastTime) / 1000) : 0.016;
      state.lastTime = now;

      const targetAmp = targets.isRunning ? 3.5 : 0;
      const ampEase = 1 - Math.exp(-11 * dt);
      const progEase = 1 - Math.exp((targets.progress === 0 ? -14 : -9) * dt);

      state.amplitude += (targetAmp - state.amplitude) * ampEase;
      state.progress += (targets.progress - state.progress) * progEase;

      if (Math.abs(targetAmp - state.amplitude) < 0.02) {
        state.amplitude = targetAmp;
      }
      if (Math.abs(targets.progress - state.progress) < 0.002) {
        state.progress = targets.progress;
      }

      if (targets.isRunning || state.amplitude > 0.08) {
        state.phase = (state.phase + dt * 4.2) % (Math.PI * 200);
      }

      const d = buildWavyArcPath({
        cx: 106,
        cy: 106,
        radius,
        progress: state.progress,
        amplitude: state.amplitude,
        phase: state.phase,
        waves: 18,
      });
      pathEl.setAttribute('d', d);

      const settled =
        !targets.isRunning &&
        state.amplitude === 0 &&
        state.progress === targets.progress;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        state.lastTime = 0;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      animStateRef.current.lastTime = 0;
    };
  }, [isRunning, visualTargetProgress, shouldReduceMotion, radius]);

  return (
    <section aria-labelledby="timer-heading" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1
            id="timer-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
            style={{ textWrap: 'balance' }}
          >
            Present Mode
          </h1>
          <p className="text-sm sm:text-base text-[#6E6A63] max-w-xl">
            Choose your offline window, start the clock, and set your phone face-down until you&apos;re ready to log the moment.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={onPickQuestFromRoulette}
          whileHover={PIXEL_HOVER}
          whileTap={PIXEL_TAP}
          transition={PIXEL_SPRING}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8E4DC] bg-white hover:bg-[#FAF8F5] text-sm font-medium text-[#1C1B18] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4 text-[#D96B43]" />
          <span>{quest ? 'Swap Quest' : 'Pick from Roulette'}</span>
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Active Quest & Duration Setup */}
        <div className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
              Current Offline Activity
            </span>

            {quest ? (
              <div className="space-y-2">
                <div className="text-xs text-[#6E6A63] flex items-center gap-1.5">
                  <span>{quest.where}</span>
                  <span aria-hidden="true">·</span>
                  <span>{quest.vibe}</span>
                </div>
                <h2 className="font-editorial text-2xl leading-snug text-[#1C1B18]">
                  {quest.title}
                </h2>
              </div>
            ) : activeSession ? (
              <div className="space-y-2">
                <div className="text-xs text-[#6E6A63] flex items-center gap-1.5">
                  <span>{activeSession.where}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSession.vibe}</span>
                </div>
                <h2 className="font-editorial text-2xl leading-snug text-[#1C1B18]">
                  {activeSession.questTitle}
                </h2>
              </div>
            ) : (
              <div className="space-y-2">
                <label
                  htmlFor="custom-session-input"
                  className="block text-sm font-medium text-[#1C1B18]"
                >
                  What are you stepping away to do?
                </label>
                <input
                  id="custom-session-input"
                  type="text"
                  value={customSessionTitle}
                  onChange={(e) => onChangeCustomTitle(e.target.value)}
                  placeholder="e.g., Read on the porch with tea"
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                />
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E8E4DC]">
            <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
              Goal Duration
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Select focus duration">
              {PRESETS.map((preset) => {
                const active = effectiveGoalMinutes === preset.minutes;
                const disabled = hasStarted && isRunning;
                return (
                  <motion.button
                    key={preset.label}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onSelectGoal(preset.minutes)}
                    whileHover={disabled ? undefined : PIXEL_HOVER}
                    whileTap={disabled ? undefined : PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className={`relative min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium tabular-nums whitespace-nowrap transition-colors duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      active
                        ? 'text-[#FAF8F5]'
                        : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="timer-preset-pill"
                        transition={PIXEL_SPRING}
                        className="absolute inset-0 rounded-xl bg-[#1C1B18]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{preset.label}</span>
                  </motion.button>
                );
              })}
            </div>
            {hasStarted && isRunning && (
              <p className="text-xs text-[#6E6A63]">
                Pause or reset the timer to change the goal duration.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Minimalist Focus Dial */}
        <div className="lg:col-span-7 bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-[0_6px_28px_rgba(28,27,24,0.05)] flex flex-col items-center justify-center text-center space-y-6">
          <div className="relative w-56 h-56 flex items-center justify-center">
            {/* Gentle concentric breathing halo & ripple while active */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={
                isRunning
                  ? {
                      scale: [1, 1.07, 1],
                      opacity: [0.35, 0.75, 0.35],
                    }
                  : { scale: 1, opacity: 0 }
              }
              transition={
                isRunning
                  ? {
                      duration: 2.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
                  : { duration: 0.3, ease: PIXEL_EASE }
              }
              className={`absolute inset-3 rounded-full pointer-events-none ${
                isGoalReached ? 'bg-[#2D4F3E]/12' : 'bg-[#D96B43]/12'
              }`}
            />
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={
                isRunning
                  ? {
                      scale: [1, 1.15, 1],
                      opacity: [0.24, 0, 0.24],
                    }
                  : { scale: 1, opacity: 0 }
              }
              transition={
                isRunning
                  ? {
                      duration: 2.8,
                      repeat: Infinity,
                      ease: 'easeOut',
                    }
                  : { duration: 0.25, ease: PIXEL_EASE }
              }
              className={`absolute inset-2 rounded-full border pointer-events-none ${
                isGoalReached ? 'border-[#2D4F3E]/30' : 'border-[#D96B43]/30'
              }`}
            />

            <svg className="relative z-10 w-full h-full -rotate-90" viewBox="0 0 212 212" aria-hidden="true">
              <circle
                cx="106"
                cy="106"
                r={radius}
                fill="none"
                stroke="#E8E4DC"
                strokeWidth="8"
              />
              <path
                ref={wavePathRef}
                data-testid="timer-progress-path"
                fill="none"
                stroke={isGoalReached ? '#2D4F3E' : '#D96B43'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-colors duration-300"
              />
            </svg>
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-[#6E6A63] mb-1 inline-flex items-center gap-1.5">
                {isRunning && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [1, 1.35, 1], opacity: [0.65, 1, 0.65] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    className={`w-1.5 h-1.5 rounded-full ${
                      isGoalReached ? 'bg-[#2D4F3E]' : 'bg-[#D96B43]'
                    }`}
                  />
                )}
                <span>
                  {effectiveGoalMinutes === null
                    ? 'Elapsed'
                    : isGoalReached
                      ? 'Goal reached'
                      : 'Remaining'}
                </span>
              </span>
              <span
                data-testid="timer-display"
                className="font-editorial text-4xl sm:text-5xl font-semibold tabular-nums text-[#1C1B18] tracking-tight"
              >
                {displayTime}
              </span>
              {hasStarted && (
                <span className="text-xs text-[#6E6A63] mt-1 tabular-nums">
                  {Math.max(1, Math.round(elapsedSeconds / 60))}m offline
                </span>
              )}
            </div>
          </div>

          <div className="w-full max-w-md flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {!isRunning ? (
              <motion.button
                type="button"
                onClick={onStartOrResume}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer flex-1"
              >
                <Play className="w-4 h-4" />
                <span>{hasStarted ? 'Resume Session' : 'Start Session'}</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                onClick={onPause}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1C1B18] hover:bg-[#33312c] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer flex-1"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              onClick={onCompleteSession}
              whileHover={PIXEL_HOVER}
              whileTap={PIXEL_TAP}
              transition={PIXEL_SPRING}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer flex-1"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete Session</span>
            </motion.button>

            <AnimatePresence initial={false}>
              {hasStarted && (
                <motion.button
                  key="reset-timer-btn"
                  type="button"
                  onClick={onReset}
                  aria-label="Reset timer"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] min-w-[48px] px-3 py-3 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:bg-[#EFEAE0] text-[#6E6A63] hover:text-[#1C1B18] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {hasStarted && (
            <p
              data-testid="timer-lock-phone-tip"
              className="text-xs text-[#6E6A63] max-w-md leading-relaxed"
            >
              Feel free to lock your phone or close this tab, your time stays saved. Set a regular alarm if you want a buzzer when time&apos;s up.
            </p>
          )}

          {showFourHourBanner && (
            <div
              data-testid="timer-four-hour-banner"
              role="status"
              className="w-full max-w-md rounded-xl border border-[#D96B43]/30 bg-[#D96B43]/8 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left"
            >
              <div className="flex items-start gap-2.5 text-xs text-[#1C1B18]">
                <Clock className="w-4 h-4 text-[#D96B43] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Running for <strong className="font-semibold">{formatHoursMinutesLong(elapsedMs)}</strong>. Still unplugged, or forgot to stop?
                </span>
              </div>
              <motion.button
                type="button"
                onClick={onCompleteSession}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                data-testid="timer-four-hour-adjust-btn"
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#D96B43] hover:bg-[#c55d37] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Finish &amp; Adjust Time
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
