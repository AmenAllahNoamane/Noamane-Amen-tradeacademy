import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { PasswordFieldComponent } from './password-field.component';

describe('PasswordFieldComponent', () => {
  let fixture: ComponentFixture<PasswordFieldComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PasswordFieldComponent] });
    fixture = TestBed.createComponent(PasswordFieldComponent);
    // @Input obligatoires : on les fournit comme le ferait la page parente.
    fixture.componentRef.setInput('control', new FormControl('Secret123', { nonNullable: true }));
    fixture.componentRef.setInput('inputId', 'password');
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  it('masque le mot de passe par défaut et relie le label au champ', () => {
    const input = element.querySelector('input') as HTMLInputElement;
    expect(input.type).toBe('password');
    expect(input.value).toBe('Secret123');
    expect(element.querySelector('label')?.getAttribute('for')).toBe('password');
  });

  it("affiche le mot de passe au clic sur l'œil et émet visibilityChange", () => {
    const emitted: boolean[] = [];
    fixture.componentInstance.visibilityChange.subscribe((visible) => emitted.push(visible));

    (element.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect((element.querySelector('input') as HTMLInputElement).type).toBe('text');
    expect(emitted).toEqual([true]);
  });
});
