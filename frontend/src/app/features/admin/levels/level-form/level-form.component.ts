import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Injector,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  afterNextRender,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';

import { Level, LevelUpdate } from '../../../../core/models';
import { arrayLengthValidator, trimmedLengthValidator } from '../../../../shared/validators/length.validators';
import { positiveNumberValidator } from '../../../../shared/validators/positive-number.validator';

/** Champs simples du formulaire (mêmes noms que l'API, pour reporter les erreurs `details` sous le bon champ). */
type LevelField = 'title' | 'description' | 'price' | 'yearlyPrice';

/** Messages d'erreur côté client, en français. */
const MESSAGES: Record<LevelField, string> = {
  title: 'Le titre est obligatoire (100 caractères maximum).',
  description: 'La description est obligatoire (1000 caractères maximum).',
  price: 'Le tarif 6 mois doit être un nombre strictement supérieur à 0.',
  yearlyPrice: 'Le tarif 1 an doit être un nombre strictement supérieur à 0.',
};

/** Règles des points forts : les MÊMES que l'API (zod, PUT /levels/:id). */
export const FEATURE_RULES = { minLength: 3, maxLength: 80, minItems: 1, maxItems: 8 } as const;

/** Texte non vide une fois les espaces retirés (« ␣␣␣ » est refusé comme l'API, qui fait .trim()). */
const NOT_BLANK = /\S/;

/**
 * Formulaire RÉACTIF de modification d'un niveau : titre, description, tarifs 6 mois / 1 an
 * et liste DYNAMIQUE des points forts (FormArray : ajouter, supprimer, monter, descendre).
 * - @Input level : valeurs de départ ; @Input submitting : bouton en chargement ;
 *   @Input serverErrors : erreurs `details` de l'API (400) affichées sous les champs
 *   (« features.2 » → 3e point fort) ; @Input errorMessage : erreur générale.
 * - @Output save : valeurs validées et nettoyées (LevelUpdate) ; @Output cancel.
 * Le composant ne fait AUCUN appel HTTP : c'est la page (via LevelService) qui enregistre.
 */
