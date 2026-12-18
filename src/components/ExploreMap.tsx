import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ExploreRadiusMiles, OutpostGym } from '../types/offscreen';
import { EXPLORE_RADIUS_OPTIONS, escapeHtml, formatMilesDistance } from '../utils/exploreLogic';

interface ExploreMapProps {
  center: { lat: number; lng: number; label: string };
  radiusMiles: ExploreRadiusMiles;
  gyms: OutpostGym[];
  selectedOsmId: string | null;
  stampedOsmIds: Set<string>;
  onSelectGym: (gym: OutpostGym) => void;
}

function createOutpostIcon(
  isStamped: boolean,
  isSelected: boolean,
  label: string,
): L.DivIcon {
  const fill = isStamped ? '#2D4F3E' : '#D96B43';
  const stroke = isSelected ? '#1C1B18' : '#FFFFFF';
  const size = isSelected ? 40 : 32;
  const height = Math.round(size * 1.22);
  const safeLabel = escapeHtml(label);

  const innerSymbol = isStamped
    ? '<path d="M11.5 16.5l3 3 6-6.5" stroke="#FAF8F5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />'
    : '<circle cx="16" cy="15.5" r="4.5" fill="#FAF8F5" />';

  const outerRing = isSelected
    ? '<circle cx="16" cy="16" r="14.5" fill="none" stroke="#1C1B18" stroke-width="1.5" stroke-dasharray="3 2" opacity="0.55" />'
    : '';

  const html = `
    <div title="${safeLabel}" style="width:${size}px;height:${height}px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(28,27,24,0.22));transform:${isSelected ? 'translateY(-3px)' : 'none'};transition:transform 160ms ease;">
      <svg viewBox="0 0 32 40" width="${size}" height="${height}" aria-hidden="true">
        ${outerRing}
        <path d="M16 3C9.373 3 4 8.373 4 15c0 8.5 12 22 12 22s12-13.5 12-22c0-6.627-5.373-12-12-12z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" />
        ${innerSymbol}
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'outpost-pin-wrapper',
    html,
    iconSize: [size, height],
    iconAnchor: [size / 2, height - 2],
    tooltipAnchor: [0, -height + 6],
  });
}

export const ExploreMap: React.FC<ExploreMapProps> = ({
  center,
  radiusMiles,
  gyms,
  selectedOsmId,
  stampedOsmIds,
  onSelectGym,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const radiusLayerRef = useRef<L.Circle | null>(null);
  const centerMarkerRef = useRef<L.CircleMarker | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectGymRef = useRef(onSelectGym);
  onSelectGymRef.current = onSelectGym;

  // Mount Leaflet map instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [center.lat, center.lng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      radiusLayerRef.current = null;
      centerMarkerRef.current = null;
    };
  }, []);

  // Update center anchor & translucent dashed Terracotta radius circle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const radiusCfg =
      EXPLORE_RADIUS_OPTIONS.find((r) => r.miles === radiusMiles) ?? EXPLORE_RADIUS_OPTIONS[1];

    if (radiusLayerRef.current) {
      radiusLayerRef.current.remove();
    }
    if (centerMarkerRef.current) {
      centerMarkerRef.current.remove();
    }

    const circle = L.circle([center.lat, center.lng], {
      radius: radiusCfg.meters,
      color: '#D96B43',
      weight: 2,
      dashArray: '7 7',
      fillColor: '#D96B43',
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(map);

    const anchor = L.circleMarker([center.lat, center.lng], {
      radius: 6,
      color: '#FAF8F5',
      weight: 2.5,
      fillColor: '#1C1B18',
      fillOpacity: 0.9,
      interactive: false,
    }).addTo(map);

    radiusLayerRef.current = circle;
    centerMarkerRef.current = anchor;

    map.fitBounds(circle.getBounds(), { padding: [24, 24], maxZoom: 14 });
  }, [center.lat, center.lng, radiusMiles]);

  // Render Outpost Gym SVG pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const gym of gyms) {
      const isStamped = stampedOsmIds.has(gym.osmId);
      const isSelected = gym.osmId === selectedOsmId;

      const marker = L.marker([gym.lat, gym.lng], {
        icon: createOutpostIcon(isStamped, isSelected, gym.name),
        zIndexOffset: isSelected ? 600 : isStamped ? 200 : 100,
        keyboard: true,
        title: gym.name,
      });

      const safeTitle = escapeHtml(gym.name);
      const safeCategory = escapeHtml(gym.category);
      const distText = escapeHtml(formatMilesDistance(gym.distanceMiles));

      marker.bindTooltip(
        `<div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;color:#1C1B18;"><strong>${safeTitle}</strong><br/><span style="color:#6E6A63;">${safeCategory} · ${distText} · +${gym.xpReward} XP</span></div>`,
        { direction: 'top', offset: [0, -8] },
      );

      marker.on('click', () => {
        onSelectGymRef.current(gym);
      });

      marker.addTo(layer);
    }
  }, [gyms, selectedOsmId, stampedOsmIds]);

  return (
    <div
      data-testid="explore-leaflet-map"
      ref={containerRef}
      className="warm-map-tiles w-full h-full min-h-[320px] bg-[#EFEAE0]"
      aria-label="Interactive Local Outpost Gyms map"
    />
  );
};
