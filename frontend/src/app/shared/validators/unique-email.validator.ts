import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';

import { UserService } from '../../core/services/user.service';

/** Même contrôle de format que le backend : inutile d'interroger l'API pour « abc ». */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Attente après la dernière frappe avant d'appeler l'API (en millisecondes). */
export const EMAIL_CHECK_DEBOUNCE_MS = 400;

/**
 * Validateur ASYNCHRONE : vérifie auprès de l'API (GET /users/check-email) que l'e-mail est libre.
 * Renvoie { emailTaken: true } si l'e-mail est déjà utilisé.
 *
 * - Anti-rebond : timer(400) puis switchMap. À chaque frappe, Angular se désabonne de l'Observable
 *   précédent, ce qui annule le minuteur : seule la dernière valeur déclenche une requête HTTP.
 * - excludeId : en modification, fonction qui renvoie l'id de l'apprenant édité, pour que son
 *   e-mail actuel ne soit pas considéré comme « pris ». Une fonction (et non une valeur) car l'id
 *   arrive par @Input après la création du formulaire.
 * - En cas d'erreur réseau / serveur : null (on ne bloque pas le formulaire ; le backend
 *   refusera de toute façon un doublon avec une erreur 409).
 *
 * Utilisation :
 *   email: ['', { validators: [Validators.required, Validators.email],
 *                 asyncValidators: [uniqueEmailValidator(this.userService, () => this.id)],
 *                 updateOn: 'change' }]
 */
export function uniqueEmailValidator(
  userService: UserService,
  excludeId?: () => string | undefined,
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const email = String(control.value ?? '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      return of(null); // vide ou mal formé : laissé aux validateurs synchrones
    }

    return timer(EMAIL_CHECK_DEBOUNCE_MS).pipe(
      switchMap(() => userService.checkEmail(email, excludeId?.())),
      map((available) => (available ? null : { emailTaken: true })),
      catchError(() => of(null)),
    );
  };
}
