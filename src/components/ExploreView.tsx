import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Compass,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  fetchFirebaseGymRecords,
  fetchPublicLandmarksInRadius,
  geocodeCityOrTown,
  loadDemoGymRecords,
  recordDemoGymCheckIn,
  recordFirebaseGymCheckIn,
} from '../services/exploreService';
import type {
  ExploreRadiusMiles,
  GymCategory,
  GymPublicRecord,
  LandmarkStamp,
  MoodId,
  OutpostGym,
  PublicProfile,
} from '../types/offscreen';
import {
  DEFAULT_EXPLORE_CENTER,
  EXPLORE_RADIUS_OPTIONS,
  formatMilesDistance,
} from '../utils/exploreLogic';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { ExploreMap } from './ExploreMap';
import { GymCheckInModal } from './GymCheckInModal';

interface ExploreViewProps {
  ownProfile: PublicProfile;
  isDemo: boolean;
  landmarkStamps: LandmarkStamp[];
  onStartGymTimer: (gym: OutpostGym) => void;
  onCompleteGymCheckIn: (payload: {
    gym: OutpostGym;
    mood: MoodId;
    note: string;
    durationMinutes: number;
  }) => Promise<void>;
}

const CATEGORY_FILTERS: ('All' | GymCategory)[] = [
  'All',
  'Park',
  'Library',
  'Museum',
  'Garden',
  'Trail',
  'Waterfront',
  'Viewpoint',
  'Nature Reserve',
];

