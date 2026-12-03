import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ContactRequest, ContactStatus, Level } from '../../../../core/models';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';
import { StatusLabelPipe } from '../../../../shared/pipes/status-label.pipe';

/** « +21698112457 » → « +216 98 112 457 » (numéro tunisien) ; autre format : inchangé. */
export function formatPhone(phone: string): string {
  const match = /^\+216(\d{2})(\d{3})(\d{3})$/.exec(phone);
  return match ? `+216 ${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** Une étape du suivi « Demande reçue → Contact établi → Paiement hors site → Compte créé ». */
interface Step {
  label: string;
  detail: string;
  done: boolean;
}

/**
 * Panneau de droite de la page Demandes : coordonnées (avec copie), tarif du niveau souhaité,
 * dernière action, message du demandeur, suivi en 4 étapes et actions selon le statut.
 *
 * Composant PRÉSENTATIONNEL :
 * - @Input request (demande affichée), level (niveau souhaité, pour le tarif), busy (action en cours) ;
 * - @Output statusChange (nouveau statut demandé), remove (suppression demandée).
 * C'est la PAGE qui appelle l'API et qui demande une confirmation avant « Refuser » ou « Supprimer ».
 * La création du compte est un simple lien vers le formulaire d'apprenant pré-rempli
 * (/admin/users/new?fromRequest=<id>).
 */
@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, DatePipe, NgTemplateOutlet, StatusBadgeComponent, LevelLabelPipe, StatusLabelPipe],
  template: `
    <article class="rounded-md border border-border-subtle bg-surface p-10 tablet:p-card" aria-labelledby="request-name">
      <!-- En-tête -->
      <div class="flex flex-wrap items-start justify-between gap-4">
        <p class="eyebrow">
          Demande n° {{ reference }} · reçue le {{ request.createdAt | date: "dd/MM/yyyy 'à' HH 'h' mm" }}
        </p>
        <span class="rounded-xs border border-border-strong px-3 py-2 font-mono text-caption uppercase tracking-table">
          Souhaité <strong class="font-semibold text-text">{{ request.desiredLevel | levelLabel }}</strong>
        </span>
      </div>
      <h2 id="request-name" class="mt-4 font-display text-display-sm mobile:text-display-sm-m">{{ request.fullName }}</h2>
      <div class="mt-4">
        <app-status-badge [status]="request.status" />
      </div>

      <hr class="my-8 border-border-subtle" />

      <!-- Coordonnées et informations -->
      <dl class="grid grid-cols-2 gap-4 tablet:grid-cols-1">
        <div class="flex items-center gap-4 rounded-md border border-border-subtle bg-bg-sunken p-5">
          <svg class="shrink-0 text-text-muted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
          </svg>
          <div class="min-w-0 flex-1">
            <dt class="text-body-sm text-text-muted">E-mail</dt>
            <dd class="truncate text-body font-semibold">
              <a [href]="'mailto:' + request.email" class="hover:underline">{{ request.email }}</a>
            </dd>
          </div>
          <button type="button" class="flex h-touch w-touch shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:text-text" [attr.aria-label]="copied() === 'email' ? 'E-mail copié' : 'Copier l’e-mail'" (click)="copy('email', request.email)">
            @if (copied() === 'email') { <span class="text-caption text-success">Copié</span> } @else { <ng-container *ngTemplateOutlet="copyIcon" /> }
          </button>
        </div>

        <div class="flex items-center gap-4 rounded-md border border-border-subtle bg-bg-sunken p-5">
          <svg class="shrink-0 text-text-muted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
          </svg>
          <div class="min-w-0 flex-1">
            <dt class="text-body-sm text-text-muted">Téléphone</dt>
            <dd class="truncate font-mono text-body font-medium">
              <a [href]="'tel:' + request.phone" class="hover:underline">{{ phone }}</a>
            </dd>
          </div>
          <button type="button" class="flex h-touch w-touch shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:text-text" [attr.aria-label]="copied() === 'phone' ? 'Téléphone copié' : 'Copier le téléphone'" (click)="copy('phone', request.phone)">
            @if (copied() === 'phone') { <span class="text-caption text-success">Copié</span> } @else { <ng-container *ngTemplateOutlet="copyIcon" /> }
          </button>
        </div>

        <div class="flex items-center gap-4 rounded-md border border-border-subtle bg-bg-sunken p-5">
          <svg class="shrink-0 text-text-muted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3l9 5-9 5-9-5 9-5Zm-9 9l9 5 9-5" />
          </svg>
          <div class="min-w-0 flex-1">
            <dt class="text-body-sm text-text-muted">Tarif du niveau</dt>
            <dd class="text-body font-semibold">
              @if (level) {
                {{ level.price }} TND / 6 mois · {{ level.yearlyPrice }} TND / 1 an
              } @else {
                —
              }
            </dd>
          </div>
        </div>

        <div class="flex items-center gap-4 rounded-md border border-border-subtle bg-bg-sunken p-5">
          <svg class="shrink-0 text-text-muted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
          <div class="min-w-0 flex-1">
            <dt class="text-body-sm text-text-muted">Dernière action</dt>
            <dd class="text-body font-semibold">
              @if (request.handledAt) {
                {{ request.status | statusLabel }} le {{ request.handledAt | date: "dd/MM 'à' HH 'h' mm" }}
              } @else {
                Aucune — à rappeler
              }
            </dd>
          </div>
        </div>
      </dl>

      <!-- Message du demandeur -->
      <section class="mt-8 rounded-md border border-border-subtle bg-bg-sunken p-8 mobile:p-5" aria-label="Message du demandeur">
        <p class="eyebrow">Message du demandeur</p>
        <p class="mt-4 whitespace-pre-line font-mono text-body-sm leading-relaxed text-text-muted">
          {{ request.message || 'Aucun message.' }}
        </p>
      </section>

      <!-- Suivi en 4 étapes -->
      <ol class="mt-10 grid grid-cols-4 gap-4 mobile:grid-cols-2" aria-label="Suivi de la demande">
        @for (step of steps; track step.label) {
          <li class="relative pt-8">
            <!-- trait vers l'étape suivante (plein si l'étape est franchie) -->
            <span class="absolute left-0 right-[-16px] top-[9px] h-px" [class]="step.done ? 'bg-accent' : 'bg-border-subtle'" aria-hidden="true"></span>
            <span
              class="absolute left-0 top-0 h-5 w-5 rounded-full border-2"
              [class]="step.done ? 'border-accent bg-accent' : 'border-text-muted bg-surface'"
              aria-hidden="true"
            ></span>
            <p class="text-body font-semibold" [class.text-text-muted]="!step.done">{{ step.label }}</p>
            <p class="mt-1 text-body text-text-muted">{{ step.detail }}</p>
            <span class="sr-only">{{ step.done ? '(fait)' : '(à faire)' }}</span>
          </li>
        }
      </ol>

      <hr class="my-8 border-border-subtle" />

      <!-- Actions selon le statut -->
      <div class="flex flex-wrap items-center justify-end gap-4">
        <p class="mr-auto text-body text-text-muted">{{ hint }}</p>

        @switch (request.status) {
          @case ('NEW') {
            <button type="button" class="btn-secondary" [disabled]="busy" (click)="statusChange.emit('IN_PROGRESS')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
              </svg>
              Marquer « en cours »
            </button>
            <button type="button" class="btn-danger" [disabled]="busy" (click)="statusChange.emit('REJECTED')">Refuser</button>
          }
          @case ('IN_PROGRESS') {
            <button type="button" class="btn-secondary" [disabled]="busy" (click)="statusChange.emit('ACCEPTED')">Paiement reçu · accepter</button>
            <button type="button" class="btn-danger" [disabled]="busy" (click)="statusChange.emit('REJECTED')">Refuser</button>
          }
          @case ('REJECTED') {
            <button type="button" class="btn-secondary" [disabled]="busy" (click)="statusChange.emit('IN_PROGRESS')">Rouvrir la demande</button>
            <button type="button" class="btn-danger" [disabled]="busy" (click)="remove.emit()">Supprimer</button>
          }
        }
      </div>

      @if (request.user; as account) {
        <div class="mt-4 flex justify-end">
          <a class="btn-primary" [routerLink]="['/admin/users', account._id, 'edit']">Voir le compte</a>
        </div>
      } @else if (request.status !== 'REJECTED') {
        <div class="mt-4 flex justify-end">
          <a class="btn-primary" routerLink="/admin/users/new" [queryParams]="{ fromRequest: request._id }" [class.pointer-events-none]="busy">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Créer le compte
          </a>
        </div>
      }
    </article>

    <!-- Icône « copier » réutilisée par les deux boutons -->
    <ng-template #copyIcon>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
        <rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </svg>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestDetailComponent {
  @Input({ required: true }) request!: ContactRequest;
  /** Niveau souhaité (pour afficher son tarif) ; null si les niveaux ne sont pas chargés. */
  @Input() level: Level | null = null;
  /** Vrai pendant un appel à l'API : les boutons sont désactivés. */
  @Input() busy = false;

  /** Nouveau statut demandé (REJECTED : la page demande d'abord une confirmation). */
  @Output() statusChange = new EventEmitter<ContactStatus>();
  /** Suppression demandée (la page demande d'abord une confirmation). */
  @Output() remove = new EventEmitter<void>();

  /** Champ dont la valeur vient d'être copiée (retour visuel « Copié »). */
  protected readonly copied = signal<'email' | 'phone' | null>(null);

  /** Référence courte lisible : 6 derniers caractères de l'identifiant MongoDB. */
  protected get reference(): string {
    return this.request._id.slice(-6).toUpperCase();
  }

  protected get phone(): string {
    return formatPhone(this.request.phone);
  }

  /** Étapes franchies selon le statut : NEW → 1, IN_PROGRESS → 2, ACCEPTED → 3, compte créé → 4. */
  protected get steps(): Step[] {
    const { status, user } = this.request;
    const contacted = status === 'IN_PROGRESS' || status === 'ACCEPTED';
    const paid = status === 'ACCEPTED';
    return [
      { label: 'Demande reçue', detail: this.receivedLabel(), done: true },
      { label: 'Contact établi', detail: contacted ? 'fait' : status === 'REJECTED' ? '—' : 'à faire', done: contacted },
      { label: 'Paiement hors site', detail: paid ? 'confirmé' : status === 'REJECTED' ? '—' : 'en attente', done: paid },
      { label: 'Compte créé', detail: user ? user.email : '—', done: !!user },
    ];
  }

  /** Phrase d'aide à gauche des boutons. */
  protected get hint(): string {
    switch (this.request.status) {
      case 'NEW':
        return 'Rappelez sous 48 h ouvrées.';
      case 'IN_PROGRESS':
        return 'Confirmez le paiement hors site, puis créez le compte.';
      case 'ACCEPTED':
        return this.request.user ? 'Compte apprenant créé.' : 'Paiement confirmé : créez le compte apprenant.';
      case 'REJECTED':
        return 'Demande refusée.';
    }
  }

  protected copy(field: 'email' | 'phone', value: string): void {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        this.copied.set(field);
        setTimeout(() => this.copied.set(null), 2000); // le « Copié » disparaît après 2 s
      })
      .catch(() => this.copied.set(null));
  }

  /** « aujourd'hui à 19 h 42 », sinon « le 28/11 ». */
  private receivedLabel(): string {
    const date = new Date(this.request.createdAt);
    const isToday = date.toDateString() === new Date().toDateString();
    const time = `${date.getHours()} h ${String(date.getMinutes()).padStart(2, '0')}`;
    if (isToday) return `aujourd'hui à ${time}`;
    return `le ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  }
}
