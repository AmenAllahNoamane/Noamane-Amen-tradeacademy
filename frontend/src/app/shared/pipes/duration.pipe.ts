import { Pipe, PipeTransform } from '@angular/core';

/**
 * Convertit une durée en SECONDES (durationSeconds des leçons) en texte lisible.
 *   format court (défaut) : 45 → « 45 s » · 540 → « 9 min » · 3900 → « 1 h 05 » · 3600 → « 1 h »
 *   format long           : 45 → « 45 secondes » · 540 → « 9 minutes » · 3900 → « 1 heure 5 minutes »
 *   format horloge        : 550 → « 09:10 » · 3900 → « 1:05:00 » (sommaire des leçons, maquette « Admin · Formations »)
 * Formats court et long : au-delà d'une minute, on arrondit à la minute la plus proche.
 */
@Pipe({ name: 'duration', standalone: true, pure: true })
export class DurationPipe implements PipeTransform {
  transform(seconds: number | null | undefined, format: 'short' | 'long' | 'clock' = 'short'): string {
    if (seconds === null || seconds === undefined || seconds < 0 || Number.isNaN(seconds)) {
      return '';
    }
    if (format === 'clock') {
      return this.clock(seconds);
    }
    const long = format === 'long';

    // Moins d'une minute : on affiche les secondes.
    if (seconds < 60) {
      const s = Math.round(seconds);
      return long ? `${s} ${this.plural(s, 'seconde')}` : `${s} s`;
    }

    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) {
      return long ? `${minutes} ${this.plural(minutes, 'minute')}` : `${minutes} min`;
    }
    if (long) {
      const h = `${hours} ${this.plural(hours, 'heure')}`;
      return minutes === 0 ? h : `${h} ${minutes} ${this.plural(minutes, 'minute')}`;
    }
    // padStart : 5 → « 05 », pour obtenir « 1 h 05 ».
    return minutes === 0 ? `${hours} h` : `${hours} h ${String(minutes).padStart(2, '0')}`;
  }

  /** Format horloge « mm:ss » (ou « h:mm:ss » au-delà d'une heure), à la seconde près. */
  private clock(seconds: number): string {
    const total = Math.round(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = String(total % 60).padStart(2, '0');
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${String(minutes).padStart(2, '0')}:${secs}`;
  }

  /** Ajoute un « s » au-delà de 1 (en français, 0 et 1 restent au singulier). */
  private plural(count: number, word: string): string {
    return count > 1 ? `${word}s` : word;
  }
}
