import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { ChangePasswordRequest, MessageResponse } from '../../../core/models';
import { AuthStore } from '../../../core/stores/auth.store';
import { ChangePasswordFormComponent } from './change-password-form.component';

describe('ChangePasswordFormComponent', () => {
  let fixture: ComponentFixture<ChangePasswordFormComponent>;
  let element: HTMLElement;
  // Faux AuthStore : on contrôle la réponse de changePassword sans appeler l'API.
  let changePassword: jasmine.Spy<(body: ChangePasswordRequest) => Observable<MessageResponse>>;

  beforeEach(() => {
    changePassword = jasmine.createSpy('changePassword');
    TestBed.configureTestingModule({
      imports: [ChangePasswordFormComponent],
      providers: [{ provide: AuthStore, useValue: { changePassword } }],
    });
    fixture = TestBed.createComponent(ChangePasswordFormComponent);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  /** Saisit une valeur dans un champ comme le ferait l'utilisateur. */
  function type(id: string, value: string): void {
    const input = element.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur')); // marque le champ « touché » → affichage des erreurs
    fixture.detectChanges();
  }

  function submitButton(): HTMLButtonElement {
    return element.querySelector('button[type="submit"]') as HTMLButtonElement;
  }

  function fillValidForm(): void {
    type('currentPassword', 'Ancien123');
    type('newPassword', 'Nouveau123');
    type('confirmPassword', 'Nouveau123');
  }

  it('désactive le bouton et signale une confirmation différente (validateur passwordMatch)', () => {
    type('currentPassword', 'Ancien123');
    type('newPassword', 'Nouveau123');
    type('confirmPassword', 'Autre1234');

    expect(submitButton().disabled).toBeTrue();
    expect(element.textContent).toContain('Les mots de passe ne correspondent pas.');
  });

  it('coche les critères de robustesse respectés en direct', () => {
    type('newPassword', 'abcdefgh'); // 8 caractères et minuscules, mais ni majuscule ni chiffre
    const rules = Array.from(element.querySelectorAll('#newPassword-rules li'));
    const ok = rules.filter((li) => li.classList.contains('text-success')).length;
    expect(ok).toBe(2);
  });

  it('envoie le formulaire, émet (changed) puis vide les champs en cas de succès', () => {
    changePassword.and.returnValue(of({ message: 'Mot de passe modifié' }));
    let emitted = 0;
    fixture.componentInstance.changed.subscribe(() => emitted++);

    fillValidForm();
    submitButton().click();
    fixture.detectChanges();

    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'Ancien123',
      newPassword: 'Nouveau123',
      confirmPassword: 'Nouveau123',
    });
    expect(emitted).toBe(1);
    expect((element.querySelector('#newPassword') as HTMLInputElement).value).toBe('');
  });

  it("affiche sous le champ concerné l'erreur 400 renvoyée par l'API, sans émettre (changed)", () => {
    const apiError = new HttpErrorResponse({
      status: 400,
      error: { message: 'Mot de passe actuel incorrect', details: { currentPassword: 'Mot de passe actuel incorrect' } },
    });
    changePassword.and.returnValue(throwError(() => apiError));
    let emitted = 0;
    fixture.componentInstance.changed.subscribe(() => emitted++);

    fillValidForm();
    submitButton().click();
    fixture.detectChanges();

    expect(emitted).toBe(0);
    expect(element.querySelector('#currentPassword-error')?.textContent).toContain('Mot de passe actuel incorrect');
  });
});
