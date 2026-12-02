import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastService, ToastType } from '../../../core/services/toast.service';

/**
 * Affiche les toasts du ToastService en bas à droite de l'écran.
 * Monté une seule fois dans app.component.html. Il lit directement le signal du service :
 * dès qu'un toast est ajouté ou retiré, la vue se met à jour (même en OnPush).
 */
@Component({
  selector: 'app-toast-container',
  templateUrl: './toast-container.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);

  /** Classes Tailwind (tokens d'état) selon le type de toast. */
  protected readonly typeClasses: Record<ToastType, string> = {
    success: 'border-success-border text-success',
    error: 'border-error-border text-error',
    warning: 'border-warning-border text-warning',
    info: 'border-info-border text-info',
  };

  /** Libellé lu par les lecteurs d'écran avant le message. */
  protected readonly typeLabels: Record<ToastType, string> = {
    success: 'Succès',
    error: 'Erreur',
    warning: 'Attention',
    info: 'Information',
  };
}
