import { describe, it, expect } from 'vitest';
import {
  COUNTRIES,
  COUNTRY_BY_ISO3,
  COUNTRY_BY_NUMERIC,
  resolveCountry,
} from '../../src/data/countries';

describe('Country metadata catalog', () => {
  it('has unique ISO3, ISO2, and numeric codes', () => {
    const iso3Set = new Set(COUNTRIES.map((c) => c.iso3));
    const iso2Set = new Set(COUNTRIES.map((c) => c.iso2));
    const numSet = new Set(COUNTRIES.map((c) => c.numericCode));

    expect(iso3Set.size).toBe(COUNTRIES.length);
    expect(iso2Set.size).toBe(COUNTRIES.length);
    expect(numSet.size).toBe(COUNTRIES.length);
  });

  it('resolves ISO3, ISO2, and numeric codes accurately', () => {
    expect(resolveCountry('PRT')?.name).toBe('Portugal');
    expect(resolveCountry('pt')?.iso3).toBe('PRT');
    expect(resolveCountry('620')?.iso3).toBe('PRT');
    expect(resolveCountry('36')?.iso3).toBe('AUS');
    expect(COUNTRY_BY_ISO3['USA']?.numericCode).toBe('840');
    expect(COUNTRY_BY_NUMERIC['392']?.iso3).toBe('JPN');
  });
});
