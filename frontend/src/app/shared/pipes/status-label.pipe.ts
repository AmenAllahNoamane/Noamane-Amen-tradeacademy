import { Pipe, PipeTransform } from '@angular/core';

import { ContactStatus, CourseProgressStatus, UserStatus } from '../../core/models';

/**
 * Statut AFFICHÉ d'un apprenant : les 3 statuts de l'API + « expiring » (actif mais l'accès se
 * termine dans moins de 30 jours), calculé côté client uniquement pour l'affichage (maquette).
 */
export type UserDisplayStatus = UserStatus | 'expiring';

/** État de publication d'une formation (champ isPublished), pour le badge « Publiée / Brouillon ». */
export type PublicationStatus = 'published' | 'draft';

/** Libellés français des statuts : apprenants, demandes de contact, publication, progression. */
/** Tous les statuts connus du pipe (et du composant StatusBadge). */
export type AnyStatus = UserDisplayStatus | ContactStatus | PublicationStatus | CourseProgressStatus;

export const STATUS_LABELS: Record<AnyStatus, string> = {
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
  // Progression d'un apprenant dans une formation (cartes du tableau de bord)
  completed: 'Terminée',
  started: 'En cours',
  not_started: 'À commencer',
  locked: 'Verrouillée',
};

/**
 * Traduit un code de statut de l'API en libellé français.
 *   {{ 'expired' | statusLabel }}   → « Expiré »
 *   {{ request.status | statusLabel }} → « En cours »
 * Un statut inconnu est renvoyé tel quel (plutôt qu'une case vide).
 */
@Pipe({ name: 'statusLabel', standalone: true, pure: true })
export class StatusLabelPipe implements PipeTransform {
  transform(status: AnyStatus | string | null | undefined): string {
    if (!status) {
      return '';
    }
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status;
  }
}
