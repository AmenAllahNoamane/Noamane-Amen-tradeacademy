// Utilisateur (collection User) : administrateur ou apprenant.
import { DurationMonths, Enrollment } from './enrollment.model';
import { LevelNumber } from './level.model';

export type Role = 'ADMIN' | 'STUDENT';

/** Statut calculé d'un apprenant dans la liste d'administration. */
export type UserStatus = 'active' | 'inactive' | 'expired';

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  /** Enregistré sans espaces : "+21620123456". */
  phone: string;
  role: Role;
  isActive: boolean;
  /** true tant que le mot de passe temporaire n'a pas été remplacé. */
  mustChangePassword: boolean;
  deletedAt: string | null;
  lastLessonViewed: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Élément de GET /users : apprenant + inscription la plus récente + statut. */
export interface UserListItem extends User {
  enrollment: Enrollment | null;
  status: UserStatus;
}

/** GET /users/:id : apprenant + historique complet des inscriptions. */
export interface UserDetail extends User {
  enrollments: Enrollment[];
}

/** Filtres de GET /users. */
export interface UserFilters {
  search?: string;
  level?: LevelNumber;
  status?: UserStatus;
  page?: number;
  limit?: number;
}

/** POST /users — identité + première inscription (le mot de passe est généré par l'API). */
export interface UserCreate {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  level: LevelNumber;
  startDate?: string; // AAAA-MM-JJ, aujourd'hui par défaut
  durationMonths: DurationMonths;
}

/** PUT /users/:id — mise à jour partielle. */
export type UserUpdate = Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'phone' | 'isActive'>>;

/** Réponse de création d'un apprenant (POST /users et POST /contact-requests/:id/create-account). */
export interface StudentCreatedResponse {
  user: User;
  enrollment: Enrollment;
  /** Affiché UNE SEULE FOIS à l'administrateur. */
  temporaryPassword: string;
}

/** POST /users/:id/reset-password */
export interface TemporaryPasswordResponse {
  temporaryPassword: string;
}

/** GET /users/check-email */
export interface EmailAvailability {
  available: boolean;
}
