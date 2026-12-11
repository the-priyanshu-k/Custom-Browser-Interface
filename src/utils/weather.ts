import type { TemperatureUnit, WeatherData, WeatherLocation } from '../types/dashboard';

export type WeatherIconKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface WeatherConditionMeta {
  label: string;
  icon: WeatherIconKind;
}

export interface GeocodingSuggestion {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;

export function mapWmoWeatherCode(code: number, isDay: boolean): WeatherConditionMeta {
  if (code === 0) {
    return {
      label: isDay ? 'Clear sky' : 'Clear night',
      icon: isDay ? 'clear-day' : 'clear-night',
    };
  }
  if (code === 1 || code === 2) {
    return {
      label: code === 1 ? 'Mainly clear' : 'Partly cloudy',
      icon: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
    };
  }
  if (code === 3) {
    return { label: 'Overcast', icon: 'cloudy' };
  }
  if (code === 45 || code === 48) {
    return { label: 'Foggy', icon: 'fog' };
  }
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return { label: 'Drizzle', icon: 'drizzle' };
  }
  if (
    code === 61 ||
    code === 63 ||
    code === 65 ||
    code === 66 ||
    code === 67 ||
    code === 80 ||
    code === 81 ||
    code === 82
  ) {
    return { label: code === 65 || code === 82 ? 'Heavy rain' : 'Rain', icon: 'rain' };
  }
  if (
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return { label: 'Snow', icon: 'snow' };
  }
  if (code === 95 || code === 96 || code === 99) {
    return { label: 'Thunderstorm', icon: 'storm' };
  }
  return { label: 'Cloudy', icon: 'cloudy' };
}

export function formatTemperature(celsius: number, unit: TemperatureUnit): string {
  const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(value)}°${unit}`;
}

export function isWeatherCacheFresh(data: WeatherData | null, now = Date.now()): boolean {
  if (!data) return false;
  return now - data.fetchedAt < WEATHER_CACHE_TTL_MS;
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 8000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function searchWeatherLocations(query: string): Promise<GeocodingSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed,
  )}&count=5&language=en&format=json`;
  const response = await fetchWithTimeout(url);
  if (!response.ok) {
    throw new Error(`Location search failed (${response.status})`);
  }
  const payload = (await response.json()) as {
    results?: Array<{
      id: number;
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  return payload.results ?? [];
}

export async function fetchOpenMeteoWeather(location: WeatherLocation): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    location.latitude.toFixed(4),
  )}&longitude=${encodeURIComponent(
    location.longitude.toFixed(4),
  )}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m&timezone=auto`;

  const response = await fetchWithTimeout(url);
  if (!response.ok) {
    throw new Error(`Weather service returned ${response.status}`);
  }
  const payload = (await response.json()) as {
    current?: {
      temperature_2m: number;
      apparent_temperature: number;
      weather_code: number;
      is_day: number;
      wind_speed_10m: number;
      relative_humidity_2m: number;
    };
  };

  if (!payload.current) {
    throw new Error('Weather data unavailable for this location.');
  }

  return {
    temperatureC: payload.current.temperature_2m,
    apparentTemperatureC: payload.current.apparent_temperature,
    weatherCode: payload.current.weather_code,
    isDay: payload.current.is_day === 1,
    windSpeedKmh: payload.current.wind_speed_10m,
    humidity: payload.current.relative_humidity_2m,
    locationName: location.name,
    fetchedAt: Date.now(),
  };
}

export async function reverseLookupCityName(latitude: number, longitude: number): Promise<string> {
  try {
    const response = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude.toFixed(
        4,
      )}&lon=${longitude.toFixed(4)}&zoom=10`,
      {
        headers: {
          Accept: 'application/json',
        },
      },
      7000,
    );
    if (!response.ok) {
      return `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;
    }
    const payload = (await response.json()) as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        country?: string;
      };
    };
    const city =
      payload.address?.city ||
      payload.address?.town ||
      payload.address?.village ||
      payload.address?.state;
    return city || `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;
  } catch {
    return `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;
  }
}

export function requestBrowserGeolocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was declined. Search for a city manually instead.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Location request timed out. Try again or enter a city manually.'));
        } else {
          reject(new Error('Could not determine your location. Enter a city manually.'));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      },
    );
  });
}
