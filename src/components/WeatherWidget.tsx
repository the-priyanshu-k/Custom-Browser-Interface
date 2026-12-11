import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Loader2,
  MapPin,
  Moon,
  Navigation,
  RefreshCw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { TemperatureUnit, WeatherData, WeatherLocation } from '../types/dashboard';
import {
  formatTemperature,
  type GeocodingSuggestion,
  mapWmoWeatherCode,
  requestBrowserGeolocation,
  reverseLookupCityName,
  searchWeatherLocations,
  type WeatherIconKind,
} from '../utils/weather';

interface WeatherWidgetProps {
  weather: WeatherData | null;
  location: WeatherLocation | null;
  unit: TemperatureUnit;
  loading: boolean;
  error: string | null;
  onSelectLocation: (location: WeatherLocation) => void;
  onRefresh: () => void;
  onToggleUnit: () => void;
}

function WeatherConditionIcon({ kind }: { kind: WeatherIconKind }) {
  const cls = 'h-4 w-4 text-sky-300';
  switch (kind) {
    case 'clear-day':
      return <Sun className={cls} aria-hidden="true" />;
    case 'clear-night':
      return <Moon className={cls} aria-hidden="true" />;
    case 'partly-cloudy-day':
      return <CloudSun className={cls} aria-hidden="true" />;
    case 'partly-cloudy-night':
      return <CloudMoon className={cls} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={cls} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={cls} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={cls} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={cls} aria-hidden="true" />;
    case 'storm':
      return <CloudLightning className={cls} aria-hidden="true" />;
    default:
      return <Cloud className={cls} aria-hidden="true" />;
  }
}

export function WeatherWidget({
  weather,
  location,
  unit,
  loading,
  error,
  onSelectLocation,
  onRefresh,
  onToggleUnit,
}: WeatherWidgetProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodingSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [pickerOpen]);

  const handleCitySearch = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setPickerError('Type at least 2 characters to search a city.');
      return;
    }
    setSearching(true);
    setPickerError(null);
    try {
      const results = await searchWeatherLocations(trimmed);
      setSuggestions(results);
      if (results.length === 0) {
        setPickerError(`No locations found matching "${trimmed}".`);
      }
    } catch (err) {
      setPickerError(err instanceof Error ? err.message : 'Unable to search locations.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseGeolocation = async () => {
    setGeoLoading(true);
    setPickerError(null);
    try {
      const coords = await requestBrowserGeolocation();
      const cityName = await reverseLookupCityName(coords.latitude, coords.longitude);
      onSelectLocation({
        name: cityName,
        latitude: coords.latitude,
        longitude: coords.longitude,
        source: 'geolocation',
      });
      setPickerOpen(false);
    } catch (err) {
      setPickerError(err instanceof Error ? err.message : 'Location unavailable.');
    } finally {
      setGeoLoading(false);
    }
  };

  const condition = weather ? mapWmoWeatherCode(weather.weatherCode, weather.isDay) : null;

  return (
    <div ref={containerRef} className="relative" data-testid="weather-widget">
      {/* Main compact weather bar */}
      <div className="flex items-center gap-2 text-xs text-slate-200/90 sm:text-[13px]">
        {loading && !weather ? (
          <div className="flex items-center gap-2 text-slate-300/80">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300" aria-hidden="true" />
            <span>Loading weather…</span>
          </div>
        ) : weather && condition ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleUnit}
              aria-label={`Switch temperature unit, currently ${formatTemperature(weather.temperatureC, unit)}`}
              title="Click to switch °C / °F"
              className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <WeatherConditionIcon kind={condition.icon} />
              <span className="font-medium tabular-nums text-white">
                {formatTemperature(weather.temperatureC, unit)}
              </span>
            </button>

            <span className="text-slate-300/85">{condition.label}</span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              onClick={() => setPickerOpen((prev) => !prev)}
              aria-label={`Change weather location, currently ${weather.locationName}`}
              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-slate-300/90 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="max-w-[160px] truncate">{weather.locationName}</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh weather"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 text-slate-300/85">
            <span className="text-rose-300">{error}</span>
            <button
              type="button"
              onClick={location ? onRefresh : () => setPickerOpen(true)}
              className="rounded-lg px-2 py-1 text-xs font-medium text-sky-300 hover:bg-white/[0.08]"
            >
              {location ? 'Retry' : 'Set city'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-slate-300/85 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          >
            <MapPin className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Set weather location</span>
          </button>
        )}
      </div>

      {/* Location Picker Popover */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-label="Weather location settings"
          className="glass-panel absolute bottom-11 left-0 z-40 w-72 rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] sm:w-80"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium text-slate-200">Weather location</h3>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              aria-label="Close weather location picker"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleUseGeolocation}
            disabled={geoLoading}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/12 px-3 py-2 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-400/20 disabled:opacity-60"
          >
            {geoLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Navigation className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            )}
            <span>{geoLoading ? 'Detecting location…' : 'Use current location'}</span>
          </button>

          <form onSubmit={handleCitySearch} className="mt-3 flex items-center gap-1.5">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search city (e.g. Tokyo, Bhopal)"
              aria-label="Search weather city"
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching}
              aria-label="Search city"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12] hover:text-white disabled:opacity-50"
            >
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </form>

          {pickerError && (
            <p role="alert" className="mt-2 text-xs text-rose-300">
              {pickerError}
            </p>
          )}

          {suggestions.length > 0 && (
            <ul className="mt-2.5 max-h-44 space-y-1 overflow-y-auto nocturne-scroll">
              {suggestions.map((city) => {
                const subtext = [city.admin1, city.country].filter(Boolean).join(', ');
                return (
                  <li key={city.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLocation({
                          name: city.name,
                          region: city.admin1,
                          country: city.country,
                          latitude: city.latitude,
                          longitude: city.longitude,
                          source: 'manual',
                        });
                        setPickerOpen(false);
                        setSuggestions([]);
                        setSearchText('');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-white/[0.08]"
                    >
                      <span className="font-medium text-slate-100">{city.name}</span>
                      {subtext && (
                        <span className="ml-2 truncate text-[11px] text-slate-400">{subtext}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="mt-3 text-[11px] text-slate-500">Live data via Open-Meteo</p>
        </div>
      )}
    </div>
  );
}
