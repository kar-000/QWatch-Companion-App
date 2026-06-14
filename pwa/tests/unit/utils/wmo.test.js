import { describe, it, expect } from 'vitest';
import { describeWeather } from '../../../src/utils/wmo.js';

describe('describeWeather', () => {
  it('code 0 = clear sky', () => {
    expect(describeWeather(0).description).toBe('Clear sky');
    expect(describeWeather(0).emoji).toBe('☀️');
  });
  it('code 1 = mainly clear', () => expect(describeWeather(1).description).toBe('Mainly clear'));
  it('code 2 = partly cloudy', () => expect(describeWeather(2).description).toBe('Partly cloudy'));
  it('code 3 = overcast', () => expect(describeWeather(3).description).toBe('Overcast'));
  it('code 45 = foggy', () => expect(describeWeather(45).description).toBe('Foggy'));
  it('code 48 = foggy', () => expect(describeWeather(48).description).toBe('Foggy'));
  it('code 51 = drizzle', () => expect(describeWeather(51).description).toBe('Drizzle'));
  it('code 55 = drizzle', () => expect(describeWeather(55).description).toBe('Drizzle'));
  it('code 56 = freezing drizzle', () => expect(describeWeather(56).description).toBe('Freezing drizzle'));
  it('code 57 = freezing drizzle', () => expect(describeWeather(57).description).toBe('Freezing drizzle'));
  it('code 61 = rain', () => expect(describeWeather(61).description).toBe('Rain'));
  it('code 65 = rain', () => expect(describeWeather(65).description).toBe('Rain'));
  it('code 66 = freezing rain', () => expect(describeWeather(66).description).toBe('Freezing rain'));
  it('code 71 = snowfall', () => expect(describeWeather(71).description).toBe('Snowfall'));
  it('code 75 = snowfall', () => expect(describeWeather(75).description).toBe('Snowfall'));
  it('code 77 = snow grains', () => expect(describeWeather(77).description).toBe('Snow grains'));
  it('code 80 = rain showers', () => expect(describeWeather(80).description).toBe('Rain showers'));
  it('code 82 = rain showers', () => expect(describeWeather(82).description).toBe('Rain showers'));
  it('code 85 = snow showers', () => expect(describeWeather(85).description).toBe('Snow showers'));
  it('code 95 = thunderstorm', () => expect(describeWeather(95).description).toBe('Thunderstorm'));
  it('code 96 = thunderstorm with hail', () => expect(describeWeather(96).description).toBe('Thunderstorm with hail'));
  it('code 99 = thunderstorm with hail', () => expect(describeWeather(99).description).toBe('Thunderstorm with hail'));
  it('unknown code returns Unknown', () => expect(describeWeather(999).description).toBe('Unknown'));
});