export const ExploreView: React.FC<ExploreViewProps> = ({
  ownProfile,
  isDemo,
  landmarkStamps,
  onStartGymTimer,
  onCompleteGymCheckIn,
}) => {
  // Strictly client-side state — coordinates are never written to Firestore or localStorage
  const [center, setCenter] = useState(DEFAULT_EXPLORE_CENTER);
  const [radiusMiles, setRadiusMiles] = useState<ExploreRadiusMiles>(10);
  const [cityInput, setCityInput] = useState('');
  const [gyms, setGyms] = useState<OutpostGym[]>([]);
  const [gymRecords, setGymRecords] = useState<Record<string, GymPublicRecord>>({});
  const [selectedGym, setSelectedGym] = useState<OutpostGym | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      setLocatingGps(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocatingGps(false);
          setCenter({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: 'Your Location',
          });
        },
        () => {
          setLocatingGps(false);
        },
        { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
      );
    }
  }, []);
  const [modalGym, setModalGym] = useState<OutpostGym | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'All' | GymCategory>('All');
  const [loadingGyms, setLoadingGyms] = useState(true);
  const [locatingGps, setLocatingGps] = useState(false);
  const [searchingCity, setSearchingCity] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);

  const stampedOsmIds = useMemo(
    () => new Set(landmarkStamps.map((s) => s.osmId)),
    [landmarkStamps],
  );

  const loadLandmarks = useCallback(
    async (
      targetCenter: { lat: number; lng: number; label: string },
      targetRadius: ExploreRadiusMiles,
    ) => {
      setLoadingGyms(true);
      setStatusMessage(null);
      try {
        const { gyms: loaded, usedFallback: fallbackFlag } =
          await fetchPublicLandmarksInRadius(
            targetCenter.lat,
            targetCenter.lng,
            targetRadius,
            targetCenter.label,
          );
        setGyms(loaded);
        setUsedFallback(fallbackFlag);
        setSelectedGym((prev) =>
          prev && loaded.some((g) => g.osmId === prev.osmId)
            ? loaded.find((g) => g.osmId === prev.osmId) ?? loaded[0] ?? null
            : loaded[0] ?? null,
        );

        if (isDemo) {
          setGymRecords(loadDemoGymRecords(loaded));
        } else {
          fetchFirebaseGymRecords(loaded.map((g) => g.osmId))
            .then(setGymRecords)
            .catch(() => {
              // Non-fatal if community counts fail to load
            });
        }
      } finally {
        setLoadingGyms(false);
      }
    },
    [isDemo],
  );

  useEffect(() => {
    void loadLandmarks(center, radiusMiles);
  }, [center, radiusMiles, loadLandmarks]);

  const handleFindNearMe = () => {
    if (!navigator.geolocation) {
      setStatusMessage('Location sharing is unavailable in this browser. Search a city name instead.');
      return;
    }

    setLocatingGps(true);
    setStatusMessage(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        setCenter({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your Area',
        });
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setStatusMessage(
            'GPS permission declined, no worries! Type any city or town name below to explore.',
          );
        } else {
          setStatusMessage('Could not determine location. Enter a city or town name instead.');
        }
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60_000 },
    );
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSearchingCity(true);
      setStatusMessage(null);
      const found = await geocodeCityOrTown(cityInput);
      setCenter(found);
      setCityInput('');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not find that town.');
    } finally {
      setSearchingCity(false);
    }
  };

  const filteredGyms = useMemo(() => {
    if (categoryFilter === 'All') return gyms;
    return gyms.filter((g) => g.category === categoryFilter);
  }, [gyms, categoryFilter]);

  const activeSpotlight = useMemo(() => {
    if (selectedGym && filteredGyms.some((g) => g.osmId === selectedGym.osmId)) {
      return selectedGym;
    }
    return filteredGyms[0] ?? null;
  }, [selectedGym, filteredGyms]);

  const stampedInAreaCount = useMemo(
    () => gyms.filter((g) => stampedOsmIds.has(g.osmId)).length,
    [gyms, stampedOsmIds],
  );

  const handleRecordAndComplete = async (payload: {
    gym: OutpostGym;
    mood: MoodId;
    note: string;
    durationMinutes: number;
  }) => {
    await onCompleteGymCheckIn(payload);

    if (isDemo) {
      const nextMap = recordDemoGymCheckIn(ownProfile, {
        osmId: payload.gym.osmId,
        name: payload.gym.name,
        category: payload.gym.category,
      });
      setGymRecords((prev) => ({ ...prev, ...nextMap }));
    } else {
      const updated = await recordFirebaseGymCheckIn(ownProfile, {
        osmId: payload.gym.osmId,
        name: payload.gym.name,
        category: payload.gym.category,
      });
      setGymRecords((prev) => ({ ...prev, [updated.osmId]: updated }));
    }
  };

  return (
    <section aria-labelledby="explore-heading" className="space-y-6">
      {/* Editorial Header & Safety Reminder Pill */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <h1
            id="explore-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
            style={{ textWrap: 'balance' }}
          >
            Local Outposts
          </h1>
          <p className="text-sm sm:text-base text-[#6E6A63] max-w-2xl">
            Discover public parks, libraries, museums, trails, and overlooks nearby, and complete an unplugged Outpost Quest to claim collectible Landmark Stamps.
          </p>
        </div>

        <div
          data-testid="explore-safety-reminder"
          className="inline-flex items-start sm:items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E8E4DC] text-xs text-[#6E6A63] max-w-md shadow-[0_1px_4px_rgba(28,27,24,0.04)]"
        >
          <ShieldAlert className="w-4 h-4 text-[#2D4F3E] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <span>
            Stick to public daylight hours, and if a Gym is 10+ miles away, grab family or a parent/guardian for the trip.
          </span>
        </div>
      </div>

      {/* Search / Geolocation & Sliding Pill Radius Selector */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Find Gyms Near Me + City Lookup */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <motion.button
              type="button"
              onClick={handleFindNearMe}
              disabled={locatingGps}
              data-testid="find-gyms-near-me-btn"
              whileHover={locatingGps ? undefined : PIXEL_HOVER}
              whileTap={locatingGps ? undefined : PIXEL_TAP}
              transition={PIXEL_SPRING}
              className="min-h-[46px] px-4 py-2 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 shrink-0"
            >
              <LocateFixed className="w-4 h-4" />
              <span>{locatingGps ? 'Locating...' : 'Find Outposts Near Me'}</span>
            </motion.button>

            <form onSubmit={handleCitySearch} className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-[#6E6A63] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => {
                    setCityInput(e.target.value);
                    if (statusMessage) setStatusMessage(null);
                  }}
                  placeholder="Or enter a city / town (e.g. Seattle, WA)..."
                  aria-label="Enter city or town name to find nearby public landmarks"
                  data-testid="explore-city-input"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                />
              </div>
              <motion.button
                type="submit"
                disabled={searchingCity || cityInput.trim().length < 2}
                data-testid="explore-city-submit"
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[46px] px-4 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:bg-[#EFEAE0] text-sm font-semibold text-[#1C1B18] whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {searchingCity ? 'Finding...' : 'Go'}
              </motion.button>
            </form>
          </div>

          {/* Sliding Pixel Pill Radius Selector */}
          <div
            role="radiogroup"
            aria-label="Search radius"
            data-testid="explore-radius-selector"
            className="no-native-scrollbar inline-flex max-w-full overflow-x-auto items-center gap-1 p-1 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] self-start lg:self-auto lg:shrink-0"
          >
            {EXPLORE_RADIUS_OPTIONS.map((opt) => {
              const active = radiusMiles === opt.miles;
              return (
                <motion.button
                  key={opt.miles}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`radius-btn-${opt.miles}`}
                  onClick={() => setRadiusMiles(opt.miles)}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className={`relative min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer shrink-0 tabular-nums ${
                    active ? 'text-[#FAF8F5]' : 'text-[#6E6A63] hover:text-[#1C1B18]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="explore-radius-pill"
                      transition={PIXEL_SPRING}
                      className="absolute inset-0 rounded-lg bg-[#1C1B18]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Location Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8E4DC] text-xs text-[#6E6A63]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1B18]">
              <MapPin className="w-3.5 h-3.5 text-[#D96B43]" />
              <span>Area: {center.label}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {loadingGyms ? 'Scanning public landmarks...' : `${gyms.length} Outpost Gyms`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-[#2D4F3E] font-medium">
              {stampedInAreaCount} stamped by you
            </span>
            {usedFallback && !loadingGyms && (
              <>
                <span aria-hidden="true">·</span>
                <span>Offline sample landmarks active</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => void loadLandmarks(center, radiusMiles)}
            disabled={loadingGyms}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#6E6A63] hover:text-[#D96B43] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingGyms ? 'animate-spin' : ''}`} />
            <span>Refresh map</span>
          </button>
        </div>

        {statusMessage && (
          <p role="status" className="text-xs font-medium text-[#D96B43]">
            {statusMessage}
          </p>
        )}
      </div>

      {/* Map + Spotlight Left | Nearby Gyms Directory Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Interactive Map Frame */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(28,27,24,0.04)]">
            <div className="h-[340px] sm:h-[420px] lg:h-[470px] w-full relative">
              <ExploreMap
                center={center}
                radiusMiles={radiusMiles}
                gyms={filteredGyms}
                selectedOsmId={activeSpotlight?.osmId ?? null}
                stampedOsmIds={stampedOsmIds}
                onSelectGym={(gym) => setSelectedGym(gym)}
              />
            </div>

            <div className="px-4 py-2.5 bg-[#FAF8F5] border-t border-[#E8E4DC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6A63]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D96B43]" aria-hidden="true" />
                  <span>Available Gym</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2D4F3E]" aria-hidden="true" />
                  <span>Stamped / Visited</span>
                </span>
              </div>
              <span className="text-[11px]">
                Private GPS never leaves your device
              </span>
            </div>
          </div>

          {/* Selected Gym Spotlight Card */}
          {activeSpotlight && (
            <motion.div
              key={activeSpotlight.osmId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: PIXEL_EASE }}
              data-testid="selected-gym-card"
              className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6A63]">
                    <span className="font-semibold text-[#2D4F3E]">
                      {activeSpotlight.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatMilesDistance(activeSpotlight.distanceMiles)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSpotlight.difficultyLabel}</span>
                    {stampedOsmIds.has(activeSpotlight.osmId) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#2D4F3E] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Stamped
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18] leading-snug">
                    {activeSpotlight.name}
                  </h2>
                </div>

                <span className="font-editorial text-xl font-semibold text-[#D96B43] tabular-nums shrink-0">
                  +{activeSpotlight.xpReward} XP
                </span>
              </div>

              <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#6E6A63] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#D96B43]" />
                  <span>Gym Quest Challenge</span>
                </p>
                <p className="text-sm text-[#1C1B18] leading-relaxed">
                  {activeSpotlight.questPrompt}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E6A63] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#2D4F3E]" />
                    {(gymRecords[activeSpotlight.osmId]?.totalCheckIns ?? 0)}{' '}
                    {(gymRecords[activeSpotlight.osmId]?.totalCheckIns ?? 0) === 1
                      ? 'check-in'
                      : 'check-ins'}
                  </span>
                  {gymRecords[activeSpotlight.osmId]?.topExplorerName && (
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#D96B43]" />
                      Top Explorer: {gymRecords[activeSpotlight.osmId]?.topExplorerName}
                    </span>
                  )}
                </div>

                <motion.button
                  type="button"
                  onClick={() => setModalGym(activeSpotlight)}
                  data-testid="spotlight-visit-gym-btn"
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className={`min-h-[46px] px-5 py-2.5 rounded-xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0 ${
                    stampedOsmIds.has(activeSpotlight.osmId)
                      ? 'bg-[#2D4F3E] hover:bg-[#233f31]'
                      : 'bg-[#D96B43] hover:bg-[#c55d37]'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  <span>
                    {stampedOsmIds.has(activeSpotlight.osmId)
                      ? 'Check In Again'
                      : 'Visit & Check In'}
                  </span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Nearby Outpost Gyms Directory */}
        <div className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-xl font-semibold text-[#1C1B18]">
              Nearby Outposts
            </h2>
            <span className="text-xs text-[#6E6A63] tabular-nums">
              {filteredGyms.length} shown
            </span>
          </div>

          {/* Category Filter Chips */}
          <div className="no-native-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#1C1B18] text-white'
                      : 'bg-[#FAF8F5] border border-[#E8E4DC] text-[#6E6A63] hover:text-[#1C1B18]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredGyms.length === 0 ? (
            <div className="py-10 text-center space-y-2 border-t border-[#E8E4DC]">
              <Compass className="w-6 h-6 text-[#6E6A63]/70 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1C1B18]">
                No {categoryFilter === 'All' ? 'landmarks' : categoryFilter} outposts in this view.
              </p>
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="text-xs font-semibold text-[#D96B43] underline cursor-pointer"
              >
                Show all landmark categories
              </button>
            </div>
          ) : (
            <div
              data-testid="gym-list"
              className="space-y-3 max-h-[540px] overflow-y-auto pr-0.5"
            >
              {filteredGyms.map((gym, idx) => {
                const isStamped = stampedOsmIds.has(gym.osmId);
                const isSelected = activeSpotlight?.osmId === gym.osmId;
                const rec = gymRecords[gym.osmId];
                const checkIns = rec?.totalCheckIns ?? 0;

                return (
                  <motion.div
                    key={gym.osmId}
                    data-testid={`gym-card-${idx}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: getStaggerDelay(idx, 0.02, 0.2),
                      ease: PIXEL_EASE,
                    }}
                    onClick={() => setSelectedGym(gym)}
                    className={`rounded-xl border p-3.5 space-y-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FAF8F5] border-[#D96B43]'
                        : 'bg-[#FAF8F5]/60 border-[#E8E4DC] hover:border-[#6E6A63]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6E6A63] tabular-nums">
                          <span className={`font-semibold ${isStamped ? 'text-[#2D4F3E]' : 'text-[#D96B43]'}`}>
                            {gym.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatMilesDistance(gym.distanceMiles)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{checkIns} {checkIns === 1 ? 'visit' : 'visits'}</span>
                        </div>
                        <h3 className="font-editorial text-base font-semibold text-[#1C1B18] leading-snug truncate">
                          {gym.name}
                        </h3>
                      </div>

                      <span className="text-xs font-semibold text-[#D96B43] tabular-nums whitespace-nowrap shrink-0">
                        +{gym.xpReward} XP
                      </span>
                    </div>

                    <p className="text-xs text-[#6E6A63] line-clamp-2 leading-relaxed">
                      {gym.questPrompt}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#6E6A63] truncate">
                        {isStamped ? (
                          <span className="text-[#2D4F3E] font-semibold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Landmark Stamped
                          </span>
                        ) : rec?.topExplorerName ? (
                          `Top: ${rec.topExplorerName}`
                        ) : (
                          'Unclaimed Outpost'
                        )}
                      </span>

                      <button
                        type="button"
                        data-testid={`visit-gym-btn-${idx}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedGym(gym);
                          setModalGym(gym);
                        }}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          isStamped
                            ? 'bg-[#2D4F3E]/12 text-[#2D4F3E] hover:bg-[#2D4F3E]/20'
                            : 'bg-[#D96B43] text-white hover:bg-[#c55d37]'
                        }`}
                      >
                        {isStamped ? 'Check In Again' : 'Visit & Check In'}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <GymCheckInModal
        gym={modalGym}
        record={modalGym ? gymRecords[modalGym.osmId] : undefined}
        isAlreadyStamped={modalGym ? stampedOsmIds.has(modalGym.osmId) : false}
        onClose={() => setModalGym(null)}
        onStartGymTimer={(gym) => {
          setModalGym(null);
          onStartGymTimer(gym);
        }}
        onCompleteInstantCheckIn={handleRecordAndComplete}
      />
    </section>
  );
};
