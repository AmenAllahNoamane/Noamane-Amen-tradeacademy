import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Level, LevelUpdate } from '../../../../core/models';
import { positiveNumberValidator } from '../../../../shared/validators/positive-number.validator';

/** Champs du formulaire (mêmes noms que l'API, pour reporter les erreurs `details` sous le bon champ). */
type LevelField = 'title' | 'description' | 'price' | 'yearlyPrice';

/** Messages d'erreur côté client, en français. */
const MESSAGES: Record<LevelField, string> = {
  title: 'Le titre est obligatoire (100 caractères maximum).',
  description: 'La description est obligatoire (1000 caractères maximum).',
  price: 'Le tarif 6 mois doit être un nombre strictement supérieur à 0.',
  yearlyPrice: 'Le tarif 1 an doit être un nombre strictement supérieur à 0.',
};

/** Texte non vide une fois les espaces retirés (« ␣␣␣ » est refusé comme l'API, qui fait .trim()). */
const NOT_BLANK = /\S/;

/**
 * Formulaire RÉACTIF de modification d'un niveau (titre, description, tarifs 6 mois et 1 an).
 * - @Input level : valeurs de départ ; @Input submitting : bouton en chargement ;
 *   @Input serverErrors : erreurs `details` de l'API (400) affichées sous les champs ;
 *   @Input errorMessage : erreur générale.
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

      <div class="mt-5 space-y-5">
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelFormComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  /** Niveau modifié (valeurs de départ du formulaire). */
  @Input({ required: true }) level!: Level;
  /** true pendant l'appel PUT : boutons désactivés. */
  @Input() submitting = false;
  /** Erreurs par champ renvoyées par l'API : { price: 'Le prix doit être…' }. */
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
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['level']) {
      this.form.reset({
        title: this.level.title,
        description: this.level.description,
        price: this.level.price,
        yearlyPrice: this.level.yearlyPrice,
      });
    }
    if (changes['serverErrors'] && this.serverErrors) {
      // Erreur 400 de l'API : le message s'affiche sous le champ concerné.
      for (const [field, message] of Object.entries(this.serverErrors)) {
        const control = this.form.get(field);
        control?.setErrors({ server: message });
        control?.markAsTouched();
      }
    }
  }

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
      this.form.markAllAsTouched(); // affiche toutes les erreurs
      return;
    }
    const value = this.form.getRawValue();
    this.save.emit({
      title: value.title.trim(),
      description: value.description.trim(),
      price: Number(value.price),
      yearlyPrice: Number(value.yearlyPrice),
    });
  }
}
