# Médias de démonstration (`backend/seed-media/`)

Fichiers légers (≤ 2 Mo chacun) copiés par le seed (`npm run seed`) dans le dossier privé
des médias (`MEDIA_DIR`), puis rattachés à la **première leçon de chaque formation de démonstration**
— seulement si cette leçon n'a pas déjà son fichier (seed idempotent).

| Fichier | Rôle | Origine | Licence |
|---|---|---|---|
| `demo.pdf` | Support PDF : fiche « TradeAcademy — support de démonstration » (anatomie d'une bougie) | Généré par `generate-demo-pdf.js` (script Node sans dépendance, écrit pour le projet) | CC0 1.0 (domaine public) |
| `demo.mp4` | Vidéo de démonstration | **À fournir** (voir ci-dessous) | doit être libre de droits |

Régénérer le PDF (depuis `backend/`) :

```bash
node seed-media/generate-demo-pdf.js
```

## Vidéo de démonstration

`demo.mp4` n'est pas encore présent : il faut une courte vidéo MP4 (H.264), **≤ 2 Mo**,
**libre de droits** (par ex. domaine public / CC0), sans aucune vidéo réelle du client.
Une fois le fichier ajouté ici sous le nom `demo.mp4`, relancer `npm run seed` :
il sera copié et rattaché automatiquement. Tant qu'il est absent, le seed l'indique et continue.
Penser à compléter le tableau ci-dessus (source exacte et licence).

Ces fichiers ne contiennent aucune donnée réelle. Les médias importés par l'administrateur
ne sont jamais versionnés (`backend/media/` est ignoré par Git).
