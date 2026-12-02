// Configuration de la documentation OpenAPI (Swagger), affichée sur /swagger.
// swagger-jsdoc assemble cette base + les blocs @openapi écrits au-dessus des routes.
import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'node:url';

// Chemin absolu des fichiers de routes (fonctionne quel que soit le dossier de lancement).
// Les antislashs Windows sont remplacés par des / car le motif glob les exige.
const routesGlob = fileURLToPath(new URL('../routes/*.js', import.meta.url)).replace(/\\/g, '/');

const definition = {
  openapi: '3.0.3',
  info: {
    title: 'TradeAcademy API',
    version: '1.0.0',
    description:
      "API REST de la plateforme de formation au trading TradeAcademy. " +
      "Les routes protégées attendent l'en-tête `Authorization: Bearer <jeton>` obtenu via POST /auth/login. " +
      "Tant qu'un utilisateur a un mot de passe temporaire (`mustChangePassword`), toutes les routes protégées " +
      "sauf GET /auth/me et POST /auth/change-password répondent 403 avec `code: MUST_CHANGE_PASSWORD`.",
  },
  servers: [{ url: '/api' }],
  // Groupes affichés dans l'interface (les autres ressources seront ajoutées avec leurs routes).
  tags: [
    { name: 'Health', description: "État de l'API et de la base" },
    { name: 'Auth', description: 'Connexion, profil et mot de passe' },
    { name: 'Levels', description: 'Les 3 niveaux de formation et leurs tarifs' },
    { name: 'Courses', description: 'Formations rattachées à un niveau' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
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
          phone: { type: 'string', example: '+216 20 000 000' },
          role: { type: 'string', enum: ['ADMIN', 'STUDENT'], example: 'STUDENT' },
          isActive: { type: 'boolean', example: true },
          mustChangePassword: { type: 'boolean', example: false },
          deletedAt: { type: 'string', format: 'date-time', nullable: true, example: null },
          lastLessonViewed: { type: 'string', nullable: true, example: null },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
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
            maxItems: 8,
            items: { type: 'string', minLength: 1, maxLength: 120 },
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
