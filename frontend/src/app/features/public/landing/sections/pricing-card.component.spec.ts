import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Level } from '../../../../core/models';
import { PricingCardComponent } from './pricing-card.component';

describe('PricingCardComponent', () => {
  let fixture: ComponentFixture<PricingCardComponent>;
  let component: PricingCardComponent;

  const level: Level = {
    _id: 'l2',
    number: 2,
    title: 'Intermédiaire',
    description: 'Construire votre méthode.',
    price: 890,
    yearlyPrice: 1490,
    features: ['Price action', 'Plan de trading'],
    createdAt: '',
    updatedAt: '',
  };

  /** Crée la carte avec les entrées voulues puis lance la détection de changements. */
  function render(inputs: { period?: 6 | 12; featured?: boolean } = {}): HTMLElement {
    fixture.componentRef.setInput('level', level);
    fixture.componentRef.setInput('period', inputs.period ?? 6);
    fixture.componentRef.setInput('featured', inputs.featured ?? false);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PricingCardComponent] });
    fixture = TestBed.createComponent(PricingCardComponent);
    component = fixture.componentInstance;
  });

  it('affiche le titre, le prix 6 mois et les points forts', () => {
    const el = render();
    expect(el.querySelector('h3')?.textContent).toContain('Intermédiaire');
    expect(el.querySelector('.amount')?.textContent).toContain('890');
    expect(el.querySelectorAll('.features li').length).toBe(2);
  });

  it('affiche le prix 1 an et l’économie réalisée', () => {
    const el = render({ period: 12 });
    // Intl ajoute une espace insécable entre les milliers : on la retire pour comparer.
    expect(el.querySelector('.amount')?.textContent?.replace(/\s/g, '')).toBe('1490');
    expect(component.savingPercent).toBe(16); // 1 - 1490 / (2 × 890) ≈ 16 %
  });

  it('affiche le badge « Le plus choisi » seulement si la carte est mise en avant', () => {
    expect(render().querySelector('.ribbon')).toBeNull();
    expect(render({ featured: true }).querySelector('.ribbon')?.textContent).toContain('Le plus choisi');
  });

  it('émet le numéro du niveau au clic sur « Demander »', () => {
    const el = render();
    let chosen: number | undefined;
    component.choose.subscribe((value) => (chosen = value));
    el.querySelector<HTMLButtonElement>('button')!.click();
    expect(chosen).toBe(2);
  });
});
