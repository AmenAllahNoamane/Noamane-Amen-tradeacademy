// Authentification : connexion, profil, changement de mot de passe.
import { DurationMonths } from './enrollment.model';
import { LevelRef } from './level.model';
import { Role, User } from './user.model';

/** POST /auth/login */
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  /** Jeton JWT d'accès (15 minutes par défaut). */
  token: string;
  user: User;
}

/** Inscription la plus récente renvoyée par GET /auth/me. */
export interface MeEnrollment {
  _id: string;
  level: LevelRef;
  startDate: string;
  durationMonths: DurationMonths;
  endDate: string;
  isExpired: boolean;
}

/** GET /auth/me — enrollment est null pour un administrateur ou un apprenant sans inscription. */
export interface Me {
  user: User;
  enrollment: MeEnrollment | null;
}

/**
 * PATCH /auth/me — l'utilisateur modifie SON profil. L'e-mail, le rôle et le niveau ne sont pas
 * modifiables ici (l'API refuse tout autre champ avec un 400). Réponse : même forme que GET /auth/me.
 */
export type UpdateMeRequest = Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>;

/** POST /auth/change-password */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** Réponse simple { message } (ex. changement de mot de passe). */
export interface MessageResponse {
  message: string;
}

/** Contenu (payload) du JWT d'accès, décodé côté client SANS vérifier la signature. */
export interface TokenPayload {
  sub: string;
  role: Role;
  /** Date d'expiration en secondes depuis le 01/01/1970. */
  exp: number;
  iat: number;
}
