import { fakeAsync, tick } from '@angular/core/testing';
import { FormControl, ValidationErrors } from '@angular/forms';
import { Observable, of, throwError } from 'rxjs';

import { UserService } from '../../core/services/user.service';
import { EMAIL_CHECK_DEBOUNCE_MS, uniqueEmailValidator } from './unique-email.validator';

describe('uniqueEmailValidator', () => {
  // Faux UserService : on contrôle la réponse de checkEmail sans faire de vraie requête HTTP.
  let userService: jasmine.SpyObj<UserService>;

  beforeEach(() => {
    userService = jasmine.createSpyObj<UserService>('UserService', ['checkEmail']);
  });

  /** Lance le validateur et renvoie le résultat une fois le délai d'anti-rebond écoulé. */
  function validate(email: string, excludeId?: () => string | undefined): ValidationErrors | null | undefined {
    let result: ValidationErrors | null | undefined;
    const validator = uniqueEmailValidator(userService, excludeId);
    (validator(new FormControl(email)) as Observable<ValidationErrors | null>).subscribe((value) => (result = value));
    tick(EMAIL_CHECK_DEBOUNCE_MS);
    return result;
  }

  it('renvoie null si l’e-mail est libre', fakeAsync(() => {
    userService.checkEmail.and.returnValue(of(true));
    expect(validate('nouveau@test.tn')).toBeNull();
    expect(userService.checkEmail).toHaveBeenCalledWith('nouveau@test.tn', undefined);
  }));

  it('renvoie { emailTaken: true } si l’e-mail est déjà utilisé', fakeAsync(() => {
    userService.checkEmail.and.returnValue(of(false));
    expect(validate('pris@test.tn')).toEqual({ emailTaken: true });
  }));

  it('normalise l’e-mail et transmet excludeId en modification', fakeAsync(() => {
    userService.checkEmail.and.returnValue(of(true));
    validate('  Ali@Test.TN ', () => 'abc123');
    expect(userService.checkEmail).toHaveBeenCalledWith('ali@test.tn', 'abc123');
  }));

  it('n’appelle pas l’API pour un e-mail vide ou mal formé', fakeAsync(() => {
    expect(validate('')).toBeNull();
    expect(validate('pas-un-email')).toBeNull();
    expect(userService.checkEmail).not.toHaveBeenCalled();
  }));

  it('ne bloque pas le formulaire si l’API est en erreur', fakeAsync(() => {
    userService.checkEmail.and.returnValue(throwError(() => new Error('réseau')));
    expect(validate('ali@test.tn')).toBeNull();
  }));
});
