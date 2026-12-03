// Configuration de la documentation OpenAPI (Swagger), affichée sur /swagger.
// swagger-jsdoc assemble cette base + les blocs @openapi écrits au-dessus des routes.
import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

// Version de l'API lue dans backend/package.json (une seule source de vérité).
const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

// Chemin absolu des fichiers de routes (fonctionne quel que soit le dossier de lancement).
// Les antislashs Windows sont remplacés par des / car le motif glob les exige.
const routesGlob = fileURLToPath(new URL('../routes/*.js', import.meta.url)).replace(/\\/g, '/');

const definition = {
  openapi: '3.0.3',
  info: {
    title: 'TradeAcademy API',
    version: pkg.version, // même version que backend/package.json
    // Texte affiché en haut de Swagger UI (Markdown : ** = gras, ` = code, - = liste).
    description: [
      'API REST de la plateforme de formation au trading TradeAcademy (aucun paiement en ligne : ' +
        "le visiteur envoie une demande, l'administrateur crée le compte et attribue le niveau).",
      '',
      "**Authentification** — POST /auth/login renvoie un jeton JWT (durée limitée, 15 minutes par défaut). " +
        "Les routes protégées attendent l'en-tête `Authorization: Bearer <jeton>` (bouton « Authorize »). " +
        "Le compte est relu en base à chaque requête : un compte désactivé ou supprimé est refusé (401). " +
        'Rôles : `ADMIN` (gestion) et `STUDENT` (apprenant) ; un rôle insuffisant donne 403.',
      '',
      "**Mot de passe temporaire** — un compte créé ou réinitialisé par l'administrateur reçoit un mot de passe " +
        'temporaire, affiché une seule fois, et `mustChangePassword: true`. Tant qu’il n’est pas remplacé, ' +
        'toutes les routes protégées sauf GET /auth/me et POST /auth/change-password répondent 403 avec ' +
        '`code: MUST_CHANGE_PASSWORD`.',
      '',
      '**Accès aux contenus** — compte actif et non supprimé, inscription non expirée et niveau acquis ≥ niveau ' +
        'de la formation (accès cumulatif). Sinon 403 avec `code: LEVEL_LOCKED` ou `ENROLLMENT_EXPIRED`.',
      '',
      '**Jeton de média** — la balise `<video>` ne peut pas envoyer d’en-tête Authorization : ' +
        'GET /lessons/{id}/media-token renvoie un JWT séparé (type « media », 5 minutes, une seule leçon), ' +
        'passé en `?token=` aux routes /media. Ce jeton est refusé sur toutes les autres routes.',
      '',
      '**Format des erreurs** — toujours `{ message, code?, details? }` : `code` est un identifiant stable pour ' +
        'le frontend, `details` donne les erreurs par champ `{ champ: message }`. Codes utilisés : ' +
        '400 (données ou identifiant invalides), 401, 403, 404, 409 (conflit), 413 (fichier trop volumineux), ' +
        '416 (plage vidéo invalide), 429 (trop de requêtes).',
      '',
      '**Limites de débit** — POST /auth/login : 5 tentatives par adresse IP / 15 minutes ; ' +
        'POST /contact-requests : 5 envois par adresse IP / heure (429 au-delà).',
    ].join('\n'),
  },
  servers: [{ url: '/api' }],
  // Groupes affichés dans l'interface, dans cet ordre.
  tags: [
    { name: 'Health', description: "État de l'API et de la base" },
    { name: 'Auth', description: 'Connexion, profil et mot de passe' },
    { name: 'Levels', description: 'Les 3 niveaux de formation et leurs tarifs' },
    { name: 'Courses', description: 'Formations rattachées à un niveau' },
    { name: 'Users', description: 'Gestion des apprenants par l\'administrateur' },
    { name: 'Enrollments', description: 'Inscriptions des apprenants : niveau, durée, renouvellement' },
    { name: 'Modules', description: "Modules (chapitres) d'une formation et leur ordre" },
    { name: 'Lessons', description: "Leçons d'un module : lecture protégée, CRUD et ordre" },
    { name: 'Media', description: 'Vidéos et PDF des leçons : import (Multer) et lecture sécurisée par jeton' },
    { name: 'Progress', description: 'Progression des apprenants : leçons terminées, pourcentages, reprise' },
    {
      name: 'ContactRequests',
      description: "Demandes d'inscription envoyées depuis la vitrine et leur traitement par l'administrateur",
    },
    { name: 'Stats', description: "Compteurs du tableau de bord de l'administrateur" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    // Réponses identiques sur de nombreuses routes, référencées par $ref: '#/components/responses/...'.
    responses: {
      Unauthorized: {
        description: 'Jeton absent, invalide ou expiré (ou compte désactivé)',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { message: 'Authentification requise' },
          },
        },
      },
      ContentLocked: {
        description:
          'Contenu verrouillé : code LEVEL_LOCKED (niveau acquis insuffisant ou aucune inscription) ou ' +
          'ENROLLMENT_EXPIRED (inscription expirée). Aussi : mot de passe temporaire à changer.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            examples: {
              niveau: { summary: 'Niveau insuffisant', value: { message: 'Contenu verrouillé', code: 'LEVEL_LOCKED' } },
              expiree: {
                summary: 'Inscription expirée',
                value: { message: 'Contenu verrouillé', code: 'ENROLLMENT_EXPIRED' },
              },
            },
          },
        },
      },
      AdminOnly: {
        description: 'Rôle administrateur requis (ou mot de passe temporaire à changer)',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            examples: {
              role: { summary: 'Rôle administrateur requis', value: { message: 'Accès refusé' } },
              motDePasse: {
                summary: 'Mot de passe temporaire à changer',
                value: { message: 'Vous devez changer votre mot de passe', code: 'MUST_CHANGE_PASSWORD' },
              },
            },
          },
        },
      },
    },
    schemas: {
      Error: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', example: 'Données invalides' },
          code: {
            type: 'string',
            description: 'Code stable destiné au frontend (facultatif)',
            example: 'MUST_CHANGE_PASSWORD',
          },
          details: {
            type: 'object',
            description:
              'Erreurs par champ (facultatif), toujours au format { champ: message } ' +
              '(validation zod, validation Mongoose ou valeur déjà utilisée)',
            additionalProperties: { type: 'string' },
            example: { email: "Format d'e-mail invalide" },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345678' },
          firstName: { type: 'string', example: 'Sara' },
          lastName: { type: 'string', example: 'Benali' },
          email: { type: 'string', format: 'email', example: 'sara@example.com' },
          phone: { type: 'string', description: 'Enregistré sans espaces', example: '+21620000000' },
          role: { type: 'string', enum: ['ADMIN', 'STUDENT'], example: 'STUDENT' },
          isActive: { type: 'boolean', example: true },
          mustChangePassword: { type: 'boolean', example: false },
          deletedAt: { type: 'string', format: 'date-time', nullable: true, example: null },
          lastLessonViewed: { type: 'string', nullable: true, example: null },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Enrollment: {
        type: 'object',
        description: "Inscription d'un apprenant : niveau acquis et période d'accès",
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345700' },
          user: { type: 'string', description: "Identifiant de l'apprenant", example: '665f1c2e9b1d4a0012345678' },
          level: {
            type: 'object',
            description: 'Niveau acquis (peuplé)',
            properties: {
              _id: { type: 'string' },
              number: { type: 'integer', enum: [1, 2, 3], example: 2 },
              title: { type: 'string', example: 'Intermédiaire' },
            },
          },
          startDate: { type: 'string', format: 'date-time', example: '2026-12-02T00:00:00.000Z' },
          durationMonths: { type: 'integer', enum: [6, 12], example: 6 },
          endDate: {
            type: 'string',
            format: 'date-time',
            description: 'Calculée par le serveur : startDate + durationMonths',
            example: '2027-06-02T00:00:00.000Z',
          },
          isExpired: { type: 'boolean', description: 'Calculé : endDate est dépassée', example: false },
          renewals: {
            type: 'array',
            description: "Historique : périodes précédentes de l'inscription, archivées à chaque renouvellement",
            items: {
              type: 'object',
              properties: {
                level: { type: 'string', description: 'Identifiant du niveau de la période archivée' },
                startDate: { type: 'string', format: 'date-time' },
                durationMonths: { type: 'integer', enum: [6, 12] },
                endDate: { type: 'string', format: 'date-time' },
                renewedAt: { type: 'string', format: 'date-time', description: 'Date du renouvellement' },
              },
            },
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      UserListItem: {
        description: 'Apprenant + inscription la plus récente + statut calculé',
        allOf: [
          { $ref: '#/components/schemas/User' },
          {
            type: 'object',
            properties: {
              enrollment: {
                allOf: [{ $ref: '#/components/schemas/Enrollment' }],
                nullable: true,
                description: 'Inscription la plus récente (null si aucune)',
              },
              status: {
                type: 'string',
                enum: ['active', 'inactive', 'expired'],
                description:
                  'inactive = compte désactivé ; expired = compte actif mais inscription la plus récente expirée ; ' +
                  'active = sinon',
                example: 'active',
              },
            },
          },
        ],
      },
      UserListResponse: {
        type: 'object',
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/UserListItem' } },
          total: { type: 'integer', description: 'Nombre total d\'apprenants correspondant aux filtres', example: 42 },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
        },
      },
      UserDetail: {
        description: 'Apprenant + historique complet de ses inscriptions',
        allOf: [
          { $ref: '#/components/schemas/User' },
          {
            type: 'object',
            properties: {
              enrollments: {
                type: 'array',
                description: 'Inscriptions triées de la plus récente à la plus ancienne (date de début)',
                items: { $ref: '#/components/schemas/Enrollment' },
              },
            },
          },
        ],
      },
      UserInput: {
        type: 'object',
        description: "Création d'un apprenant et de sa première inscription (pas de mot de passe : il est généré).",
        required: ['firstName', 'lastName', 'email', 'phone', 'level', 'durationMonths'],
        properties: {
          firstName: { type: 'string', maxLength: 50, example: 'Sara' },
          lastName: { type: 'string', maxLength: 50, example: 'Benali' },
          email: { type: 'string', format: 'email', example: 'sara@example.com' },
          phone: {
            type: 'string',
            description: '+216 suivi de 8 chiffres ou +33 suivi de 9 chiffres ; espaces tolérés',
            example: '+216 20 123 456',
          },
          level: { type: 'integer', enum: [1, 2, 3], description: 'Numéro du niveau acquis', example: 1 },
          startDate: {
            type: 'string',
            format: 'date',
            description: "Date de début (ISO). Par défaut : aujourd'hui",
            example: '2026-12-02',
          },
          durationMonths: { type: 'integer', enum: [6, 12], example: 12 },
        },
      },
      UserUpdateInput: {
        type: 'object',
        description: 'Mise à jour partielle : au moins un champ.',
        minProperties: 1,
        properties: {
          firstName: { type: 'string', maxLength: 50, example: 'Sara' },
          lastName: { type: 'string', maxLength: 50, example: 'Benali' },
          email: { type: 'string', format: 'email', example: 'sara.benali@example.com' },
          phone: { type: 'string', example: '+33 6 12 34 56 78' },
          isActive: { type: 'boolean', description: 'false = compte désactivé (connexion refusée)', example: false },
        },
      },
      UpdateMeInput: {
        type: 'object',
        description:
          "Modification de son propre profil : au moins un champ. Aucun autre champ n'est accepté (email, role, level, isActive, password → 400).",
        minProperties: 1,
        additionalProperties: false,
        properties: {
          firstName: { type: 'string', minLength: 1, maxLength: 50, example: 'Sara' },
          lastName: { type: 'string', minLength: 1, maxLength: 50, example: 'Benali' },
          phone: {
            type: 'string',
            description: '+216 suivi de 8 chiffres ou +33 suivi de 9 chiffres ; espaces tolérés',
            example: '+216 20 123 456',
          },
        },
      },
      EnrollmentInput: {
        type: 'object',
        description: "Correction de l'inscription actuelle : au moins un champ. endDate est toujours recalculée.",
        minProperties: 1,
        properties: {
          level: { type: 'integer', enum: [1, 2, 3], description: 'Numéro du niveau acquis', example: 2 },
          startDate: { type: 'string', format: 'date', example: '2026-12-02' },
          durationMonths: { type: 'integer', enum: [6, 12], example: 12 },
        },
      },
      RenewInput: {
        type: 'object',
        required: ['durationMonths'],
        properties: {
          durationMonths: { type: 'integer', enum: [6, 12], description: 'Durée de la nouvelle période', example: 6 },
          level: {
            type: 'integer',
            enum: [1, 2, 3],
            description: "Nouveau niveau (facultatif : niveau actuel par défaut ; obligatoire si l'apprenant n'a aucune inscription)",
            example: 3,
          },
        },
      },
      StudentCreatedResponse: {
        type: 'object',
        description: 'Réponse de création d’un apprenant (POST /users et POST /contact-requests/{id}/create-account)',
        properties: {
          user: { $ref: '#/components/schemas/User' },
          enrollment: { $ref: '#/components/schemas/Enrollment' },
          temporaryPassword: {
            type: 'string',
            description: "Mot de passe temporaire, affiché une seule fois à l'administrateur",
            example: 'k7Mx2pQa9RtZ',
          },
        },
      },
      TemporaryPasswordResponse: {
        type: 'object',
        properties: {
          temporaryPassword: {
            type: 'string',
            description:
              "Mot de passe temporaire (12 caractères), affiché UNE SEULE FOIS : il n'est stocké que haché. " +
              "L'apprenant devra le changer à sa prochaine connexion.",
            example: 'k7Mx2pQa9RtZ',
          },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'sara@example.com' },
          password: { type: 'string', format: 'password', example: 'MotDePasse1' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          token: { type: 'string', description: "Jeton JWT d'accès", example: 'eyJhbGciOiJIUzI1NiIs...' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
      ChangePasswordInput: {
        type: 'object',
        required: ['currentPassword', 'newPassword', 'confirmPassword'],
        properties: {
          currentPassword: { type: 'string', format: 'password', example: 'Temporaire1' },
          newPassword: {
            type: 'string',
            format: 'password',
            description: "8 caractères minimum, avec une majuscule, une minuscule et un chiffre ; différent de l'actuel",
            example: 'NouveauMdp2',
          },
          confirmPassword: { type: 'string', format: 'password', example: 'NouveauMdp2' },
        },
      },
      Level: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345601' },
          number: { type: 'integer', enum: [1, 2, 3], example: 1 },
          title: { type: 'string', example: 'Débutant' },
          description: { type: 'string', example: 'Les bases des marchés financiers et du trading.' },
          price: { type: 'number', description: 'Tarif pour 6 mois (strictement positif)', example: 450 },
          yearlyPrice: { type: 'number', description: 'Tarif pour 1 an (strictement positif)', example: 680 },
          features: {
            type: 'array',
            items: { type: 'string' },
            description: 'Points forts affichés sur la carte du niveau',
            example: ['Vidéos et supports PDF', 'Gestion du risque : les fondamentaux'],
          },
          courseCount: {
            type: 'integer',
            description: 'Nombre de formations publiées du niveau (liste uniquement, calculé)',
            example: 2,
          },
          lessonCount: {
            type: 'integer',
            description: 'Nombre de leçons publiées du niveau (liste uniquement, calculé)',
            example: 8,
          },
          totalLessonCount: {
            type: 'integer',
            description: 'Leçons cumulées avec les niveaux inférieurs (liste uniquement, calculé)',
            example: 8,
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      LevelInput: {
        type: 'object',
        description: 'Mise à jour partielle : au moins un champ. Le numéro du niveau ne peut pas être modifié.',
        minProperties: 1,
        properties: {
          title: { type: 'string', maxLength: 100, example: 'Débutant' },
          description: { type: 'string', maxLength: 1000, example: 'Les bases du trading, sans prérequis.' },
          price: { type: 'number', exclusiveMinimum: true, minimum: 0, example: 450 },
          yearlyPrice: { type: 'number', exclusiveMinimum: true, minimum: 0, example: 680 },
          features: {
            type: 'array',
            description: 'Points forts affichés sur la carte du niveau (landing), dans l’ordre envoyé',
            minItems: 1,
            maxItems: 8,
            items: { type: 'string', minLength: 3, maxLength: 80 },
            example: ['Vidéos et supports PDF', 'Suivi de progression'],
          },
        },
      },
      Course: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345690' },
          title: { type: 'string', example: 'Lire un graphique' },
          description: { type: 'string', example: 'Chandeliers japonais, unités de temps et premières tendances.' },
          level: {
            type: 'object',
            description: 'Niveau de la formation (peuplé)',
            properties: {
              _id: { type: 'string' },
              number: { type: 'integer', enum: [1, 2, 3], example: 1 },
              title: { type: 'string', example: 'Débutant' },
              price: { type: 'number', example: 290 },
            },
          },
          isPublished: { type: 'boolean', example: true },
          isLocked: {
            type: 'boolean',
            description:
              'Présent uniquement pour un apprenant : true si le niveau de la formation dépasse son niveau acquis ' +
              'ou si son inscription a expiré',
            example: false,
          },
          moduleCount: {
            type: 'integer',
            description: 'Nombre de modules (uniquement dans GET /courses/{id})',
            example: 2,
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CourseInput: {
        type: 'object',
        description: 'title et level sont obligatoires à la création ; en modification, tous les champs sont facultatifs.',
        required: ['title', 'level'],
        properties: {
          title: { type: 'string', maxLength: 150, example: 'Lire un graphique' },
          description: { type: 'string', maxLength: 2000, example: 'Chandeliers japonais et tendances.' },
          level: { type: 'integer', enum: [1, 2, 3], description: 'Numéro du niveau', example: 1 },
          isPublished: { type: 'boolean', default: false, example: true },
        },
      },
      Module: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345701' },
          course: { type: 'string', description: 'Identifiant de la formation', example: '665f1c2e9b1d4a0012345690' },
          title: { type: 'string', example: 'Les chandeliers japonais' },
          order: { type: 'integer', minimum: 1, description: "Ordre d'affichage dans la formation", example: 1 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ModuleInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', maxLength: 150, example: 'Les chandeliers japonais' },
          order: {
            type: 'integer',
            minimum: 1,
            description: 'Création uniquement, facultatif : par défaut le module est placé à la fin',
            example: 3,
          },
        },
      },
      LessonSummary: {
        type: 'object',
        description:
          'Leçon dans la liste des modules. Les chemins de fichiers (videoPath, pdfPath) et la description ' +
          "ne sont renvoyés qu'à l'administrateur ; completed n'est présent que pour un apprenant.",
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345801' },
          title: { type: 'string', example: 'Anatomie d’une bougie' },
          durationSeconds: { type: 'integer', example: 480 },
          order: { type: 'integer', example: 1 },
          hasVideo: { type: 'boolean', example: true },
          hasPdf: { type: 'boolean', example: false },
          completed: { type: 'boolean', description: 'Apprenant uniquement', example: false },
          description: { type: 'string', description: 'Administrateur uniquement' },
          videoPath: { type: 'string', nullable: true, description: 'Administrateur uniquement', example: 'videos/665f...-1733130000000.mp4' },
          pdfPath: { type: 'string', nullable: true, description: 'Administrateur uniquement', example: null },
        },
      },
      ModuleWithLessons: {
        allOf: [
          { $ref: '#/components/schemas/Module' },
          {
            type: 'object',
            properties: {
              lessons: {
                type: 'array',
                description: 'Leçons du module triées par ordre',
                items: { $ref: '#/components/schemas/LessonSummary' },
              },
            },
          },
        ],
      },
      CourseModules: {
        type: 'object',
        description: 'Formation (avec isLocked pour un apprenant) et ses modules',
        properties: {
          course: { $ref: '#/components/schemas/Course' },
          modules: { type: 'array', items: { $ref: '#/components/schemas/ModuleWithLessons' } },
        },
      },
      Lesson: {
        type: 'object',
        description:
          "Leçon. Pour l'administrateur : tous les champs du document (dont videoPath, pdfPath, createdAt...). " +
          'Pour un apprenant (GET /lessons/{id}) : jamais les chemins de fichiers, mais completed.',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345801' },
          title: { type: 'string', example: 'Anatomie d’une bougie' },
          description: { type: 'string', example: 'Corps, mèches et ce qu’ils racontent.' },
          durationSeconds: { type: 'integer', example: 480 },
          order: { type: 'integer', example: 1 },
          hasVideo: { type: 'boolean', description: 'GET /lessons/{id} uniquement', example: true },
          hasPdf: { type: 'boolean', description: 'GET /lessons/{id} uniquement', example: true },
          videoPath: {
            type: 'string',
            nullable: true,
            description: 'Administrateur uniquement : chemin relatif au dossier privé des médias',
            example: 'videos/665f1c2e9b1d4a0012345801-1733130000000.mp4',
          },
          pdfPath: { type: 'string', nullable: true, description: 'Administrateur uniquement', example: null },
          module: {
            description: 'Identifiant (routes CRUD) ou { _id, title } (GET /lessons/{id})',
            oneOf: [
              { type: 'string' },
              { type: 'object', properties: { _id: { type: 'string' }, title: { type: 'string' } } },
            ],
          },
          course: {
            type: 'object',
            description: 'GET /lessons/{id} uniquement',
            properties: {
              _id: { type: 'string' },
              title: { type: 'string', example: 'Lire un graphique' },
              level: { type: 'integer', description: 'Numéro du niveau de la formation', example: 1 },
            },
          },
          previousLessonId: {
            type: 'string',
            nullable: true,
            description: 'Leçon précédente dans la formation (GET /lessons/{id} uniquement)',
          },
          nextLessonId: {
            type: 'string',
            nullable: true,
            description: 'Leçon suivante dans la formation, éventuellement dans le module suivant',
          },
          completed: { type: 'boolean', description: 'Apprenant uniquement', example: false },
        },
      },
      LessonInput: {
        type: 'object',
        description: 'title obligatoire à la création ; en modification, au moins un champ (order non modifiable ici).',
        required: ['title'],
        properties: {
          title: { type: 'string', maxLength: 150, example: 'Anatomie d’une bougie' },
          description: { type: 'string', maxLength: 5000, example: 'Corps, mèches et ce qu’ils racontent.' },
          durationSeconds: { type: 'integer', minimum: 0, maximum: 36000, example: 480 },
          order: { type: 'integer', minimum: 1, description: 'Création uniquement, facultatif (à la fin par défaut)' },
        },
      },
      MediaToken: {
        type: 'object',
        description: 'Jeton de lecture des fichiers d’une leçon (JWT de type media, 5 minutes, une seule leçon)',
        properties: {
          token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
          expiresIn: { type: 'integer', description: 'Durée de validité en secondes', example: 300 },
          videoUrl: {
            type: 'string',
            nullable: true,
            description: 'URL relative de la vidéo (null si la leçon n’a pas de vidéo)',
            example: '/api/media/665f1c2e9b1d4a0012345801/stream?token=eyJhbGciOiJIUzI1NiIs...',
          },
          pdfUrl: {
            type: 'string',
            nullable: true,
            description: 'URL relative du PDF (null si la leçon n’a pas de PDF)',
            example: null,
          },
        },
      },
      Progress: {
        type: 'object',
        description: "Progression d'un apprenant sur une leçon",
        properties: {
          _id: { type: 'string' },
          user: { type: 'string', description: "Identifiant de l'apprenant" },
          lesson: { type: 'string', description: 'Identifiant de la leçon' },
          completed: { type: 'boolean', example: true },
          completedAt: { type: 'string', format: 'date-time', nullable: true },
          lastViewedAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ProgressSummary: {
        type: 'object',
        properties: {
          courses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                course: {
                  type: 'object',
                  properties: {
                    _id: { type: 'string' },
                    title: { type: 'string', example: 'Lire un graphique' },
                    level: {
                      type: 'object',
                      properties: {
                        _id: { type: 'string' },
                        number: { type: 'integer', example: 1 },
                        title: { type: 'string', example: 'Débutant' },
                      },
                    },
                  },
                },
                completedLessons: { type: 'integer', example: 3 },
                totalLessons: { type: 'integer', example: 4 },
                percent: { type: 'integer', minimum: 0, maximum: 100, example: 75 },
                isLocked: { type: 'boolean', description: "true si l'inscription a expiré", example: false },
              },
            },
          },
          lastLessonViewed: {
            type: 'object',
            nullable: true,
            description: 'Dernière leçon consultée (reprise), null si aucune',
            properties: {
              _id: { type: 'string' },
              title: { type: 'string', example: 'Identifier une tendance' },
              courseId: { type: 'string' },
            },
          },
        },
      },
      ReorderInput: {
        type: 'object',
        description:
          "Nouvel ordre : TOUS les identifiants des éléments (modules d'une formation ou leçons d'un module), " +
          'chacun une seule fois. Le premier reçoit l’ordre 1, le deuxième l’ordre 2, etc. ' +
          'Utiliser moduleIds pour les modules et lessonIds pour les leçons.',
        properties: {
          moduleIds: {
            type: 'array',
            items: { type: 'string' },
            example: ['665f1c2e9b1d4a0012345702', '665f1c2e9b1d4a0012345701'],
          },
          lessonIds: { type: 'array', items: { type: 'string' } },
        },
      },
      ContactRequest: {
        type: 'object',
        description: "Demande d'inscription envoyée par un visiteur",
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1d4a0012345800' },
          fullName: { type: 'string', example: 'Ali Ben Salah' },
          email: { type: 'string', format: 'email', example: 'ali@example.com' },
          phone: { type: 'string', description: 'Enregistré sans espaces', example: '+21620123456' },
          desiredLevel: { type: 'integer', enum: [1, 2, 3], example: 2 },
          message: { type: 'string', example: 'Bonjour, je souhaite suivre le niveau intermédiaire.' },
          status: {
            type: 'string',
            enum: ['NEW', 'IN_PROGRESS', 'ACCEPTED', 'REJECTED'],
            description:
              'NEW = nouvelle demande ; IN_PROGRESS = en cours de traitement ; ' +
              'ACCEPTED = inscription confirmée hors plateforme ; REJECTED = demande refusée',
            example: 'NEW',
          },
          handledAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            description: 'Date du dernier changement de statut (null tant que la demande n’a pas été traitée)',
            example: null,
          },
          user: {
            type: 'object',
            nullable: true,
            description: 'Compte apprenant créé depuis cette demande (peuplé ; null si aucun compte créé)',
            properties: {
              _id: { type: 'string', example: '665f1c2e9b1d4a0012345678' },
              email: { type: 'string', format: 'email', example: 'ali@example.com' },
              firstName: { type: 'string', example: 'Ali' },
              lastName: { type: 'string', example: 'Ben Salah' },
            },
            example: null,
          },
          createdAt: { type: 'string', format: 'date-time', description: "Date d'envoi de la demande" },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ContactRequestInput: {
        type: 'object',
        description: 'Formulaire public de demande d’inscription.',
        required: ['fullName', 'email', 'phone', 'desiredLevel'],
        properties: {
          fullName: { type: 'string', minLength: 2, maxLength: 80, description: 'Nom et prénom', example: 'Ali Ben Salah' },
          email: { type: 'string', format: 'email', example: 'ali@example.com' },
          phone: {
            type: 'string',
            description: '+216 suivi de 8 chiffres ou +33 suivi de 9 chiffres ; espaces tolérés',
            example: '+216 20 123 456',
          },
          desiredLevel: { type: 'integer', enum: [1, 2, 3], description: 'Numéro du niveau souhaité', example: 2 },
          message: { type: 'string', maxLength: 1000, description: 'Facultatif', example: 'Disponible le soir.' },
          website: {
            type: 'string',
            description: 'Pot de miel anti-robot : champ caché du formulaire, doit rester vide ou absent',
            example: '',
          },
        },
      },
      ContactRequestListResponse: {
        type: 'object',
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/ContactRequest' } },
          total: { type: 'integer', description: 'Nombre total de demandes correspondant aux filtres', example: 12 },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
        },
      },
      CreateAccountFromRequestInput: {
        type: 'object',
        description:
          "Création du compte depuis une demande ACCEPTED. L'e-mail et le téléphone sont repris de la demande ; " +
          'les champs facultatifs absents prennent la valeur proposée par la demande.',
        required: ['durationMonths'],
        properties: {
          durationMonths: { type: 'integer', enum: [6, 12], example: 12 },
          startDate: {
            type: 'string',
            format: 'date',
            description: "Date de début (ISO). Par défaut : aujourd'hui",
            example: '2026-12-02',
          },
          level: {
            type: 'integer',
            enum: [1, 2, 3],
            description: 'Niveau acquis. Par défaut : niveau souhaité de la demande',
            example: 2,
          },
          firstName: {
            type: 'string',
            maxLength: 50,
            description: 'Par défaut : premier mot de fullName',
            example: 'Ali',
          },
          lastName: {
            type: 'string',
            maxLength: 50,
            description: 'Par défaut : reste de fullName (ou le même mot si fullName n’en contient qu’un)',
            example: 'Ben Salah',
          },
        },
      },
      ContactStatusInput: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['NEW', 'IN_PROGRESS', 'ACCEPTED', 'REJECTED'], example: 'IN_PROGRESS' },
        },
      },
      StatsResponse: {
        type: 'object',
        description: 'Compteurs du tableau de bord administrateur (F09). Apprenants supprimés exclus partout.',
        properties: {
          students: {
            type: 'object',
            description: 'Apprenants non supprimés ; total = active + inactive + expired',
            properties: {
              total: { type: 'integer', example: 12 },
              active: { type: 'integer', description: 'Compte actif, inscription en cours ou aucune', example: 8 },
              inactive: { type: 'integer', description: 'Compte désactivé', example: 1 },
              expired: { type: 'integer', description: 'Compte actif, inscription la plus récente expirée', example: 3 },
            },
          },
          studentsByLevel: {
            type: 'array',
            description:
              "Apprenants par niveau de leur inscription la plus récente (tous statuts). Un apprenant sans " +
              "inscription n'est compté dans aucun niveau.",
            items: {
              type: 'object',
              properties: {
                level: {
                  type: 'object',
                  properties: {
                    number: { type: 'integer', enum: [1, 2, 3], example: 1 },
                    title: { type: 'string', example: 'Débutant' },
                  },
                },
                count: { type: 'integer', example: 5 },
              },
            },
          },
          courses: {
            type: 'object',
            properties: {
              total: { type: 'integer', example: 6 },
              published: { type: 'integer', example: 5 },
            },
          },
          lessons: {
            type: 'object',
            properties: {
              total: { type: 'integer', example: 24 },
              withVideo: { type: 'integer', example: 20 },
              withPdf: { type: 'integer', example: 15 },
            },
          },
          videos: { type: 'integer', description: 'Nombre de vidéos (= leçons ayant une vidéo)', example: 20 },
          expiringSoon: {
            type: 'integer',
            description:
              "Apprenants au statut « active » dont l'inscription la plus récente se termine dans les 30 prochains jours",
            example: 2,
          },
          contactRequests: {
            type: 'object',
            properties: {
              total: { type: 'integer', example: 9 },
              byStatus: {
                type: 'object',
                properties: {
                  NEW: { type: 'integer', example: 4 },
                  IN_PROGRESS: { type: 'integer', example: 2 },
                  ACCEPTED: { type: 'integer', example: 2 },
                  REJECTED: { type: 'integer', example: 1 },
                },
              },
            },
          },
          latestEnrollments: {
            type: 'array',
            description: 'Les 5 inscriptions créées le plus récemment',
            items: {
              type: 'object',
              properties: {
                _id: { type: 'string', example: '665f1c2e9b1d4a0012345700' },
                user: {
                  type: 'object',
                  properties: {
                    _id: { type: 'string', example: '665f1c2e9b1d4a0012345678' },
                    firstName: { type: 'string', example: 'Sara' },
                    lastName: { type: 'string', example: 'Benali' },
                    email: { type: 'string', format: 'email', example: 'sara@example.com' },
                  },
                },
                level: {
                  type: 'object',
                  properties: {
                    number: { type: 'integer', example: 2 },
                    title: { type: 'string', example: 'Intermédiaire' },
                  },
                },
                startDate: { type: 'string', format: 'date-time', example: '2026-12-02T00:00:00.000Z' },
                durationMonths: { type: 'integer', enum: [6, 12], example: 6 },
                endDate: { type: 'string', format: 'date-time', example: '2027-06-02T00:00:00.000Z' },
                isExpired: { type: 'boolean', example: false },
                createdAt: { type: 'string', format: 'date-time' },
              },
            },
          },
          latestContactRequests: {
            type: 'array',
            description: 'Les 5 dernières demandes de contact reçues',
            items: {
              type: 'object',
              properties: {
                _id: { type: 'string', example: '665f1c2e9b1d4a0012345800' },
                fullName: { type: 'string', example: 'Ali Ben Salah' },
                email: { type: 'string', format: 'email', example: 'ali@example.com' },
                desiredLevel: { type: 'integer', enum: [1, 2, 3], example: 2 },
                status: { type: 'string', enum: ['NEW', 'IN_PROGRESS', 'ACCEPTED', 'REJECTED'], example: 'NEW' },
                createdAt: { type: 'string', format: 'date-time' },
              },
            },
          },
          enrollmentsByWeek: {
            type: 'array',
            description:
              'Nouvelles inscriptions (date de création) par semaine sur les 12 dernières semaines, semaine en cours ' +
              'comprise, de la plus ancienne à la plus récente. Toujours 12 éléments : une semaine sans inscription vaut 0. ' +
              'Une semaine commence le lundi à 00:00 UTC.',
            items: {
              type: 'object',
              properties: {
                weekStart: { type: 'string', format: 'date-time', example: '2026-11-30T00:00:00.000Z' },
                count: { type: 'integer', example: 3 },
              },
            },
          },
          courseProgress: {
            type: 'array',
            description:
              'Progression moyenne par formation publiée. Apprenants pris en compte : statut « active » et niveau de ' +
              "l'inscription la plus récente ≥ niveau de la formation (accès cumulatif). Pour chacun : part des leçons " +
              'terminées (0 % s\'il n\'a rien commencé) ; averagePercent = moyenne arrondie de ces parts.',
            items: {
              type: 'object',
              properties: {
                course: {
                  type: 'object',
                  properties: {
                    _id: { type: 'string', example: '665f1c2e9b1d4a0012345900' },
                    title: { type: 'string', example: 'Analyse technique' },
                  },
                },
                level: {
                  type: 'object',
                  properties: {
                    number: { type: 'integer', enum: [1, 2, 3], example: 2 },
                    title: { type: 'string', example: 'Intermédiaire' },
                  },
                },
                lessonCount: { type: 'integer', description: 'Nombre de leçons de la formation', example: 4 },
                learnerCount: { type: 'integer', description: 'Apprenants ayant accès à la formation', example: 7 },
                averagePercent: { type: 'integer', minimum: 0, maximum: 100, example: 42 },
              },
            },
          },
          expiringAccesses: {
            type: 'object',
            description:
              "Apprenants au statut « active » dont l'inscription la plus récente se termine dans les 60 prochains jours, " +
              "triés par date d'expiration croissante (8 au plus ; total = nombre complet).",
            properties: {
              days: { type: 'integer', description: 'Fenêtre en jours', example: 60 },
              total: { type: 'integer', example: 5 },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    user: {
                      type: 'object',
                      properties: {
                        _id: { type: 'string', example: '665f1c2e9b1d4a0012345678' },
                        firstName: { type: 'string', example: 'Sara' },
                        lastName: { type: 'string', example: 'Benali' },
                        email: { type: 'string', format: 'email', example: 'sara@example.com' },
                      },
                    },
                    level: {
                      type: 'object',
                      properties: {
                        number: { type: 'integer', enum: [1, 2, 3], example: 1 },
                        title: { type: 'string', example: 'Débutant' },
                      },
                    },
                    endDate: { type: 'string', format: 'date-time', example: '2027-01-15T00:00:00.000Z' },
                    daysLeft: { type: 'integer', description: 'Jours restants (arrondi supérieur)', example: 43 },
                  },
                },
              },
            },
          },
        },
      },
      Me: {
        type: 'object',
        properties: {
          user: { $ref: '#/components/schemas/User' },
          enrollment: {
            type: 'object',
            nullable: true,
            description: "Inscription la plus récente (null pour un administrateur ou un apprenant sans inscription)",
            properties: {
              _id: { type: 'string' },
              level: {
                type: 'object',
                properties: {
                  _id: { type: 'string' },
                  number: { type: 'integer', example: 2 },
                  title: { type: 'string', example: 'Intermédiaire' },
                },
              },
              startDate: { type: 'string', format: 'date-time' },
              durationMonths: { type: 'integer', enum: [6, 12], example: 6 },
              endDate: { type: 'string', format: 'date-time' },
              isExpired: { type: 'boolean', example: false },
            },
          },
        },
      },
    },
  },
};

export const swaggerSpec = swaggerJsdoc({ definition, apis: [routesGlob] });