@Component({
  selector: 'app-level-form',
  imports: [ReactiveFormsModule],
  template: `
    <form
      class="flex h-full flex-col rounded-md border border-border-strong bg-surface p-card shadow-featured mobile:p-card-m"
      [formGroup]="form"
      (ngSubmit)="submit()"
      novalidate
      [attr.aria-label]="'Modifier le niveau ' + level.number"
    >
      <p class="eyebrow">Niveau {{ level.number }} · modification</p>

      <!-- Deux colonnes sur grand écran : informations à gauche, points forts + aperçu à droite. -->
      <div class="mt-5 grid grid-cols-2 gap-8 tablet:grid-cols-1">
      <div class="space-y-5">
        <div>
          <label [for]="id('title')" class="form-label">Titre</label>
          <input [id]="id('title')" class="form-input" formControlName="title" maxlength="100" autocomplete="off" />
          @if (showError('title')) {
            <p class="form-error" [id]="id('title') + '-error'">{{ errorFor('title') }}</p>
          }
        </div>

        <div>
          <label [for]="id('description')" class="form-label">Description</label>
          <textarea
            [id]="id('description')"
            class="form-input h-auto min-h-[120px] resize-y py-3"
            formControlName="description"
            maxlength="1000"
            rows="4"
          ></textarea>
          @if (showError('description')) {
            <p class="form-error">{{ errorFor('description') }}</p>
          }
        </div>

        <div class="grid grid-cols-2 gap-4 mobile:grid-cols-1">
          <div>
            <label [for]="id('price')" class="form-label">Tarif 6 mois (TND)</label>
            <input [id]="id('price')" class="form-input font-mono tabular-nums" type="number" min="1" step="1" inputmode="decimal" formControlName="price" />
            @if (showError('price')) {
              <p class="form-error">{{ errorFor('price') }}</p>
            }
          </div>
          <div>
            <label [for]="id('yearlyPrice')" class="form-label">Tarif 1 an (TND)</label>
            <input [id]="id('yearlyPrice')" class="form-input font-mono tabular-nums" type="number" min="1" step="1" inputmode="decimal" formControlName="yearlyPrice" />
            @if (showError('yearlyPrice')) {
              <p class="form-error">{{ errorFor('yearlyPrice') }}</p>
            }
          </div>
        </div>
      </div>

        <!-- Points forts : FormArray de FormControl<string>. -->
        <fieldset class="tablet:border-t tablet:border-border-subtle tablet:pt-5" formArrayName="features">
          <div class="flex items-baseline justify-between gap-3">
            <legend class="form-label mb-0">Points forts</legend>
            <span class="font-mono text-caption tabular-nums text-text-muted" aria-live="polite">
              {{ features.length }} / {{ rules.maxItems }}
            </span>
          </div>
          <p class="mt-1 text-caption text-text-muted">
            Affichés avec une coche sur la carte du niveau, dans cet ordre. De {{ rules.minLength }} à {{ rules.maxLength }} caractères.
          </p>

          <ol class="mt-3 space-y-3">
            @for (control of features.controls; track control; let i = $index, first = $first, last = $last) {
              <li>
                <div class="flex items-center gap-2">
                  <span class="w-5 shrink-0 text-right font-mono text-caption tabular-nums text-text-muted" aria-hidden="true">{{ i + 1 }}</span>
                  <label class="sr-only" [for]="featureId(i)">Point fort {{ i + 1 }}</label>
                  <input
                    [id]="featureId(i)"
                    class="form-input min-w-0 flex-1"
                    [formControlName]="i"
                    [attr.maxlength]="rules.maxLength"
                    autocomplete="off"
                    placeholder="Ex. Vidéos et supports PDF"
                    [attr.aria-invalid]="featureInvalid(i)"
                    [attr.aria-describedby]="featureInvalid(i) ? featureId(i) + '-error' : null"
                  />
                  <div class="flex shrink-0 gap-1">
                    <button
                      type="button"
                      class="feature-btn"
                      (click)="moveFeature(i, -1)"
                      [disabled]="first || submitting"
                      [attr.aria-label]="'Monter le point fort ' + (i + 1)"
                      title="Monter"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
                    </button>
                    <button
                      type="button"
                      class="feature-btn"
                      (click)="moveFeature(i, 1)"
                      [disabled]="last || submitting"
                      [attr.aria-label]="'Descendre le point fort ' + (i + 1)"
                      title="Descendre"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <button
                      type="button"
                      class="feature-btn hover:border-error-border hover:text-error"
                      (click)="removeFeature(i)"
                      [disabled]="features.length <= rules.minItems || submitting"
                      [attr.aria-label]="'Supprimer le point fort ' + (i + 1)"
                      title="Supprimer"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                    </button>
                  </div>
                </div>
                @if (featureInvalid(i)) {
                  <p class="form-error ml-7" [id]="featureId(i) + '-error'">{{ featureError(i) }}</p>
                }
              </li>
            }
          </ol>

          @if (features.touched && features.errors) {
            <p class="form-error mt-3">{{ featuresError() }}</p>
          }

          <button
            type="button"
            class="btn-secondary mt-4 w-full"
            (click)="addFeature()"
            [disabled]="features.length >= rules.maxItems || submitting"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Ajouter un point fort
          </button>

          <!-- Aperçu : ce que verra le visiteur sur la carte du niveau (landing). -->
          <div class="mt-5 rounded-md border border-border-subtle bg-surface-raised p-4" aria-label="Aperçu des points forts">
            <p class="font-mono text-caption uppercase text-text-muted">Aperçu</p>
            @if (previewFeatures().length > 0) {
              <ul class="mt-3 space-y-2">
                @for (feature of previewFeatures(); track $index) {
                  <li class="flex items-start gap-2 text-label">
                    <svg class="mt-0.5 shrink-0 text-accent-light" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                    <span>{{ feature }}</span>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-2 text-caption text-text-muted">Aucun point fort saisi.</p>
            }
          </div>
        </fieldset>
      </div>


      @if (errorMessage) {
        <p class="mt-5 rounded-md border border-error-border bg-error-bg p-3 text-label font-semibold text-error" role="alert">{{ errorMessage }}</p>
      }

      <div class="mt-auto flex flex-wrap justify-end gap-3 pt-6">
        <button type="button" class="btn-secondary" (click)="cancel.emit()" [disabled]="submitting">Annuler</button>
        <button type="submit" class="btn-primary" [disabled]="submitting || form.invalid">
          @if (submitting) {
            <span class="h-4 w-4 animate-spinner rounded-full border-2 border-text-on-accent border-t-transparent" aria-hidden="true"></span>
            Enregistrement…
          } @else {
            Enregistrer
          }
        </button>
      </div>
    </form>
  `,
  styles: `
    .feature-btn {
      @apply inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border-subtle text-text-muted
        transition-colors duration-base ease-standard hover:border-border-strong hover:text-text
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent
        disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-subtle disabled:hover:text-text-muted;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelFormComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly rules = FEATURE_RULES;

  /** Niveau modifié (valeurs de départ du formulaire). */
  @Input({ required: true }) level!: Level;
  /** true pendant l'appel PUT : boutons désactivés. */
  @Input() submitting = false;
  /** Erreurs par champ renvoyées par l'API : { price: '…', 'features.2': '…' }. */
  @Input() serverErrors: Record<string, string> | null = null;
  /** Erreur générale (pas liée à un champ). */
  @Input() errorMessage = '';

  /** Valeurs validées, prêtes pour PUT /levels/:id. */
  @Output() readonly save = new EventEmitter<LevelUpdate>();
  @Output() readonly cancel = new EventEmitter<void>();

  /** nonNullable : reset() remet les valeurs de départ au lieu de null. */
  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(NOT_BLANK)]],
    description: ['', [Validators.required, Validators.maxLength(1000), Validators.pattern(NOT_BLANK)]],
    // Les champs type="number" renvoient un nombre (ou null si vide).
    price: [0 as number | null, [Validators.required, positiveNumberValidator]],
    yearlyPrice: [0 as number | null, [Validators.required, positiveNumberValidator]],
    // Liste dynamique : un FormControl par point fort ; le validateur du tableau contrôle leur nombre.
    features: this.fb.nonNullable.array<string>([], arrayLengthValidator(FEATURE_RULES.minItems, FEATURE_RULES.maxItems)),
  });

  /** Raccourci typé vers le FormArray (utilisé par le template et les tests). */
  get features(): FormArray<FormControl<string>> {
    return this.form.controls.features;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['level']) {
      // reset() ne sait pas changer le NOMBRE d'éléments d'un FormArray : on le reconstruit.
      this.features.clear();
      for (const feature of this.level.features ?? []) {
        this.features.push(this.createFeatureControl(feature));
      }
      this.form.reset({
        title: this.level.title,
        description: this.level.description,
        price: this.level.price,
        yearlyPrice: this.level.yearlyPrice,
        features: this.level.features ?? [],
      });
    }
    if (changes['serverErrors'] && this.serverErrors) {
      // Erreur 400 de l'API : le message s'affiche sous le champ concerné.
      // « features.2 » vise le 3e point fort : form.get('features.2') sait lire ce chemin.
      for (const [field, message] of Object.entries(this.serverErrors)) {
        const control = this.form.get(field);
        control?.setErrors({ server: message });
        control?.markAsTouched();
      }
    }
  }

  // ---------- Points forts (FormArray) ----------

  /** Un point fort : obligatoire, 3 à 80 caractères une fois les espaces retirés. */
  private createFeatureControl(value = ''): FormControl<string> {
    return this.fb.nonNullable.control(value, [
      Validators.required,
      Validators.pattern(NOT_BLANK),
      trimmedLengthValidator(FEATURE_RULES.minLength, FEATURE_RULES.maxLength),
    ]);
  }

  addFeature(): void {
    if (this.features.length >= FEATURE_RULES.maxItems) {
      return;
    }
    this.features.push(this.createFeatureControl());
    this.features.markAsDirty();
    // Place le curseur dans le nouveau champ. afterNextRender attend que la ligne soit affichée
    // (un setTimeout ne suffit pas : avec eventCoalescing, Angular redessine au prochain frame).
    const index = this.features.length - 1;
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLInputElement>(`#${this.featureId(index)}`)?.focus(),
      { injector: this.injector },
    );
  }

  removeFeature(index: number): void {
    if (this.features.length <= FEATURE_RULES.minItems) {
      return;
    }
    this.features.removeAt(index);
    this.features.markAsDirty();
  }

  /** Échange le point fort `index` avec son voisin (direction -1 = monter, +1 = descendre). */
  moveFeature(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (target < 0 || target >= this.features.length) {
      return;
    }
    // On déplace le FormControl lui-même (pas seulement sa valeur) : il garde son état touched/erreurs.
    const control = this.features.at(index);
    this.features.removeAt(index, { emitEvent: false });
    this.features.insert(target, control);
    this.features.markAsDirty();
  }

  /**
   * Aperçu en direct : points forts non vides et nettoyés, ce qu'affichera la landing.
   * toSignal() transforme valueChanges en signal : en OnPush, le template se met à jour
   * à chaque modification du FormArray (frappe, ajout, suppression, réordonnancement).
   */
  protected readonly previewFeatures = toSignal(
    this.form.controls.features.valueChanges.pipe(
      map((features) => features.map((feature) => (feature ?? '').trim()).filter((feature) => feature.length > 0)),
    ),
    { initialValue: [] as string[] },
  );

  protected featureId(index: number): string {
    return `level-${this.level.number}-feature-${index}`;
  }

  protected featureInvalid(index: number): boolean {
    const control = this.features.at(index);
    return control.invalid && control.touched;
  }

  protected featureError(index: number): string {
    const errors = this.features.at(index).errors ?? {};
    if (errors['server']) {
      return errors['server'] as string;
    }
    if (errors['required'] || errors['pattern']) {
      return 'Ce point fort est obligatoire (ou supprimez-le).';
    }
    return `Entre ${FEATURE_RULES.minLength} et ${FEATURE_RULES.maxLength} caractères.`;
  }

  /** Erreur portant sur la LISTE entière (nombre de points, ou message de l'API sur « features »). */
  protected featuresError(): string {
    const errors = this.features.errors ?? {};
    if (errors['server']) {
      return errors['server'] as string;
    }
    return `Indiquez entre ${FEATURE_RULES.minItems} et ${FEATURE_RULES.maxItems} points forts.`;
  }

  // ---------- Champs simples ----------

  /** Identifiant unique d'un champ (3 formulaires peuvent coexister sur la page). */
  protected id(field: LevelField): string {
    return `level-${this.level.number}-${field}`;
  }

  /** Erreur affichée seulement si le champ est invalide ET a été touché (quitté ou envoi tenté). */
  protected showError(field: LevelField): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** Message de l'API s'il existe, sinon message côté client. */
  protected errorFor(field: LevelField): string {
    return (this.form.controls[field].errors?.['server'] as string | undefined) ?? MESSAGES[field];
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // affiche toutes les erreurs, y compris celles des points forts
      return;
    }
    const value = this.form.getRawValue();
    this.save.emit({
      title: value.title.trim(),
      description: value.description.trim(),
      price: Number(value.price),
      yearlyPrice: Number(value.yearlyPrice),
      // L'ordre du FormArray est l'ordre d'affichage sur la landing.
      features: value.features.map((feature) => feature.trim()),
    });
  }
}
