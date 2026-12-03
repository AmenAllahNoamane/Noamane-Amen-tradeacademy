import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { Level } from '../../../../core/models';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';

/** 1490 → « 1 490 » ; 12.5 → « 12,5 » (format français, 2 décimales au plus). */
const PRICE_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * Carte d'un niveau dans l'administration (F06) : titre, description, points forts, tarifs 6 mois / 1 an, contenu.
 * Composant PRÉSENTATIONNEL :
 * - @Input level : le niveau à afficher ; @Input featured : mise en avant (niveau 2, comme la landing) ;
 * - @Output edit : clic sur « Modifier » (la page ouvre alors le formulaire).
 * Tarifs formatés en français avec Intl.NumberFormat('fr-FR') : « 1 490 TND » (espace des milliers).
 * Choix mesuré : les pipes currency / number d'Angular ajoutaient 4 à 8 kB au bundle INITIAL
 * (table des devises, code de formatage), alors que l'API Intl du navigateur ne coûte rien.
 */
@Component({
  selector: 'app-level-card',
  imports: [LevelLabelPipe],
  template: `
    <article
      class="flex h-full flex-col rounded-md border bg-surface p-card transition-colors duration-base ease-standard mobile:p-card-m"
      [class]="featured ? 'border-border-strong shadow-featured' : 'border-border-subtle'"
      [attr.aria-labelledby]="'level-title-' + level.number"
    >
      <div class="flex items-center justify-between gap-3">
        <p class="eyebrow">{{ level.number | levelLabel: 'full' }}</p>
        @if (featured) {
          <span class="rounded-xs border border-border-strong px-2 py-0.5 font-mono text-caption uppercase text-accent-light">Recommandé</span>
        }
      </div>

      <h2 [id]="'level-title-' + level.number" class="mt-4 font-display text-title-lg mobile:text-title-lg-m">{{ level.title }}</h2>
      <p class="mt-3 text-body text-text-muted">{{ level.description || 'Aucune description.' }}</p>

      <!-- Points forts, dans l'ordre choisi par l'admin (ceux qu'affiche la landing). -->
      <div class="mt-5 flex-1">
        @if (level.features.length > 0) {
          <ul class="space-y-2" [attr.aria-label]="'Points forts du niveau ' + level.title">
            @for (feature of level.features; track $index) {
              <li class="flex items-start gap-2 text-label">
                <svg class="mt-0.5 shrink-0 text-accent-light" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>{{ feature }}</span>
              </li>
            }
          </ul>
        } @else {
          <p class="rounded-sm border border-warning-border bg-warning-bg px-3 py-2 text-caption text-warning">
            Aucun point fort : la carte de la page d'accueil sera vide. Cliquez sur « Modifier » pour en ajouter.
          </p>
        }
      </div>

      <!-- Tarifs : chiffres tabulaires, le tarif 6 mois en grand. -->
      <dl class="mt-6 grid grid-cols-2 gap-4 border-t border-border-subtle pt-5">
        <div>
          <dt class="font-mono text-caption uppercase text-text-muted">6 mois</dt>
          <dd class="mt-1 font-display text-stat-lg tabular-nums mobile:text-stat-lg-m">
            {{ formatPrice(level.price) }} <span class="font-mono text-body text-text-muted">TND</span>
          </dd>
        </div>
        <div>
          <dt class="font-mono text-caption uppercase text-text-muted">1 an</dt>
          <dd class="mt-1 font-display text-stat-lg tabular-nums text-text-muted mobile:text-stat-lg-m">
            {{ formatPrice(level.yearlyPrice) }} <span class="font-mono text-body">TND</span>
          </dd>
        </div>
      </dl>

      @if (level.courseCount !== undefined) {
        <p class="mt-4 font-mono text-caption text-text-muted">
          {{ level.courseCount }} {{ level.courseCount > 1 ? 'formations publiées' : 'formation publiée' }} ·
          {{ level.lessonCount }} {{ (level.lessonCount ?? 0) > 1 ? 'leçons' : 'leçon' }}
        </p>
      }

      <button type="button" class="btn-secondary mt-6 w-full" (click)="edit.emit(level)" [attr.aria-label]="'Modifier le niveau ' + level.title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
        </svg>
        Modifier
      </button>
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelCardComponent {
  /** Le niveau affiché. */
  @Input({ required: true }) level!: Level;
  /** true : carte mise en avant (bordure lumineuse, badge « Recommandé »). */
  @Input() featured = false;
  /** Clic sur « Modifier » : renvoie le niveau concerné. */
  @Output() readonly edit = new EventEmitter<Level>();

  protected formatPrice(price: number): string {
    return PRICE_FORMAT.format(price);
  }
}
