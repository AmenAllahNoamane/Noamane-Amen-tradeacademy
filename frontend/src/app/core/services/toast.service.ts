import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

/**
 * Notifications éphémères (« toasts »), stockées dans un signal.
 * N'importe quel service ou intercepteur peut appeler toast.error('…') ;
 * le composant ToastContainer affiche la liste et se met à jour tout seul.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  /** Durée d'affichage : 450 ms d'entrée + 3,2 s visibles (token duration-toast). */
  static readonly DURATION_MS = 3650;

  private readonly _toasts = signal<Toast[]>([]);
  /** Lecture seule pour les composants : seul le service modifie la liste. */
  readonly toasts = this._toasts.asReadonly();

  private nextId = 1;

  /** Ajoute un toast puis le retire automatiquement après `duration` ms. */
  show(message: string, type: ToastType = 'info', duration = ToastService.DURATION_MS): void {
    // Évite d'empiler le même message (ex. plusieurs requêtes en échec en même temps).
    if (this._toasts().some((toast) => toast.message === message)) {
      return;
    }
    const id = this.nextId++;
    this._toasts.update((list) => [...list, { id, type, message }]);
    setTimeout(() => this.dismiss(id), duration);
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }

  /** Retire un toast (fin du délai ou clic sur « Fermer »). */
  dismiss(id: number): void {
    this._toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}
