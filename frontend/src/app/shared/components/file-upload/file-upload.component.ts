import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

/** Compteur pour donner un id unique à chaque <input type="file"> (plusieurs champs sur la même page). */
let nextId = 0;

/**
 * Sélection d'un fichier : zone « glisser-déposer » (maquette « Admin · Formations », vidéo)
 * ou simple bouton (« Ajouter un PDF »).
 * Composant PRÉSENTATIONNEL : il ne fait AUCUN appel HTTP ; il émet le fichier choisi (@Output fileSelected)
 * et c'est le parent qui l'envoie à l'API (MediaService) et affiche la progression.
 *
 * Utilisation :
 *   <app-file-upload accept="video/mp4" title="Glissez la vidéo ici…" hint="MP4 · 500 Mo max"
 *                    [disabled]="uploading()" (fileSelected)="uploadVideo($event)" />
 */
@Component({
  selector: 'app-file-upload',
  template: `
    <!-- Le vrai champ fichier est masqué : le <label for> qui l'entoure ouvre le sélecteur au clic (et au clavier). -->
    <input
      [id]="inputId"
      type="file"
      class="sr-only"
      [accept]="accept"
      [disabled]="disabled"
      (change)="onInputChange($event)"
    />

    @if (variant === 'dropzone') {
      <label
        [for]="inputId"
        class="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed bg-bg-sunken px-6 py-10 text-center transition-colors duration-base ease-premium"
        [class]="dragging() ? 'border-accent bg-accent-tint' : 'border-border-strong hover:border-border-input-hover hover:bg-surface-raised'"
        [class.pointer-events-none]="disabled"
        [class.opacity-50]="disabled"
        tabindex="0"
        (keydown.enter)="openPicker()"
        (keydown.space)="openPicker(); $event.preventDefault()"
        (dragover)="onDragOver($event)"
        (dragleave)="dragging.set(false)"
        (drop)="onDrop($event)"
      >
        <span class="flex h-14 w-14 items-center justify-center rounded-full border border-border-strong bg-accent-tint text-accent-light shadow-glow" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 15V4M7 9l5-5 5 5M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" />
          </svg>
        </span>
        <span class="mt-5 text-body font-bold">{{ title }}</span>
        @if (hint) {
          <span class="mt-2 text-body-sm text-text-muted">{{ hint }}</span>
        }
      </label>
    } @else {
      <label
        [for]="inputId"
        class="btn-secondary h-btn-sm cursor-pointer px-4"
        [class.pointer-events-none]="disabled"
        [class.opacity-50]="disabled"
        tabindex="0"
        (keydown.enter)="openPicker()"
        (keydown.space)="openPicker(); $event.preventDefault()"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        {{ title }}
      </label>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileUploadComponent {
  /** Types acceptés par le sélecteur (ex. « video/mp4 », « application/pdf »). Le serveur revérifie. */
  @Input() accept = '';
  /** Texte principal (zone) ou libellé du bouton. */
  @Input({ required: true }) title!: string;
  /** Texte secondaire sous le titre (zone uniquement). */
  @Input() hint = '';
  /** 'dropzone' = grande zone de dépôt ; 'button' = bouton compact. */
  @Input() variant: 'dropzone' | 'button' = 'dropzone';
  /** Désactivé pendant un envoi. */
  @Input() disabled = false;

  /** Fichier choisi (clic ou glisser-déposer). */
  @Output() fileSelected = new EventEmitter<File>();

  protected readonly inputId = `file-upload-${nextId++}`;
  /** Un fichier est en train d'être glissé au-dessus de la zone (retour visuel). */
  protected readonly dragging = signal(false);

  protected onInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.fileSelected.emit(file);
    }
    input.value = ''; // permet de re-choisir le même fichier ensuite
  }

  /** preventDefault est obligatoire : sinon le navigateur ouvre le fichier au lieu de le déposer. */
  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled) {
      this.dragging.set(true);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && !this.disabled) {
      this.fileSelected.emit(file);
    }
  }

  /** Clavier : Entrée / Espace sur le libellé ouvrent le sélecteur (un <label> ne le fait pas seul). */
  protected openPicker(): void {
    if (!this.disabled) {
      (document.getElementById(this.inputId) as HTMLInputElement | null)?.click();
    }
  }
}
