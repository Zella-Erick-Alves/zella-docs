import { DateBrPipe } from './date-br.pipe';

describe('DateBrPipe', () => {
  const pipe = new DateBrPipe();

  it('formats YYYY-MM-DD and ISO timestamps to dd/MM/yyyy', () => {
    expect(pipe.transform('2026-11-30')).toBe('30/11/2026');
    expect(pipe.transform('2026-11-05T14:30:00Z')).toBe('05/11/2026');
  });

  it('preserves non-ISO descriptive date strings and handles empty values', () => {
    expect(pipe.transform('Fases 1 e 3.19-3.20')).toBe('Fases 1 e 3.19-3.20');
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(null)).toBe('');
  });
});
