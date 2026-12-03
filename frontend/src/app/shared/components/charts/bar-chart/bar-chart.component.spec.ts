import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { ChartFrameComponent } from '../chart-frame/chart-frame.component';
import { BarChartComponent } from './bar-chart.component';

describe('BarChartComponent', () => {
  let fixture: ComponentFixture<BarChartComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BarChartComponent] });
    fixture = TestBed.createComponent(BarChartComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('title', 'Demandes par statut');
  });

  /** Simule l'entrée de la carte dans l'écran (normalement détectée par IntersectionObserver). */
  function showChart(): void {
    fixture.debugElement.query(By.directive(ChartFrameComponent)).componentInstance.visible.emit();
    fixture.detectChanges();
  }

  it('affiche un squelette (et aucun canvas) pendant le chargement', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    showChart();

    expect(element.querySelector('[data-testid="chart-skeleton"]')).not.toBeNull();
    expect(element.querySelector('canvas')).toBeNull();
    expect(element.querySelector('section')?.getAttribute('aria-busy')).toBe('true');
  });

  it('affiche l’état vide quand toutes les valeurs valent 0', () => {
    fixture.componentRef.setInput('data', [
      { label: 'Nouvelle', value: 0 },
      { label: 'Refusée', value: 0 },
    ]);
    fixture.componentRef.setInput('emptyMessage', 'Aucune demande reçue.');
    fixture.detectChanges();
    showChart();

    expect(element.querySelector('[data-testid="chart-empty"]')?.textContent).toContain('Aucune demande reçue.');
    expect(element.querySelector('canvas')).toBeNull();
  });

  it('dessine un canvas role="img" avec un résumé accessible en français', () => {
    fixture.componentRef.setInput('data', [
      { label: 'Nouvelle', value: 3 },
      { label: 'Acceptée', value: 1 },
    ]);
    fixture.componentRef.setInput('unit', { singular: 'demande', plural: 'demandes' });
    fixture.detectChanges();
    showChart();

    const canvas = element.querySelector('canvas');
    expect(canvas).not.toBeNull();
    expect(canvas?.getAttribute('role')).toBe('img');
    expect(canvas?.getAttribute('aria-label')).toBe('Demandes par statut : Nouvelle 3 demandes, Acceptée 1 demande.');
  });

  it('formate les pourcentages à la française dans le résumé', () => {
    fixture.componentRef.setInput('data', [{ label: 'Analyse technique', value: 42 }]);
    fixture.componentRef.setInput('format', 'percent');
    fixture.componentRef.setInput('horizontal', true);
    fixture.detectChanges();
    showChart();

    // Intl fr-FR sépare le nombre et « % » par une espace insécable étroite.
    const label = element.querySelector('canvas')?.getAttribute('aria-label') ?? '';
    expect(label.replace(/\s/g, ' ')).toBe('Demandes par statut : Analyse technique 42 %.');
  });

  it('affiche l’erreur et émet retry au clic sur « Réessayer »', () => {
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    fixture.componentRef.setInput('error', 'Serveur injoignable.');
    fixture.detectChanges();

    element.querySelector<HTMLButtonElement>('[role="alert"] button')?.click();
    expect(element.textContent).toContain('Serveur injoignable.');
    expect(retry).toHaveBeenCalled();
  });
});
