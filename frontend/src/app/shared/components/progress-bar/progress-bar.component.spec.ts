import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgressBarComponent } from './progress-bar.component';

describe('ProgressBarComponent', () => {
  let fixture: ComponentFixture<ProgressBarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ProgressBarComponent] }).compileComponents();
    fixture = TestBed.createComponent(ProgressBarComponent);
  });

  function bar(): HTMLElement {
    return fixture.nativeElement.querySelector('[role="progressbar"]');
  }

  it('reflète la valeur reçue en @Input (aria-valuenow et largeur)', () => {
    fixture.componentRef.setInput('value', 42);
    fixture.detectChanges();
    expect(bar().getAttribute('aria-valuenow')).toBe('42');
    expect((bar().firstElementChild as HTMLElement).style.width).toBe('42%');
  });

  it('borne la valeur entre 0 et 100', () => {
    fixture.componentRef.setInput('value', 140);
    fixture.detectChanges();
    expect(bar().getAttribute('aria-valuenow')).toBe('100');
  });

  it('affiche le pourcentage seulement si showValue est vrai', () => {
    fixture.componentRef.setInput('value', 30);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('30 %');

    fixture.componentRef.setInput('showValue', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('30 %');
  });
});
