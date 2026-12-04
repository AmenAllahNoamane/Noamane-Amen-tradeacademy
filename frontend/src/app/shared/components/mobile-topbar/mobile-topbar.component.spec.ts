import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MobileTopbarComponent } from './mobile-topbar.component';

describe('MobileTopbarComponent', () => {
  let fixture: ComponentFixture<MobileTopbarComponent>;
  let button: HTMLButtonElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MobileTopbarComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(MobileTopbarComponent);
    fixture.componentRef.setInput('homeLink', '/admin');
    fixture.componentRef.setInput('menuId', 'admin-menu');
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('émet toggle au clic sur le burger', () => {
    let count = 0;
    fixture.componentInstance.toggle.subscribe(() => count++);
    button.click();
    expect(count).toBe(1);
  });

  it("reflète l'état reçu dans aria-expanded et le libellé", () => {
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-label')).toBe('Ouvrir le menu');
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-label')).toBe('Fermer le menu');
    expect(button.getAttribute('aria-controls')).toBe('admin-menu');
  });
});
