# Médias de démonstration (`backend/seed-media/`)

Fichiers légers (≤ 2 Mo chacun) copiés par le seed (`npm run seed`) dans le dossier privé
des médias (`MEDIA_DIR`), puis rattachés à la **première leçon de chaque formation de démonstration**
— seulement si cette leçon n'a pas déjà son fichier (seed idempotent).

| Fichier | Rôle | Origine | Licence |
|---|---|---|---|
| `demo.pdf` | Support PDF : fiche « TradeAcademy — support de démonstration » (anatomie d'une bougie) | Généré par `generate-demo-pdf.js` (script Node sans dépendance, écrit pour le projet) | CC0 1.0 (domaine public) |
| `demo.mp4` | Vidéo de démonstration (15 s, 640×360, H.264, sans son) : titre « Lire un graphique » et courbe fictive animée | Générée entièrement avec ffmpeg à partir de sources synthétiques (aucune image ni son externe) | CC0 1.0 (domaine public) |

Régénérer le PDF (depuis `backend/`) :

```bash
node seed-media/generate-demo-pdf.js
```

## Vidéo de démonstration

`demo.mp4` (≈ 315 Ko) est entièrement **généré** par ffmpeg : un fond uni, des textes et une
courbe produite à partir de sinus (filtres `color`, `aevalsrc` + `showwaves`, `drawtext`).
Il ne contient aucune image, musique ni vidéo réelle. Le texte « Données fictives générées »
est incrusté dans la vidéo.

Le régénérer (ffmpeg requis, depuis `backend/`, dans Git Bash) :

```bash
ffmpeg -y \
 -f lavfi -i "color=c=0x0A0B0C:s=640x360:r=25:d=15" \
 -f lavfi -i "aevalsrc='0.45*sin(2*PI*50.5*t)+0.30*sin(2*PI*125.75*t+1.3)+0.15*sin(2*PI*275.5*t+0.4)':s=12000:d=15" \
 -filter_complex "[1:a]showwaves=s=560x130:mode=p2p:rate=25:colors=0xC9CED6:draw=full,format=rgba,colorchannelmixer=aa=0.9[w];\
[0:v]drawbox=x=40:y=150:w=560:h=130:color=0x131416:t=fill,drawgrid=x=40:y=150:w=70:h=32:t=1:c=0x1C1D20[bg];\
[bg][w]overlay=40:150:shortest=1,\
drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='TRADEACADEMY · LEÇON DE DÉMONSTRATION':fontsize=13:fontcolor=0xA3A7AD:x=40:y=40,\
drawtext=fontfile='C\:/Windows/Fonts/georgia.ttf':text='Lire un graphique':fontsize=40:fontcolor=0xF1F2F4:x=40:y=68,\
drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='Données fictives générées · aucune valeur réelle':fontsize=12:fontcolor=0x80848A:x=40:y=298,\
drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='%{eif\:t\:d}s / 15s':fontsize=12:fontcolor=0x80848A:x=w-tw-40:y=298,\
fade=t=in:st=0:d=0.8,fade=t=out:st=14.2:d=0.8[v]" \
 -map "[v]" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart -an -t 15 seed-media/demo.mp4
```

- Les fréquences (50,5 / 125,75 / 275,5 Hz) décalent légèrement la courbe à chaque image : elle défile en douceur.
- `-movflags +faststart` place l'index du MP4 au début du fichier : la lecture en streaming démarre tout de suite.
- Les polices Arial et Georgia sont celles de Windows ; sur un autre système, adapter `fontfile`.

Après une modification, relancer `npm run seed` : la vidéo est copiée et rattachée aux leçons
qui n'en ont pas encore.

Ces fichiers ne contiennent aucune donnée réelle. Les médias importés par l'administrateur
ne sont jamais versionnés (`backend/media/` est ignoré par Git).
