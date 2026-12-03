import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountUpDirective, easeOutCubic } from './count-up.directive';

@Component({
  imports: [CountUpDirective],
  template: `<span [appCountUp]="value"></span>`,
})
class HostComponent {
  value = 1234;
}

/** Simule window.matchMedia : `reduced` = l'utilisateur demande moins d'animations. */
function mockReducedMotion(reduced: boolean): void {
  spyOn(window, 'matchMedia').and.returnValue({ matches: reduced } as MediaQueryList);
}

describe('CountUpDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let span: HTMLElement;

  function create(): void {
    fixture = TestBed.createComponent(HostComponent);
    span = fixture.nativeElement.querySelector('span');
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [HostComponent] }));

  it('affiche directement la valeur finale si prefers-reduced-motion est actif', () => {
    mockReducedMotion(true);
    const raf = spyOn(window, 'requestAnimationFrame');
    create();
    fixture.detectChanges();

    expect(raf).not.toHaveBeenCalled();
    // Formatage français : espace insécable fine entre les milliers.
    expect(span.textContent?.replace(/\s/g, ' ')).toBe('1 234');
  });

  it('anime de 0 jusqu’à la valeur finale', () => {
    mockReducedMotion(false);
    // Chaque image demandée est exécutée « plus tard » à la main pour contrôler le temps.
    const frames: FrameRequestCallback[] = [];
    spyOn(window, 'requestAnimationFrame').and.callFake((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const start = performance.now();
    create();
    fixture.componentInstance.value = 100;
    fixture.detectChanges();

    frames.shift()!(start); // première image : tout début de l'animation
    expect(Number(span.textContent)).toBeLessThan(100);

    frames.shift()!(start + 10_000); // bien après la durée (800 ms) : animation terminée
    expect(span.textContent).toBe('100');
    expect(frames.length).toBe(0); // plus aucune image demandée
  });

  it('easeOutCubic part de 0, arrive à 1 et ralentit à la fin', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});
