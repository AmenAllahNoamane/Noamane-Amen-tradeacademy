import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';

import {
  ChangePasswordRequest,
  LoginRequest,
  Me,
  MeEnrollment,
  MessageResponse,
  TokenPayload,
  UpdateMeRequest,
  User,
} from '../models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Clé du jeton dans le stockage du navigateur. */
const TOKEN_KEY = 'tradeacademy.token';

/** Niveau maximal (l'administrateur voit tout) — même valeur que MAX_LEVEL côté backend. */
const MAX_LEVEL = 3;

/**
 * Choix du stockage, selon la case « Rester connecté » de la page de connexion :
 * - cochée → localStorage : le jeton survit à la fermeture du navigateur et est partagé entre
 *   onglets (ouvrir une leçon dans un nouvel onglet ne déconnecte pas l'apprenant) ;
 * - décochée → sessionStorage : le jeton est effacé à la fermeture de l'onglet.
 * Le risque reste limité : le jeton ne vit que 15 minutes, il est supprimé dès qu'il est expiré
 * (au démarrage et par un minuteur), et il ne contient aucune donnée sensible (id + rôle).
 * Face à une faille XSS, aucun des deux ne protège mieux : les deux sont lisibles en JS.
 * La vraie protection reste le backend, qui vérifie le jeton et les droits à CHAQUE requête.
 */
function storageFor(remember: boolean): Storage {
  return remember ? localStorage : sessionStorage;
}

/**
 * Décode la partie « payload » d'un JWT (header.payload.signature), SANS vérifier la signature
 * (impossible côté client : le secret est sur le serveur). Sert uniquement à lire `exp`.
 * Renvoie null si le jeton est mal formé.
 */
export function decodeToken(token: string): TokenPayload | null {
  try {
    const base64Url = token.split('.')[1];
    // base64url → base64 standard (+ et / au lieu de - et _), puis décodage.
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64)) as TokenPayload;
  } catch {
    return null;
  }
}

/** Vrai si le jeton est illisible ou si sa date d'expiration est passée. */
export function isTokenExpired(token: string, now = Date.now()): boolean {
  const payload = decodeToken(token);
  return !payload || payload.exp * 1000 <= now; // exp est en secondes, Date.now() en millisecondes
}

/**
 * État de l'utilisateur connecté, en Signals.
 * Les composants et les guards LISENT les signaux ; seules les méthodes du store les modifient.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  // --- État (privé en écriture) ---
  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<User | null>(null);
  private readonly _enrollment = signal<MeEnrollment | null>(null);

  // --- Lecture seule pour le reste de l'application ---
  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly enrollment = this._enrollment.asReadonly();

  // --- Valeurs dérivées (recalculées automatiquement quand un signal change) ---
  readonly isLoggedIn = computed(() => this._token() !== null && this._user() !== null);
  readonly role = computed(() => this._user()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly isStudent = computed(() => this.role() === 'STUDENT');
  readonly mustChangePassword = computed(() => this._user()?.mustChangePassword ?? false);

  /**
   * Niveau maximal accessible — MÊME règle que getAccessibleLevel() du backend :
   * administrateur → 3 ; apprenant → niveau de son inscription si elle n'est pas expirée, sinon 0.
   * Sert à l'affichage (cadenas, guards) ; le backend refait toujours la vérification.
   */
  readonly accessibleLevel = computed(() => {
    const user = this._user();
    if (!user) return 0;
    if (user.role === 'ADMIN') return MAX_LEVEL;
    const enrollment = this._enrollment();
    if (!enrollment || enrollment.isExpired || new Date(enrollment.endDate) < new Date()) return 0;
    return enrollment.level.number;
  });

  /** Minuteur de déconnexion automatique à l'expiration du jeton. */
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Restauration au démarrage (appelée par provideAppInitializer dans app.config.ts) :
   * relit le jeton stocké ; s'il est encore valide, recharge le profil via GET /auth/me.
   * Ne lève jamais d'erreur : en cas d'échec l'application démarre simplement déconnectée.
   */
  restoreSession(): Observable<void> {
    // On regarde d'abord le stockage durable, puis celui de l'onglet.
    const remember = localStorage.getItem(TOKEN_KEY) !== null;
    const token = storageFor(remember).getItem(TOKEN_KEY);
    if (!token || isTokenExpired(token)) {
      this.clearSession();
      return of(undefined);
    }
    this.setToken(token, remember);
    return this.loadMe().pipe(
      map(() => undefined),
      catchError(() => {
        this.clearSession();
        return of(undefined);
      }),
    );
  }

  /**
   * Connexion : POST /auth/login, mémorise le jeton, puis charge le profil complet (inscription).
   * @param remember « Rester connecté » : true → localStorage, false → sessionStorage.
   */
  login(credentials: LoginRequest, remember = true): Observable<Me> {
    return this.authService.login(credentials).pipe(
      tap((response) => {
        this.setToken(response.token, remember);
        this._user.set(response.user);
      }),
      // GET /auth/me fournit l'inscription (nécessaire pour accessibleLevel).
      switchMap(() => this.loadMe()),
    );
  }

  /** GET /auth/me : met à jour l'utilisateur et son inscription. */
  loadMe(): Observable<Me> {
    return this.authService.me().pipe(
      tap((me) => {
        this._user.set(me.user);
        this._enrollment.set(me.enrollment);
      }),
    );
  }

  /**
   * Modification du profil (PATCH /auth/me). La réponse a la forme de GET /auth/me : on met à jour
   * les MÊMES signaux, donc tout ce qui les lit (nom dans la barre latérale, salutation du tableau
   * de bord) change immédiatement, sans recharger la page.
   */
  updateProfile(body: UpdateMeRequest): Observable<Me> {
    return this.authService.updateMe(body).pipe(
      tap((me) => {
        this._user.set(me.user);
        this._enrollment.set(me.enrollment);
      }),
    );
  }

  /** Changement de mot de passe : en cas de succès, le compte n'est plus « à changer ». */
  changePassword(body: ChangePasswordRequest): Observable<MessageResponse> {
    return this.authService.changePassword(body).pipe(
      tap(() => this._user.update((user) => (user ? { ...user, mustChangePassword: false } : user))),
    );
  }

  /** Déconnexion : vide l'état et le stockage, puis renvoie vers /connexion (sauf redirect = false). */
  logout(redirect = true): void {
    this.clearSession();
    if (redirect) {
      this.router.navigate(['/connexion']);
    }
  }

  /** Enregistre le jeton (signal + stockage choisi) et programme la déconnexion à son expiration. */
  private setToken(token: string, remember: boolean): void {
    this._token.set(token);
    // Un seul stockage à la fois : on efface l'autre pour ne pas garder un ancien jeton.
    storageFor(!remember).removeItem(TOKEN_KEY);
    storageFor(remember).setItem(TOKEN_KEY, token);

    this.clearExpiryTimer();
    const payload = decodeToken(token);
    if (payload) {
      const delay = payload.exp * 1000 - Date.now();
      this.expiryTimer = setTimeout(() => {
        this.toast.info('Votre session a expiré. Veuillez vous reconnecter.');
        this.logout();
      }, Math.max(delay, 0));
    }
  }

  private clearSession(): void {
    this.clearExpiryTimer();
    this._token.set(null);
    this._user.set(null);
    this._enrollment.set(null);
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }

  private clearExpiryTimer(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }
}
