# Noamane-Amen-tradeacademy

## Lancement

L'application complète (frontend Angular, API Express, base MongoDB) se lance avec Docker Compose,
depuis un clone vierge, sans rien installer d'autre.

### Prérequis

- **Git**
- **Docker Desktop** (Windows / macOS) ou **Docker Engine + Docker Compose v2** (Linux) :
  la commande `docker compose version` doit répondre.
- Ports libres sur la machine : **4200** (site) et **5000** (API).

### Commandes

```bash
git clone https://github.com/AmenAllahNoamane/Noamane-Amen-tradeacademy.git
cd Noamane-Amen-tradeacademy

# 1. Créer le fichier de configuration à partir de l'exemple (valeurs de démonstration)
cp .env.example .env                 # Git Bash / Linux / macOS
# Copy-Item .env.example .env        # équivalent PowerShell

# 2. Construire les images et démarrer les 3 conteneurs
docker compose up --build
```

Le premier lancement prend quelques minutes (téléchargement des images, compilation Angular).
Au démarrage, le backend exécute un **seed idempotent** : niveaux, formations, leçons, comptes de
démonstration et médias de démo (`backend/seed-media/`) ne sont créés que s'ils n'existent pas encore.

### URL

| Service | URL |
|---|---|
| Application (Angular servi par Nginx) | http://localhost:4200 |
| Documentation Swagger de l'API | http://localhost:5000/swagger |
| API via le proxy Nginx (même origine que le site) | http://localhost:4200/api (ex. http://localhost:4200/api/levels) |
| API en direct | http://localhost:5000/api |

### Identifiants de démonstration

Définis dans `.env.example` (valeurs factices, à changer pour un vrai déploiement) :

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@tradeacademy.local` | `Admin123!` |
| Apprenant niveau 1 | `apprenant1@tradeacademy.local` | `Apprenant123!` |
| Apprenant niveau 2 | `apprenant2@tradeacademy.local` | `Apprenant123!` |
| Apprenant niveau 3 | `apprenant3@tradeacademy.local` | `Apprenant123!` |

### Arrêt et réinitialisation

```bash
docker compose down        # arrête et supprime les conteneurs (données conservées dans les volumes)
docker compose down -v     # supprime AUSSI les volumes mongo_data et media_data (base et médias remis à zéro)
```

Après un `down -v`, le prochain `docker compose up` recrée toutes les données de démonstration.

### Architecture Docker

| Service | Image | Rôle |
|---|---|---|
| `frontend` | build `./frontend` (Node 20 → Nginx) | sert Angular sur le port 4200 et relaie `/api` et `/swagger` vers le backend |
| `backend` | build `./backend` (Node 20) | API Express sur le port 5000, médias privés dans le volume `media_data` |
| `mongodb` | `mongo:7` | base de données, données dans le volume `mongo_data` (non exposée sur la machine) |

> Développement sans Docker : voir `backend/.env.example` (MongoDB sur `localhost`) et les commandes
> `npm run dev` (backend) / `npm start` (frontend, proxy `/api` vers `:5000`).
