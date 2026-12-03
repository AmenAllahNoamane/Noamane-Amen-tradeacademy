---
name: landing-3d
description: Conception et intégration de la scène 3D interactive « effet waouh » du hero de la landing TradeAcademy avec Three.js dans Angular (concept, techniques, interaction souris/scroll, post-traitement, performances, nettoyage). À utiliser pour l'issue Landing 3D et toute retouche de la scène.
---

# Scène 3D du hero — TradeAcademy

## Concept : « Market Universe »
Une scène qui **enveloppe** le visiteur dès l'arrivée :
1. **Un champ de particules** (15–40 k points) qui forme une **courbe de marché en 3D** : une ligne de prix lumineuse qui serpente dans l'espace, entourée de **chandeliers 3D** (InstancedMesh, verts/rouges selon les tokens) flottant en profondeur.
2. **Profondeur** : brouillard exponentiel (`FogExp2`) couleur du fond, pour que la scène se fonde dans la page ; grille au sol en perspective qui s'estompe à l'horizon.
3. **Lueur** : post-traitement `UnrealBloomPass` (force modérée) pour faire briller la ligne de prix et les chandeliers.
4. **Vie** : les chandeliers « respirent » (légère oscillation), des particules montent lentement comme des données en flux, la ligne de prix se dessine progressivement au chargement (intro de 1,5–2 s).

## Interaction (ce qui crée l'effet waouh)
- **Souris** : la caméra suit le curseur avec amortissement (lerp 0.05) → parallaxe 3D ; les particules proches du curseur s'écartent légèrement (répulsion calculée dans le vertex shader avec un uniform `uMouse`).
- **Scroll** (GSAP ScrollTrigger, `scrub: true`) : en descendant, la caméra **avance dans la scène** (dolly) et pivote ; la scène s'atténue (opacité / bloom) quand on quitte le hero, et 3 « paliers » lumineux peuvent symboliser les 3 niveaux.
- **Clic / survol du CTA** : pulsation de lumière qui parcourt la ligne de prix.
- Mobile : gyroscope désactivé ; animation automatique douce à la place de la souris.

## Intégration Angular (obligatoire)
- `HeroSceneComponent` standalone, `ChangeDetectionStrategy.OnPush`, `<canvas aria-hidden="true">` en arrière-plan du hero ; le titre, le texte et les CTA sont en HTML par-dessus.
- Chargement : `const THREE = await import('three')` (et `three/examples/jsm/postprocessing/*`) dans `ngAfterViewInit` ; tant que ce n'est pas prêt, afficher un fond dégradé statique cohérent.
- Boucle de rendu **hors zone** : `this.zone.runOutsideAngular(() => this.loop())`.
- Pause automatique quand le hero n'est pas visible (`IntersectionObserver`) ou que l'onglet est caché (`visibilitychange`).
- Redimensionnement : `ResizeObserver` sur le conteneur, `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))`.
- `ngOnDestroy` : `cancelAnimationFrame`, `renderer.dispose()`, `geometry.dispose()`, `material.dispose()`, `composer.dispose()`, retirer les écouteurs, tuer les ScrollTriggers.

## Paliers de qualité
| Contexte | Rendu |
|---|---|
| Desktop performant | Particules 30–40 k, bloom, répulsion souris, scroll caméra |
| Mobile / `navigator.hardwareConcurrency <= 4` | 8–12 k particules, pas de bloom, pas de répulsion |
| `prefers-reduced-motion` | Une seule image rendue (pas de boucle), aucune animation |
| WebGL indisponible | Fond dégradé + illustration SVG statique |

## Performances
- 60 fps visés sur desktop, ≥ 30 sur mobile milieu de gamme.
- Un seul `BufferGeometry` pour les particules (attributs position/taille/phase), `InstancedMesh` pour les chandeliers (≤ 200 instances), shaders simples (`ShaderMaterial`), pas d'ombres temps réel.
- Aucune allocation d'objet dans la boucle (réutiliser `Vector3`, `Matrix4`).

## Couleurs
Toutes issues de `docs/design-tokens.md` : fond = couleur de fond du site (pour le brouillard), accent = ligne de prix et chandeliers haussiers, rouge des tokens pour les baissiers, blanc atténué pour les particules.

## Vérification
- Aucune erreur console, aucune fuite mémoire en naviguant landing → connexion → landing (3 fois).
- Test à 375 px et 1440 px, et avec « réduire les animations » activé dans Windows.
- Le texte du hero reste lisible au-dessus de la scène (voile dégradé si nécessaire).
