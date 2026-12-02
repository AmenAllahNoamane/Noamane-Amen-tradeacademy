// Inscription d'un apprenant à un niveau pour 6 ou 12 mois (collection Enrollment).
import { LevelNumber, LevelRef } from './level.model';

/** Durée d'accès autorisée (règle F05). */
export type DurationMonths = 6 | 12;

/** Période archivée lors d'un renouvellement. */
export interface Renewal {
  level: string; // identifiant du niveau de la période archivée
  startDate: string;
  durationMonths: DurationMonths;
  endDate: string;
  renewedAt: string;
}

export interface Enrollment {
  _id: string;
  user: string;
  level: LevelRef;
  startDate: string;
  durationMonths: DurationMonths;
  /** Calculée par le serveur : startDate + durationMonths. */
  endDate: string;
  /** Calculé par le serveur : endDate est dépassée. */
  isExpired: boolean;
  renewals: Renewal[];
  createdAt: string;
  updatedAt: string;
}

/** PUT /users/:id/enrollment — correction de l'inscription actuelle (au moins un champ). */
export interface EnrollmentUpdate {
  level?: LevelNumber;
  startDate?: string; // AAAA-MM-JJ
  durationMonths?: DurationMonths;
}

/** POST /users/:id/enrollment/renew — nouvelle période (niveau actuel par défaut). */
export interface RenewRequest {
  durationMonths: DurationMonths;
  level?: LevelNumber;
}
