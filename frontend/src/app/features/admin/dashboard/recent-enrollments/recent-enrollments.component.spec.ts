import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RecentEnrollment, RecentEnrollmentsComponent, enrollmentStatus } from './recent-enrollments.component';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date(2026, 11, 3).getTime();

describe('enrollmentStatus', () => {
  it('« expired » si l’inscription est expirée', () => {
    expect(enrollmentStatus({ isExpired: true, endDate: new Date(now - DAY).toISOString() }, now)).toBe('expired');
  });

  it('« expiring » si la fin est dans 30 jours ou moins', () => {
    expect(enrollmentStatus({ isExpired: false, endDate: new Date(now + 10 * DAY).toISOString() }, now)).toBe('expiring');
  });

  it('« active » sinon', () => {
    expect(enrollmentStatus({ isExpired: false, endDate: new Date(now + 90 * DAY).toISOString() }, now)).toBe('active');
  });
});

describe('RecentEnrollmentsComponent', () => {
  let fixture: ComponentFixture<RecentEnrollmentsComponent>;
  let element: HTMLElement;

  const enrollment: RecentEnrollment = {
    _id: 'e1',
    user: { _id: 'u1', firstName: 'Sara', lastName: 'Benali', email: 'sara@example.com' },
    level: { number: 2, title: 'Intermédiaire' },
    startDate: '2026-12-01T00:00:00.000Z',
    durationMonths: 6,
    endDate: '2027-06-01T00:00:00.000Z',
    isExpired: false,
    createdAt: '2026-12-01T00:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RecentEnrollmentsComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(RecentEnrollmentsComponent);
    element = fixture.nativeElement as HTMLElement;
  });

  it('affiche l’apprenant, le niveau, la durée et un lien vers sa fiche', () => {
    fixture.componentRef.setInput('enrollments', [enrollment]);
    fixture.detectChanges();

    const text = element.textContent ?? '';
    expect(text).toContain('Sara Benali');
    expect(text).toContain('Intermédiaire · 6 mois');
    expect(element.querySelector('a[href="/admin/users/u1/edit"]')).not.toBeNull();
  });

  it('affiche un état vide sans inscription', () => {
    fixture.componentRef.setInput('enrollments', []);
    fixture.detectChanges();
    expect(element.textContent).toContain('Aucune inscription');
  });

  it('émet retry au clic sur « Réessayer » en cas d’erreur', () => {
    let retried = false;
    fixture.componentInstance.retry.subscribe(() => (retried = true));
    fixture.componentRef.setInput('error', 'Serveur injoignable.');
    fixture.detectChanges();

    (element.querySelector('button') as HTMLButtonElement).click();
    expect(retried).toBeTrue();
  });
});
