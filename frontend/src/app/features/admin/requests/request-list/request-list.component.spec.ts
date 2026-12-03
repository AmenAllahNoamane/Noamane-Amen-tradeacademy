import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContactRequest } from '../../../../core/models';
import { RequestListComponent, initialsOf, shortDateLabel } from './request-list.component';

/** Demande de test (seuls les champs utiles changent d'un test à l'autre). */
function makeRequest(overrides: Partial<ContactRequest> = {}): ContactRequest {
  return {
    _id: 'r1',
    fullName: 'Sarra Ben Amor',
    email: 'sarra@example.com',
    phone: '+21698112457',
    desiredLevel: 2,
    message: '',
    status: 'NEW',
    handledAt: null,
    user: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('initialsOf', () => {
  it('prend la première lettre des deux premiers mots', () => {
    expect(initialsOf('Sarra Ben Amor')).toBe('SB');
    expect(initialsOf('  leila   chaabane ')).toBe('LC');
    expect(initialsOf('Madonna')).toBe('M');
  });
});

describe('shortDateLabel', () => {
  const now = new Date(2026, 11, 3, 21, 0); // 3 décembre 2026, 21 h

  it('affiche « il y a N h » pour une demande du jour', () => {
    expect(shortDateLabel(new Date(2026, 11, 3, 19, 0).toISOString(), now)).toBe('il y a 2 h');
  });

  it('affiche « il y a N min » pour moins d’une heure', () => {
    expect(shortDateLabel(new Date(2026, 11, 3, 20, 45).toISOString(), now)).toBe('il y a 15 min');
  });

  it('affiche « hier » pour la veille', () => {
    expect(shortDateLabel(new Date(2026, 11, 2, 8, 0).toISOString(), now)).toBe('hier');
  });

  it('affiche JJ/MM au-delà', () => {
    expect(shortDateLabel(new Date(2026, 10, 28, 10, 0).toISOString(), now)).toBe('28/11');
  });
});

describe('RequestListComponent', () => {
  let fixture: ComponentFixture<RequestListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [RequestListComponent] }).compileComponents();
    fixture = TestBed.createComponent(RequestListComponent);
  });

  it('affiche le libellé du statut et du niveau souhaité (pipes statusLabel et levelLabel)', () => {
    fixture.componentRef.setInput('requests', [makeRequest({ status: 'IN_PROGRESS' })]);
    fixture.detectChanges();
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('En cours');
    expect(text).toContain('Souhaite : Intermédiaire');
  });

  it('émet la demande cliquée via @Output selectRequest', () => {
    const request = makeRequest();
    fixture.componentRef.setInput('requests', [request]);
    fixture.detectChanges();

    let emitted: ContactRequest | undefined;
    fixture.componentInstance.selectRequest.subscribe((value) => (emitted = value));
    fixture.nativeElement.querySelector('button').click();

    expect(emitted).toBe(request);
  });
});
