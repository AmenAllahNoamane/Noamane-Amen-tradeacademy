import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  let fixture: ComponentFixture<StatusBadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StatusBadgeComponent] }).compileComponents();
    fixture = TestBed.createComponent(StatusBadgeComponent);
  });

  /** Affiche le badge pour un statut et renvoie l'élément <span> principal. */
  function render(status: 'active' | 'expiring' | 'expired' | 'inactive'): HTMLElement {
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('span');
  }

  it('affiche le libellé français via le pipe statusLabel', () => {
    expect(render('expiring').textContent?.trim()).toBe('Expire bientôt');
  });

  it('utilise la couleur « success » pour un compte actif', () => {
    expect(render('active').classList).toContain('text-success');
  });

  it('utilise la couleur « error » pour un accès expiré', () => {
    expect(render('expired').classList).toContain('text-error');
  });

  it('affiche « Désactivé » sans couleur d’état pour un compte inactif', () => {
    const badge = render('inactive');
    expect(badge.textContent?.trim()).toBe('Désactivé');
    expect(badge.classList).toContain('text-text-muted');
  });
});
