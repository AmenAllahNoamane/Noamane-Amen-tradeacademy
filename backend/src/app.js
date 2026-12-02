// Construction de l'application Express (sans la démarrer : voir server.js).
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import swaggerUi from 'swagger-ui-express';
import routes from './routes/index.js';
import { swaggerSpec } from './docs/swagger.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

// En Docker, les requêtes arrivent via le proxy Nginx du frontend : sans ce réglage,
// toutes auraient l'IP de Nginx et le rate-limit bloquerait tout le monde à la fois.
// 1 = on fait confiance à UN seul proxy (on lit l'IP réelle dans X-Forwarded-For).
app.set('trust proxy', 1);

// En-têtes HTTP de sécurité (X-Content-Type-Options, etc.).
// Réglages par défaut conservés, y compris Cross-Origin-Resource-Policy: same-origin :
// le navigateur ne laisse un AUTRE site intégrer nos vidéos / PDF (<video>, <iframe>) que
// s'il a la même origine. Ce n'est pas gênant ici : Angular appelle toujours l'API via le
// préfixe /api de sa propre origine (proxy de développement, Nginx en Docker), donc le
// lecteur vidéo et l'API sont sur la même origine et la lecture n'est pas bloquée.
app.use(helmet());

// Seul le frontend Angular est autorisé à appeler l'API depuis un navigateur.
app.use(cors({ origin: env.clientUrl }));

// Lecture des corps JSON, taille limitée pour éviter les abus.
app.use(express.json({ limit: '1mb' }));

// Toutes les routes de l'API sont préfixées par /api.
app.use('/api', routes);

// Documentation interactive de l'API : http://localhost:5000/swagger
app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Toujours en dernier : route inconnue (404) puis gestion centralisée des erreurs.
app.use(notFound);
app.use(errorHandler);

export default app;
