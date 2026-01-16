import { decapitalizeAcronymPrefix } from '@shared/utilities/decapitalizeAcronymPrefix';

describe('decapitalizeAcronymPrefix', () => {
  it('should lowercase the first letter of a single word', () => {
    expect(decapitalizeAcronymPrefix('Hello')).toBe('hello');
  });

  it('should return the same string for a lowercase input', () => {
    expect(decapitalizeAcronymPrefix('hello')).toBe('hello');
  });

  it('should handle an empty string', () => {
    expect(decapitalizeAcronymPrefix('')).toBe('');
  });

  it('should lowercase all leading uppercase letters except the last one', () => {
    expect(decapitalizeAcronymPrefix('ZKDBKundenkontoService')).toBe('zkdbKundenkontoService');
  });

  it('should lowercase all leading uppercase letters except the last one VA', () => {
    expect(decapitalizeAcronymPrefix('VAKundenkontoService')).toBe('vaKundenkontoService');
  });

  it('should lowercase all leading uppercase letters except the last one VAANFB01Tarif', () => {
    expect(decapitalizeAcronymPrefix('vaanfb01TarifabschnittbezogeneAngeboteTripSearchCtxReconApiDataProvider')).toBe(
      'vaanfb01TarifabschnittbezogeneAngeboteTripSearchCtxReconApiDataProvider',
    );
  });

  it('should handle strings with no uppercase letters', () => {
    expect(decapitalizeAcronymPrefix('already lowercase')).toBe('already lowercase');
  });

  it('should handle strings with only one uppercase letter', () => {
    expect(decapitalizeAcronymPrefix('A')).toBe('a');
  });
});
