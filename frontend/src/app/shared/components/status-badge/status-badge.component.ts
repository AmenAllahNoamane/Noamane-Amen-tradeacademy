import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { AnyStatus, StatusLabelPipe } from '../../pipes/status-label.pipe';

/** Couleur du badge (tokens d'état de docs/design-tokens.md). */
type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

/** Couleur associée à chaque statut (apprenants, demandes de contact, publication des formations). */
const TONES: Record<AnyStatus, Tone> = {
  active: 'success',
  expiring: 'warning',
  expired: 'error',
  inactive: 'neutral',
  NEW: 'info',
  IN_PROGRESS: 'warning',
  ACCEPTED: 'success',
  REJECTED: 'neutral', // maquette « Admin · Demandes » : ○ Refusée (puce creuse, sans couleur)
  published: 'success',
  draft: 'neutral', // maquette « Admin · Formations » : ● Brouillon, sans couleur d'état
  // Maquette « Apprenant · Tableau de bord » : ● Terminée (vert), ● En cours (bleu), ○ Verrouillée
  completed: 'success',
  started: 'info',
  not_started: 'neutral',
  locked: 'neutral',
};

/** Classes Tailwind par couleur : texte, fond et bordure du badge, puis couleur de la puce. */
const TONE_CLASSES: Record<Tone, { badge: string; dot: string }> = {
  success: { badge: 'text-success bg-success-bg border-success-border', dot: 'bg-success' },
  warning: { badge: 'text-warning bg-warning-bg border-warning-border', dot: 'bg-warning' },
  error: { badge: 'text-error bg-error-bg border-error-border', dot: 'bg-error' },
  info: { badge: 'text-info bg-info-bg border-info-border', dot: 'bg-info' },
  // « Désactivé » : badge sans couleur, puce creuse (maquette « Admin · Apprenants »).
  neutral: { badge: 'text-text-muted border-border-strong', dot: 'border border-text-muted' },
};

/**
 * Badge de statut « pastille + libellé » (ex. ● Actif, ● Expiré, ○ Désactivé).
 * Composant PRÉSENTATIONNEL : il reçoit le code du statut (@Input) et en déduit la couleur ;
 * le libellé français vient du pipe statusLabel.
 * Utilisé par : liste et formulaire des apprenants, liste et détail des demandes, formations,
 * cartes de formation de l'espace apprenant (CourseCard).
 */
@Component({
  selector: 'app-status-badge',
  imports: [StatusLabelPipe],
  template: `
    <span
      class="inline-flex h-7 items-center gap-2 whitespace-nowrap rounded-pill border px-3 text-body-sm font-semibold"
      [class]="classes.badge"
    >
      <span class="h-1.5 w-1.5 shrink-0 rounded-full" [class]="classes.dot" aria-hidden="true"></span>
      {{ status | statusLabel }}
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  /** Code du statut : 'active', 'expired', 'NEW', 'IN_PROGRESS', 'published', 'completed', 'locked'… */
  @Input({ required: true }) status!: AnyStatus;

  /** Classes calculées à chaque affichage (getter simple : pas besoin de signal ici). */
  protected get classes(): { badge: string; dot: string } {
    return TONE_CLASSES[TONES[this.status] ?? 'neutral'];
  }
}
