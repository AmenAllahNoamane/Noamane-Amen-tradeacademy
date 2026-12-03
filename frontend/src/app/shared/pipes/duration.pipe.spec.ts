import { DurationPipe } from './duration.pipe';

describe('DurationPipe', () => {
  const pipe = new DurationPipe(); // pipe pur sans dépendance : pas besoin de TestBed

  it('format court (par défaut)', () => {
    expect(pipe.transform(45)).toBe('45 s');
    expect(pipe.transform(540)).toBe('9 min');
    expect(pipe.transform(3600)).toBe('1 h');
    expect(pipe.transform(3900)).toBe('1 h 05');
  });

  it('format long, avec les pluriels', () => {
    expect(pipe.transform(1, 'long')).toBe('1 seconde');
    expect(pipe.transform(540, 'long')).toBe('9 minutes');
    expect(pipe.transform(3900, 'long')).toBe('1 heure 5 minutes');
  });

  it('format horloge (sommaire des leçons) : mm:ss puis h:mm:ss', () => {
    expect(pipe.transform(0, 'clock')).toBe('00:00');
    expect(pipe.transform(550, 'clock')).toBe('09:10');
    expect(pipe.transform(855, 'clock')).toBe('14:15');
    expect(pipe.transform(3900, 'clock')).toBe('1:05:00');
  });

  it('renvoie une chaîne vide pour une valeur absente ou invalide', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(-5)).toBe('');
    expect(pipe.transform(NaN)).toBe('');
  });
});
