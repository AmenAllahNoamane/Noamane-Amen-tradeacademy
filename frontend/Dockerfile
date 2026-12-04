# ---------------------------------------------------------------
# Image du frontend TradeAcademy : Dockerfile MULTI-ÉTAPES
#   Étape 1 (build) : Node compile l'application Angular en fichiers statiques.
#   Étape 2 (run)   : Nginx sert ces fichiers ; Node et node_modules ne sont PAS dans l'image finale.
# ---------------------------------------------------------------

# ===== Étape 1 : compilation Angular =====
FROM node:20-alpine AS build
WORKDIR /app

# Dépendances d'abord (mise en cache Docker tant que package*.json ne change pas).
COPY package*.json ./
# npm ci : installation exacte du package-lock.json (y compris les dépendances de dev : CLI Angular).
RUN npm ci

# Puis le code source, et build de production (configuration par défaut d'angular.json).
COPY . .
RUN npm run build
# Résultat : /app/dist/frontend/browser (index.html + JS/CSS hashés + assets de public/).

# ===== Étape 2 : serveur web Nginx =====
FROM nginx:alpine

# Configuration Nginx : routes Angular + proxy /api vers le backend.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# On récupère UNIQUEMENT le dossier browser produit par l'étape 1.
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

# Nginx écoute sur le port 80 dans le conteneur (publié en 4200 par docker-compose.yml).
EXPOSE 80
# La commande de démarrage (nginx -g 'daemon off;') est héritée de l'image nginx:alpine.
