import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { LoginResponse, Me, User } from '../models';
import { AuthStore } from '../stores/auth.store';
import { AuthService } from './auth.service';

/** Clé utilisée par AuthStore dans le stockage du navigateur. */
const TOKEN_KEY = 'tradeacademy.token';

/**
 * Fabrique un faux JWT « header.payload.signature » qui expire dans 1 heure.
 * La signature n'est pas vérifiée côté client : seul le payload (exp) est lu par AuthStore.
 */
function makeToken(): string {
  const payload = { sub: 'user-1', role: 'STUDENT', iat: 0, exp: Math.floor(Date.now() / 1000) + 3600 };
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

/** Apprenant de test. */
const user: User = {
  _id: 'user-1',
  firstName: 'Amen',
  lastName: 'Test',
  email: 'apprenant@test.tn',
  phone: '+21620123456',
  role: 'STUDENT',
  isActive: true,
  mustChangePassword: false,
  deletedAt: null,
  lastLessonViewed: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const credentials = { email: 'apprenant@test.tn', password: 'Secret123' };

describe('AuthService (avec AuthStore)', () => {
  let service: AuthService;
  let store: AuthStore;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // On part d'un navigateur « propre » : aucun jeton stocké.
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), // le vrai HttpClient…
        provideHttpClientTesting(), // …mais les requêtes sont interceptées : aucun appel réseau réel
        provideRouter([]), // AuthStore injecte le Router (redirection après déconnexion)
      ],
    });
    service = TestBed.inject(AuthService);
    store = TestBed.inject(AuthStore);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Vérifie qu'aucune requête inattendue n'est restée sans réponse.
    httpMock.verify();
    store.logout(false); // arrête aussi le minuteur d'expiration du jeton
    localStorage.clear();
    sessionStorage.clear();
  });

  it('login() envoie POST /api/auth/login avec les identifiants', () => {
    // Arrange
    const response: LoginResponse = { token: makeToken(), user };
    let received: LoginResponse | undefined;

    // Act
    service.login(credentials).subscribe((res) => (received = res));
    const req = httpMock.expectOne('/api/auth/login');
    req.flush(response); // on simule la réponse du serveur

    // Assert
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);
    expect(received).toEqual(response);
  });

  it('AuthStore.login() stocke le jeton et met à jour l’état (utilisateur connecté)', () => {
    // Arrange
    const token = makeToken();
    const me: Me = { user, enrollment: null };

    // Act : 1) POST /auth/login, 2) GET /auth/me (chargement du profil complet)
    store.login(credentials, true).subscribe();
    httpMock.expectOne({ method: 'POST', url: '/api/auth/login' }).flush({ token, user });
    httpMock.expectOne({ method: 'GET', url: '/api/auth/me' }).flush(me);

    // Assert : jeton en mémoire (signal) ET dans localStorage (« Rester connecté »)
    expect(store.token()).toBe(token);
    expect(localStorage.getItem(TOKEN_KEY)).toBe(token);
    expect(store.user()).toEqual(user);
    expect(store.isLoggedIn()).toBeTrue();
    expect(store.isStudent()).toBeTrue();
  });

  it('logout() vide le jeton, le stockage et l’état, puis redirige vers /connexion', () => {
    // Arrange : un utilisateur connecté
    store.login(credentials).subscribe();
    httpMock.expectOne('/api/auth/login').flush({ token: makeToken(), user });
    httpMock.expectOne('/api/auth/me').flush({ user, enrollment: null });
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    // Act
    store.logout();

    // Assert
    expect(store.token()).toBeNull();
    expect(store.user()).toBeNull();
    expect(store.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/connexion']);
  });

  it('une réponse 401 propage l’erreur et laisse l’utilisateur déconnecté', () => {
    // Arrange
    let error: HttpErrorResponse | undefined;

    // Act : le serveur refuse les identifiants
    store.login(credentials).subscribe({ error: (err: HttpErrorResponse) => (error = err) });
    httpMock
      .expectOne('/api/auth/login')
      .flush({ message: 'Identifiants incorrects' }, { status: 401, statusText: 'Unauthorized' });

    // Assert : l'erreur arrive à l'appelant (la page de connexion pourra afficher un message)…
    expect(error?.status).toBe(401);
    // …et rien n'a été stocké. expectNone : pas d'appel GET /auth/me après un échec.
    httpMock.expectNone('/api/auth/me');
    expect(store.token()).toBeNull();
    expect(store.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
