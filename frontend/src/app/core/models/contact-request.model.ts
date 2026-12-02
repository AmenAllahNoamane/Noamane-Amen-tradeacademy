// Demande d'inscription envoyée depuis la vitrine (collection ContactRequest, F08).
import { DurationMonths } from './enrollment.model';
import { LevelNumber } from './level.model';

/** Cycle de vie : NEW → IN_PROGRESS → ACCEPTED ou REJECTED. */
export type ContactStatus = 'NEW' | 'IN_PROGRESS' | 'ACCEPTED' | 'REJECTED';

export interface ContactRequest {
  _id: string;
  fullName: string;
  email: string;
  /** Enregistré sans espaces. */
  phone: string;
  desiredLevel: LevelNumber;
  message: string;
  status: ContactStatus;
  /** Date du dernier changement de statut (null tant que la demande est NEW). */
  handledAt: string | null;
  /** Compte créé depuis la demande (peuplé), null sinon. */
  user: { _id: string; email: string; firstName: string; lastName: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** POST /contact-requests — formulaire public. */
export interface ContactRequestInput {
  fullName: string;
  email: string;
  phone: string;
  desiredLevel: LevelNumber;
  message?: string;
  /** Pot de miel anti-robot : champ caché, toujours vide pour un humain. */
  website?: string;
}

/** Réponse 201 du formulaire public. */
export interface ContactRequestCreated {
  message: string;
  id: string;
}

/** Filtres de GET /contact-requests. */
export interface ContactRequestFilters {
  status?: ContactStatus;
  level?: LevelNumber;
  search?: string;
  page?: number;
  limit?: number;
}

/** POST /contact-requests/:id/create-account (demande ACCEPTED uniquement). */
export interface CreateAccountFromRequest {
  durationMonths: DurationMonths;
  startDate?: string;
  level?: LevelNumber;
  firstName?: string;
  lastName?: string;
}
