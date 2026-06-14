/**
 * Maps WMO weather interpretation codes to human-readable descriptions.
 * Ranges follow the WMO SYNOP code table used by Open-Meteo.
 * @param {number} code - WMO weather code.
 * @returns {{ description: string, emoji: string }}
 */
export function describeWeather(code) {
  if (code === 0)               return { description: 'Clear sky', emoji: '☀️' };
  if (code === 1)               return { description: 'Mainly clear', emoji: '🌤️' };
  if (code === 2)               return { description: 'Partly cloudy', emoji: '⛅' };
  if (code === 3)               return { description: 'Overcast', emoji: '☁️' };
  if (code === 45 || code === 48) return { description: 'Foggy', emoji: '🌫️' };
  if (code >= 51 && code <= 55) return { description: 'Drizzle', emoji: '🌦️' };
  if (code >= 56 && code <= 57) return { description: 'Freezing drizzle', emoji: '🌨️' };
  if (code >= 61 && code <= 65) return { description: 'Rain', emoji: '🌧️' };
  if (code >= 66 && code <= 67) return { description: 'Freezing rain', emoji: '🌨️' };
  if (code >= 71 && code <= 75) return { description: 'Snowfall', emoji: '❄️' };
  if (code === 77)              return { description: 'Snow grains', emoji: '🌨️' };
  if (code >= 80 && code <= 82) return { description: 'Rain showers', emoji: '🌦️' };
  if (code >= 85 && code <= 86) return { description: 'Snow showers', emoji: '🌨️' };
  if (code === 95)              return { description: 'Thunderstorm', emoji: '⛈️' };
  if (code >= 96 && code <= 99) return { description: 'Thunderstorm with hail', emoji: '⛈️' };
  return { description: 'Unknown', emoji: '🌡️' };
}
