import { Pipe, PipeTransform } from '@angular/core';

import { ContactStatus, UserStatus } from '../../core/models';

/** Libellés français des statuts d'apprenant (liste admin) et des demandes de contact. */
export const STATUS_LABELS: Record<UserStatus | ContactStatus, string> = {
  // Apprenants (statut calculé par l'API)
  active: 'Actif',
  inactive: 'Inactif',
  expired: 'Expiré',
  // Demandes d'inscription
  NEW: 'Nouvelle',
  IN_PROGRESS: 'En cours',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
};

/**
 * Traduit un code de statut de l'API en libellé français.
 *   {{ 'expired' | statusLabel }}   → « Expiré »
 *   {{ request.status | statusLabel }} → « En cours »
 * Un statut inconnu est renvoyé tel quel (plutôt qu'une case vide).
 */
@Pipe({ name: 'statusLabel', standalone: true, pure: true })
export class StatusLabelPipe implements PipeTransform {
  transform(status: UserStatus | ContactStatus | string | null | undefined): string {
    if (!status) {
      return '';
    }
    return STATUS_LABELS[status as UserStatus | ContactStatus] ?? status;
  }
}
