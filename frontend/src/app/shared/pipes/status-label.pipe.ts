import { Pipe, PipeTransform } from '@angular/core';

import { ContactStatus, UserStatus } from '../../core/models';

/**
 * Statut AFFICHÉ d'un apprenant : les 3 statuts de l'API + « expiring » (actif mais l'accès se
 * termine dans moins de 30 jours), calculé côté client uniquement pour l'affichage (maquette).
 */
export type UserDisplayStatus = UserStatus | 'expiring';

/** État de publication d'une formation (champ isPublished), pour le badge « Publiée / Brouillon ». */
export type PublicationStatus = 'published' | 'draft';

/** Libellés français des statuts d'apprenant (liste admin) et des demandes de contact. */
export const STATUS_LABELS: Record<UserDisplayStatus | ContactStatus | PublicationStatus, string> = {
  // Apprenants (statut calculé par l'API, + « expiring » calculé pour l'affichage)
  active: 'Actif',
  expiring: 'Expire bientôt',
  inactive: 'Désactivé',
  expired: 'Expiré',
  // Demandes d'inscription
  NEW: 'Nouvelle',
  IN_PROGRESS: 'En cours',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
  // Formations
  published: 'Publiée',
  draft: 'Brouillon',
};

/**
 * Traduit un code de statut de l'API en libellé français.
 *   {{ 'expired' | statusLabel }}   → « Expiré »
 *   {{ request.status | statusLabel }} → « En cours »
 * Un statut inconnu est renvoyé tel quel (plutôt qu'une case vide).
 */
@Pipe({ name: 'statusLabel', standalone: true, pure: true })
export class StatusLabelPipe implements PipeTransform {
  transform(status: UserDisplayStatus | ContactStatus | PublicationStatus | string | null | undefined): string {
    if (!status) {
      return '';
    }
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status;
  }
}
