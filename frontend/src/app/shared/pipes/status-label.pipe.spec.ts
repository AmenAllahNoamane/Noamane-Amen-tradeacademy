import { StatusLabelPipe } from './status-label.pipe';

describe('StatusLabelPipe', () => {
  const pipe = new StatusLabelPipe(); // pipe pur sans dépendance : pas besoin de TestBed

  it('traduit les statuts des demandes d’inscription', () => {
    expect(pipe.transform('NEW')).toBe('Nouvelle');
    expect(pipe.transform('IN_PROGRESS')).toBe('En cours');
    expect(pipe.transform('ACCEPTED')).toBe('Acceptée');
    expect(pipe.transform('REJECTED')).toBe('Refusée');
  });

  it('traduit les statuts des apprenants', () => {
    expect(pipe.transform('active')).toBe('Actif');
    expect(pipe.transform('expiring')).toBe('Expire bientôt');
  });

  it('traduit la progression dans une formation', () => {
    expect(pipe.transform('completed')).toBe('Terminée');
    expect(pipe.transform('started')).toBe('En cours');
    expect(pipe.transform('not_started')).toBe('À commencer');
    expect(pipe.transform('locked')).toBe('Verrouillée');
  });

  it('renvoie une chaîne vide pour une valeur absente', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('renvoie tel quel un statut inconnu', () => {
    expect(pipe.transform('ARCHIVED')).toBe('ARCHIVED');
  });
});
