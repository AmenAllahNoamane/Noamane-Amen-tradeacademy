import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, Input, Output } from '@angular/core';

/**
 * Fenêtre de confirmation avant une action importante (désactiver un compte, supprimer…).
 * Composant PRÉSENTATIONNEL : le parent décide quand l'ouvrir (@Input open) et réagit au choix
 * de l'utilisateur via deux événements (@Output confirmed / cancelled).
 * Échap ou un clic sur le fond = annuler.
 *
 * Utilisation :
 *   <app-confirm-dialog [open]="!!toDisable()" title="Désactiver le compte ?" message="…"
 *                       confirmLabel="Désactiver" [danger]="true"
 *                       (confirmed)="disable()" (cancelled)="toDisable.set(null)" />
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (open) {
      <div class="fixed inset-0 z-modal flex items-center justify-center bg-overlay p-4 backdrop-blur-overlay" (click)="cancel()">
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-message"
          class="w-full max-w-md animate-modal-in rounded-lg border border-border-strong bg-surface p-card shadow-modal"
          (click)="$event.stopPropagation()"
        >
          <h2 id="confirm-dialog-title" class="font-display text-title-md">{{ title }}</h2>
          <p id="confirm-dialog-message" class="mt-3 text-body text-text-muted">{{ message }}</p>
          <div class="mt-8 flex justify-end gap-3">
            <button type="button" class="btn-secondary" (click)="cancel()" [disabled]="busy">{{ cancelLabel }}</button>
            <button
              type="button"
              [class]="danger ? 'btn-danger' : 'btn-primary'"
              (click)="confirmed.emit()"
              [disabled]="busy"
            >
              {{ busy ? 'Patientez…' : confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input({ required: true }) title!: string;
  @Input() message = '';
  @Input() confirmLabel = 'Confirmer';
  @Input() cancelLabel = 'Annuler';
  /** Action destructrice : bouton de confirmation de couleur « error ». */
  @Input() danger = false;
  /** Requête en cours : boutons désactivés. */
  @Input() busy = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  /** Touche Échap = annuler (seulement si la fenêtre est ouverte). */
  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open) {
      this.cancel();
    }
  }

  protected cancel(): void {
    if (!this.busy) {
      this.cancelled.emit();
    }
  }
}
