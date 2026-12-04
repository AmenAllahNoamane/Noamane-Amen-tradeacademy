# ---------------------------------------------------------------
# Image du backend TradeAcademy (API Express + Mongoose)
# ---------------------------------------------------------------
# Image officielle Node 20, variante Alpine (Linux minimal, image légère).
FROM node:20-alpine

# Dossier de travail dans le conteneur : toutes les commandes suivantes s'exécutent ici.
WORKDIR /app

# Mode production (pas de pile d'erreur dans les réponses 500).
ENV NODE_ENV=production

# 1) On copie d'abord UNIQUEMENT package.json + package-lock.json puis on installe.
#    Docker met cette étape en cache : tant que les dépendances ne changent pas,
#    un rebuild après une modification du code ne relance pas npm ci.
COPY package*.json ./
# npm ci : installation exacte du package-lock.json ; --omit=dev : sans les dépendances de dev.
RUN npm ci --omit=dev && npm cache clean --force

# 2) Puis le code source et les médias de démonstration (seed-media/).
#    --chown=node:node : les fichiers appartiennent à l'utilisateur non-root "node".
COPY --chown=node:node . .

# Dossier privé des médias. Il est créé ici avec le bon propriétaire : au premier lancement,
# Docker initialise le volume nommé media_data avec ce dossier (et donc ses droits).
RUN mkdir -p /app/media/videos /app/media/pdfs && chown -R node:node /app/media

# Sécurité : le processus ne tourne pas en root.
USER node

# Port d'écoute de l'API (documentation ; la publication se fait dans docker-compose.yml).
EXPOSE 5000

# Au démarrage : seed idempotent (crée les données de démo seulement si elles manquent et
# recopie seed-media/ dans /app/media si les fichiers ont disparu), PUIS le serveur.
# "exec" remplace le shell par node : le signal d'arrêt de `docker stop` arrive bien à node.
CMD ["sh", "-c", "node src/seed/seed.js && exec node src/server.js"]
