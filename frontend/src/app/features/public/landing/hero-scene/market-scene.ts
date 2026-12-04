// Scène Three.js « Market Universe » de la landing (aucune dépendance à Angular : classe TypeScript pure).
// Le composant HeroSceneComponent s'occupe du cycle de vie (création, pause, redimensionnement, nettoyage).
//
// Contenu de la scène :
//  1. une courbe de prix lumineuse (tube) qui se dessine de gauche à droite pendant l'intro ;
//  2. un champ de particules (shader) : des milliers de points serrés le long de la courbe,
//     un nuage en profondeur et des particules qui montent comme un flux de données ;
//  3. deux rangées de chandeliers 3D (InstancedMesh) qui « respirent » ;
//  4. trois paliers lumineux (les 3 niveaux), visibles dans la section Parcours ;
//  5. une grille au sol qui se perd dans le brouillard, et un post-traitement « bloom » (lueur).
//
// Pilotage de la caméra : la scène ne connaît pas le défilement. On lui donne seulement
//  - setHeroProgress(p) : avancement de la plongée dans le hero (0 → 1, fourni par GSAP scrub) ;
//  - setSection(nom)    : section visible (« décor fixe » sur ordinateur).
// À chaque image, la caméra glisse doucement vers la position cible (interpolation amortie) :
// le mouvement reste fluide même si le défilement est saccadé.
import type * as ThreeNs from 'three';
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import type { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { Candle, generateCandles, seededRandom } from './market-data';

type Three = typeof ThreeNs;

/** Couleurs de la scène, lues dans les variables CSS de la page (tokens). */
export interface ScenePalette {
  bg: string;
  accent: string;
  accentHi: string;
  cyan: string;
  up: string;
  down: string;
  particle: string;
}

/** Sections de la landing qui ont un « état de caméra ». */
export type SceneSection = 'hero' | 'parcours' | 'formateur' | 'tarifs' | 'etapes' | 'faq' | 'demande' | 'footer';

export interface MarketSceneOptions {
  /** 'high' : desktop performant (bloom, répulsion, 34 k particules) ; 'low' : mobile / petite machine. */
  quality: 'high' | 'low';
  /** Vrai si l'utilisateur préfère réduire les animations : une seule image fixe. */
  reducedMotion: boolean;
  palette: ScenePalette;
}

/** Modules de post-traitement, chargés à la demande avec Three.js. */
export interface PostModules {
  EffectComposer: typeof EffectComposer;
  RenderPass: typeof import('three/examples/jsm/postprocessing/RenderPass.js').RenderPass;
  UnrealBloomPass: typeof UnrealBloomPass;
  OutputPass: typeof import('three/examples/jsm/postprocessing/OutputPass.js').OutputPass;
}

/**
 * État de caméra d'une section : position, point regardé, intensité de la scène (fade),
 * multiplicateur de lueur, visibilité des paliers et « boost » de la fin de courbe.
 */
interface CameraState {
  position: [number, number, number];
  look: [number, number, number];
  fade: number;
  bloom: number;
  steps: number;
  boost: number;
}

/**
 * États par section (décor fixe, ordinateur). La lisibilité passe avant le spectacle :
 * fade faible sous les blocs de texte denses (tarifs, FAQ).
 */
const SECTION_STATES: Record<Exclude<SceneSection, 'hero'>, CameraState> = {
  // 3 paliers lumineux : la caméra regarde en dessous d'eux pour les placer en haut à droite,
  // dans la zone libre au-dessus des cartes de la section.
  parcours: { position: [-6, -3, 30], look: [-6, -7, -7], fade: 0.45, bloom: 0.9, steps: 1, boost: 0 },
  formateur: { position: [-16, 6, 26], look: [-6, 5, 0], fade: 0.22, bloom: 0.5, steps: 0, boost: 0 },
  // Tarifs : scène atténuée et reculée
  tarifs: { position: [0, 9, 52], look: [0, 0, -12], fade: 0.16, bloom: 0.4, steps: 0, boost: 0 },
  etapes: { position: [12, 1.5, 22], look: [4, 1, 0], fade: 0.32, bloom: 0.6, steps: 0, boost: 0 },
  faq: { position: [-6, 5, 36], look: [0, 0, -6], fade: 0.22, bloom: 0.5, steps: 0, boost: 0 },
  // Formulaire : on regarde la fin de la courbe, en hausse et lumineuse (à droite, à côté du formulaire)
  demande: { position: [-4, 5, 30], look: [14, 4, -2], fade: 0.8, bloom: 1.1, steps: 0, boost: 1 },
  // Pied de page : scène très atténuée, l'avertissement sur les risques doit rester parfaitement lisible
  footer: { position: [0, 9, 52], look: [0, 0, -12], fade: 0.12, bloom: 0.3, steps: 0, boost: 0 },
};

/** Durée de l'intro (dessin de la courbe + arrivée de la caméra), en secondes. */
const INTRO_SECONDS = 2.4;
/** Valeur finale de uReveal : un peu plus que 1 pour que les dernières particules soient entièrement visibles. */
const REVEAL_END = 1.12;
/** Force du bloom au repos. */
const BLOOM_STRENGTH = 0.85;
/** Largeur de la courbe dans la scène (unités Three.js). */
const CURVE_WIDTH = 50;
/** Hauteur, abscisse et profondeur des 3 paliers (niveaux 1, 2, 3). */
const STEP_LAYOUT: [number, number][] = [
  [-14, -4.5],
  [0, -1],
  [14, 2.5],
];

// ---------- Shaders des particules ----------
// Le vertex shader place chaque point, l'anime (respiration, montée, répulsion) et calcule sa taille.
const PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uPixelRatio;
  uniform float uRepel;
  uniform float uPulse;
  uniform float uFade;
  uniform float uBoost;
  uniform vec3 uMouse;
  attribute float aProgress; // position le long de la courbe (0 = gauche, 1 = droite)
  attribute float aKind;     // 0 = courbe, 1 = nuage, 2 = flux montant
  attribute float aSeed;     // nombre aléatoire propre au point
  attribute float aSize;
  varying float vAlpha;
  varying float vKind;
  varying float vPulse;

  void main() {
    vec3 p = position;
    if (aKind > 1.5) {
      // Flux montant : la hauteur boucle entre -8 et +14.
      p.y = -8.0 + mod(position.y + 8.0 + uTime * (0.35 + aSeed * 0.7), 22.0);
    }
    // Respiration : petite oscillation propre à chaque point.
    float amp = aKind < 0.5 ? 0.04 : 0.3;
    p.x += sin(uTime * 0.6 + aSeed * 6.2831) * amp;
    p.y += cos(uTime * 0.5 + aSeed * 12.566) * amp;

    // Répulsion : les points proches du curseur s'écartent.
    vec2 away = p.xy - uMouse.xy;
    float dist = length(away);
    float force = uRepel * (1.0 - smoothstep(0.0, 3.2, dist));
    p.xy += normalize(away + 0.0001) * force * 1.4;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // Intro : le point apparaît quand uReveal dépasse sa position sur la courbe.
    float visible = smoothstep(aProgress, aProgress + 0.05, uReveal);
    // Impulsion lumineuse qui parcourt la courbe (survol du bouton principal).
    vPulse = (1.0 - smoothstep(0.0, 0.05, abs(aProgress - uPulse))) * step(aKind, 0.5);
    // Fin de courbe renforcée (section Formulaire) : la hausse finale brille davantage.
    float boost = 1.0 + uBoost * smoothstep(0.55, 1.0, aProgress) * step(aKind, 0.5) * 1.4;
    // Les points lointains s'effacent (effet de brouillard).
    float depth = smoothstep(75.0, 14.0, -mv.z);
    // Points très proches de la caméra (pendant la plongée) : estompés pour ne pas éblouir.
    float near = smoothstep(0.6, 5.0, -mv.z);
    float fade = aKind < 0.5 ? uFade : uFade * uFade; // le nuage s'efface plus vite que la courbe
    vAlpha = visible * depth * near * fade * (aKind < 0.5 ? 0.85 : 0.3) * boost;
    vKind = aKind;
    // Taille en perspective, plafonnée : un point collé à la caméra ne remplit pas l'écran.
    gl_PointSize = min(aSize * (1.0 + vPulse * 2.0) * boost * uPixelRatio * (22.0 / -mv.z), 18.0 * uPixelRatio);
  }
`;

// Le fragment shader dessine un disque doux et choisit la couleur.
const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColorLine;
  uniform vec3 uColorCloud;
  uniform vec3 uColorPulse;
  varying float vAlpha;
  varying float vKind;
  varying float vPulse;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.0, d);
    vec3 color = vKind < 0.5 ? uColorLine : uColorCloud;
    color = mix(color, uColorPulse, vPulse);
    gl_FragColor = vec4(color, alpha * vAlpha);
  }
`;

/** Données d'une rangée de chandeliers, conservées pour les animer à chaque image. */
interface CandleRow {
  bodies: ThreeNs.InstancedMesh;
  wicks: ThreeNs.InstancedMesh;
  /** Par bougie : x, y du corps, z, hauteur du corps, y de la mèche, hauteur de la mèche, progression. */
  data: Float32Array;
  width: number;
  /** Opacité de base des matériaux (multipliée par le fade de la section). */
  opacity: number;
}
const CANDLE_STRIDE = 7;

/** Courbe « smoothstep » : 0 avant a, 1 après b, transition douce entre les deux. */
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export class MarketScene {
  private readonly renderer: ThreeNs.WebGLRenderer;
  private readonly scene: ThreeNs.Scene;
  private readonly camera: ThreeNs.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;

  private readonly curve: ThreeNs.CatmullRomCurve3;
  private readonly particleUniforms: Record<string, ThreeNs.IUniform>;
  private readonly lineMesh: ThreeNs.Mesh;
  private readonly haloMesh: ThreeNs.Mesh;
  private readonly lineIndexCount: number;
  private readonly rows: CandleRow[] = [];
  private readonly steps: ThreeNs.Mesh[] = [];

  /** Objets réutilisés à chaque image (aucune allocation dans la boucle). */
  private readonly dummy: ThreeNs.Object3D;
  private readonly raycaster: ThreeNs.Raycaster;
  private readonly plane: ThreeNs.Plane;
  private readonly ndc: ThreeNs.Vector2;
  private readonly hit: ThreeNs.Vector3;
  private readonly curvePoint: ThreeNs.Vector3;
  private readonly curveAhead: ThreeNs.Vector3;
  /** Caméra : position et point regardé actuels, et leurs cibles. */
  private readonly camPos: ThreeNs.Vector3;
  private readonly camLook: ThreeNs.Vector3;
  private readonly targetPos: ThreeNs.Vector3;
  private readonly targetLook: ThreeNs.Vector3;

  // État de l'animation
  private frameId: number | null = null;
  private lastTime = 0;
  /** Temps écoulé pendant que la scène tourne (en secondes), indépendant des pauses. */
  private elapsed = 0;
  private pulseStart = -10;
  private pointer = { x: 0, y: 0, active: false };
  private smoothPointer = { x: 0, y: 0 };
  private heroProgress = 0;
  private section: SceneSection = 'hero';
  /** Valeurs actuelles (lissées) de l'état de section. */
  private fade = 1;
  private bloomMul = 1;
  private stepsOpacity = 0;
  private boost = 0;
  private baseZ = 20;
  private firstFrame = true;

  constructor(
    private readonly THREE: Three,
    canvas: HTMLCanvasElement,
    private readonly options: MarketSceneOptions,
    post: PostModules | null,
  ) {
    const { palette, quality } = options;
    const high = quality === 'high';

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !high, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.5 : 1.25));
    this.renderer.setClearColor(palette.bg, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(palette.bg, 0.026);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

    this.dummy = new THREE.Object3D();
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.ndc = new THREE.Vector2();
    this.hit = new THREE.Vector3();
    this.curvePoint = new THREE.Vector3();
    this.curveAhead = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.targetPos = new THREE.Vector3();
    this.targetLook = new THREE.Vector3();

    // ---------- Courbe de prix ----------
    const candles = generateCandles(70, 7);
    this.curve = this.buildCurve(candles);

    const tube = new THREE.TubeGeometry(this.curve, 700, 0.045, 6, false);
    this.lineIndexCount = tube.index ? tube.index.count : 0;
    this.lineMesh = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: palette.accentHi, transparent: true }));
    const haloTube = new THREE.TubeGeometry(this.curve, 350, 0.28, 8, false);
    this.haloMesh = new THREE.Mesh(
      haloTube,
      new THREE.MeshBasicMaterial({
        color: palette.accent,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.scene.add(this.lineMesh, this.haloMesh);

    // ---------- Particules ----------
    this.particleUniforms = {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uPixelRatio: { value: this.renderer.getPixelRatio() },
      uRepel: { value: 0 },
      uPulse: { value: -1 },
      uFade: { value: 1 },
      uBoost: { value: 0 },
      uMouse: { value: new THREE.Vector3(999, 999, 0) },
      uColorLine: { value: new THREE.Color(palette.accentHi) },
      uColorCloud: { value: new THREE.Color(palette.particle) },
      uColorPulse: { value: new THREE.Color(palette.cyan) },
    };
    this.scene.add(this.buildParticles(high ? 22000 : 7000, high ? 12000 : 3500));

    // ---------- Chandeliers : une rangée sur la courbe, une rangée lointaine ----------
    this.rows.push(this.buildCandleRow(candles, { z: -3.2, yOffset: 0, scale: 1, dim: 0.9, xSpan: CURVE_WIDTH }));
    this.rows.push(
      this.buildCandleRow(generateCandles(56, 21, 0.03), { z: -18, yOffset: 3, scale: 1.5, dim: 0.32, xSpan: 92 }),
    );

    // ---------- 3 paliers lumineux (niveaux 1, 2, 3), invisibles au départ ----------
    this.buildSteps();

    // ---------- Grille au sol ----------
    const grid = new THREE.GridHelper(220, 88, palette.accent, palette.accent);
    const gridMaterial = grid.material as ThreeNs.LineBasicMaterial;
    gridMaterial.transparent = true;
    gridMaterial.opacity = 0.14;
    gridMaterial.depthWrite = false;
    grid.position.y = -9;
    this.scene.add(grid);

    // ---------- Post-traitement (bloom), seulement en qualité haute ----------
    if (high && post) {
      this.composer = new post.EffectComposer(this.renderer);
      this.composer.addPass(new post.RenderPass(this.scene, this.camera));
      this.bloom = new post.UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM_STRENGTH, 0.65, 0.2);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new post.OutputPass());
    }

    if (options.reducedMotion) {
      this.elapsed = INTRO_SECONDS; // intro terminée : tout est visible
    }
  }

  // ======================= API publique (appelée par le composant) =======================

  /** Démarre (ou reprend) la boucle de rendu. Sans effet si les animations sont réduites. */
  start(): void {
    if (this.frameId !== null) return;
    if (this.options.reducedMotion) {
      this.renderFrame(0);
      return;
    }
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const delta = Math.min(0.05, (now - this.lastTime) / 1000); // limite les sauts après une pause
      this.lastTime = now;
      this.renderFrame(delta);
      this.frameId = requestAnimationFrame(loop);
    };
    this.frameId = requestAnimationFrame(loop);
  }

  /** Met la boucle en pause (scène hors écran, onglet caché). */
  stop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  resize(width: number, height: number): void {
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.bloom?.resolution.set(width, height);
    this.camera.aspect = width / height;
    // Écran étroit (mobile, portrait) : la caméra recule pour garder toute la courbe visible.
    this.baseZ = this.camera.aspect < 1 ? 34 : this.camera.aspect < 1.4 ? 26 : 20;
    this.camera.updateProjectionMatrix();
    if (this.options.reducedMotion) this.renderFrame(0);
  }

  /** Position du curseur, normalisée entre -1 et 1 (0 = centre). */
  setPointer(x: number, y: number): void {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = true;
  }

  /** Avancement de la plongée dans le hero (0 = vue d'ensemble, 1 = au cœur de la courbe). */
  setHeroProgress(progress: number): void {
    this.heroProgress = Math.min(1, Math.max(0, progress));
  }

  /** Section visible : la caméra rejoint l'état de cette section. */
  setSection(section: SceneSection): void {
    this.section = section;
  }

  /** Lance une impulsion lumineuse le long de la courbe. */
  pulse(): void {
    if (this.elapsed - this.pulseStart > 1.2) {
      this.pulseStart = this.elapsed;
    }
  }

  /** Libère toute la mémoire GPU (géométries, matériaux, cibles de rendu). */
  dispose(): void {
    this.stop();
    this.scene.traverse((object) => {
      const mesh = object as ThreeNs.Mesh;
      mesh.geometry?.dispose();
      const material = mesh.material as ThreeNs.Material | ThreeNs.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material?.dispose();
    });
    this.composer?.dispose();
    this.bloom?.dispose();
    this.renderer.dispose();
  }

  // ======================= Construction =======================

  /** Transforme les clôtures des bougies en courbe 3D lisse (Catmull-Rom). */
  private buildCurve(candles: Candle[]): ThreeNs.CatmullRomCurve3 {
    const closes = candles.map((c) => c.close);
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    const points = candles.map((candle, i) => {
      const x = -CURVE_WIDTH / 2 + (CURVE_WIDTH * i) / (candles.length - 1);
      const y = this.mapPrice(candle.close, min, max);
      const z = Math.sin(i * 0.09) * 2.2;
      return new this.THREE.Vector3(x, y, z);
    });
    return new this.THREE.CatmullRomCurve3(points, false, 'centripetal');
  }

  /** Prix → hauteur dans la scène (entre -5 et +6). */
  private mapPrice(price: number, min: number, max: number): number {
    return -5 + ((price - min) / (max - min)) * 11;
  }

  private buildParticles(lineCount: number, cloudCount: number): ThreeNs.Points {
    const THREE = this.THREE;
    const total = lineCount + cloudCount;
    const random = seededRandom(42);
    const positions = new Float32Array(total * 3);
    const progress = new Float32Array(total);
    const kinds = new Float32Array(total);
    const seeds = new Float32Array(total);
    const sizes = new Float32Array(total);
    const point = new THREE.Vector3();

    // Points serrés autour de la courbe (échantillons pré-calculés pour aller vite).
    const samples = this.curve.getSpacedPoints(1200);
    for (let i = 0; i < lineCount; i++) {
      const t = random();
      point.copy(samples[Math.round(t * (samples.length - 1))]);
      // Dispersion plus forte pour quelques points : la courbe paraît « vaporeuse ».
      const spread = random() < 0.8 ? 0.22 : 0.9;
      positions[i * 3] = point.x + (random() - 0.5) * spread;
      positions[i * 3 + 1] = point.y + (random() - 0.5) * spread;
      positions[i * 3 + 2] = point.z + (random() - 0.5) * spread;
      progress[i] = t;
      kinds[i] = 0;
      seeds[i] = random();
      sizes[i] = 1.4 + random() * 2.2;
    }

    // Nuage en profondeur + flux montant.
    for (let j = 0; j < cloudCount; j++) {
      const i = lineCount + j;
      const x = (random() - 0.5) * 90;
      positions[i * 3] = x;
      positions[i * 3 + 1] = -8 + random() * 22;
      positions[i * 3 + 2] = -34 + random() * 40;
      progress[i] = (x + 45) / 90; // le nuage apparaît aussi de gauche à droite
      kinds[i] = random() < 0.3 ? 2 : 1;
      seeds[i] = random();
      sizes[i] = 1 + random() * 2.6;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));
    geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: this.particleUniforms,
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false; // les positions bougent dans le shader
    return points;
  }

  private buildCandleRow(
    candles: Candle[],
    layout: { z: number; yOffset: number; scale: number; dim: number; xSpan: number },
  ): CandleRow {
    const THREE = this.THREE;
    const { palette } = this.options;
    const count = candles.length;
    // Même échelle que la courbe (clôtures) : les bougies de la 1re rangée s'alignent sur la ligne de prix.
    const prices = candles.map((c) => c.close);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const map = (price: number) => this.mapPrice(price, min, max) * layout.scale + layout.yOffset;

    const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 });
    const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, count);
    const wicks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material.clone(), count);
    const up = new THREE.Color(palette.up).multiplyScalar(layout.dim);
    const down = new THREE.Color(palette.down).multiplyScalar(layout.dim);
    const data = new Float32Array(count * CANDLE_STRIDE);

    candles.forEach((candle, i) => {
      const x = -layout.xSpan / 2 + (layout.xSpan * i) / (count - 1);
      const top = map(Math.max(candle.open, candle.close));
      const bottom = map(Math.min(candle.open, candle.close));
      const high = map(candle.high);
      const low = map(candle.low);
      data.set(
        [x, (top + bottom) / 2, layout.z, Math.max(0.12, top - bottom), (high + low) / 2, high - low, (x + layout.xSpan / 2) / layout.xSpan],
        i * CANDLE_STRIDE,
      );
      const color = candle.close >= candle.open ? up : down;
      bodies.setColorAt(i, color);
      wicks.setColorAt(i, color);
    });

    this.scene.add(bodies, wicks);
    return { bodies, wicks, data, width: (layout.xSpan / count) * 0.55, opacity: 0.95 };
  }

  /** Trois dalles lumineuses en escalier : une par niveau de formation. */
  private buildSteps(): void {
    const THREE = this.THREE;
    const geometry = new THREE.BoxGeometry(9, 0.14, 4);
    STEP_LAYOUT.forEach(([x, y], i) => {
      const material = new THREE.MeshBasicMaterial({
        color: i === 2 ? this.options.palette.cyan : this.options.palette.accentHi,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const step = new THREE.Mesh(i === 0 ? geometry : geometry.clone(), material);
      step.position.set(x, y, -7);
      step.visible = false;
      this.steps.push(step);
      this.scene.add(step);
    });
  }

  // ======================= Animation =======================

  private renderFrame(delta: number): void {
    this.elapsed += delta;
    const t = this.elapsed;
    // Lissage indépendant de la fréquence d'affichage : k = part du chemin parcourue à cette image.
    const smooth = (perFrame: number) => (delta === 0 ? 1 : 1 - Math.pow(1 - perFrame, delta * 60));

    // Intro : de 0 à 1 en INTRO_SECONDS, courbe « ease-out cubique ».
    const intro = 1 - Math.pow(1 - Math.min(1, t / INTRO_SECONDS), 3);
    const reveal = intro * REVEAL_END;

    // Souris (ou mouvement automatique doux sur mobile).
    const targetX = this.pointer.active ? this.pointer.x : Math.sin(t * 0.3) * 0.5;
    const targetY = this.pointer.active ? this.pointer.y : Math.cos(t * 0.23) * 0.3;
    this.smoothPointer.x += (targetX - this.smoothPointer.x) * smooth(0.05);
    this.smoothPointer.y += (targetY - this.smoothPointer.y) * smooth(0.05);

    // Cible de la caméra : plongée du hero, ou état de la section visible.
    const state = this.section === 'hero' ? null : SECTION_STATES[this.section];
    if (state) {
      this.targetPos.set(...state.position);
      this.targetLook.set(...state.look);
    } else {
      this.computeHeroTarget(intro);
    }
    // Parallaxe souris, plus discrète une fois plongé dans la scène.
    const parallax = state ? 1.2 : 2.6 * (1 - this.heroProgress * 0.7);
    this.targetPos.x += this.smoothPointer.x * parallax;
    this.targetPos.y += this.smoothPointer.y * parallax * 0.55;

    // Interpolation amortie vers la cible : plus rapide dans le hero (déjà lissé par le scrub GSAP).
    const follow = smooth(state ? 0.035 : 0.12);
    if (this.firstFrame) {
      this.camPos.copy(this.targetPos);
      this.camLook.copy(this.targetLook);
      this.firstFrame = false;
    } else {
      this.camPos.lerp(this.targetPos, follow);
      this.camLook.lerp(this.targetLook, follow);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Valeurs d'ambiance (fade, bloom, paliers, boost) : même lissage.
    const ambient = smooth(0.04);
    this.fade += ((state?.fade ?? 1) - this.fade) * ambient;
    // Pendant la plongée, la lueur baisse : la caméra est au contact de la courbe.
    this.bloomMul += ((state?.bloom ?? 1 - this.heroProgress * 0.55) - this.bloomMul) * ambient;
    this.stepsOpacity += ((state?.steps ?? 0) - this.stepsOpacity) * ambient;
    this.boost += ((state?.boost ?? 0) - this.boost) * ambient;

    // Uniforms des particules.
    const u = this.particleUniforms;
    u['uTime'].value = t;
    u['uReveal'].value = reveal;
    u['uFade'].value = this.fade;
    u['uBoost'].value = this.boost;
    u['uPulse'].value = (t - this.pulseStart) / 1.2; // 0 → 1 en 1,2 s, puis hors courbe
    u['uRepel'].value = this.options.quality === 'high' && this.pointer.active && !state ? 1 : 0;
    if (this.pointer.active) this.updateMouseWorld();

    // Courbe : on ne dessine qu'une partie des triangles pendant l'intro.
    const drawn = Math.floor((this.lineIndexCount * Math.min(1, reveal)) / 3) * 3;
    this.lineMesh.geometry.setDrawRange(0, drawn);
    this.haloMesh.geometry.setDrawRange(0, Math.floor(((this.haloMesh.geometry.index?.count ?? 0) * Math.min(1, reveal)) / 3) * 3);
    (this.lineMesh.material as ThreeNs.MeshBasicMaterial).opacity = Math.min(1, this.fade * 1.2);
    (this.haloMesh.material as ThreeNs.MeshBasicMaterial).opacity = 0.12 * (this.fade + this.boost * 1.5);

    this.updateCandles(t, reveal);
    this.updateSteps(t);

    if (this.bloom) this.bloom.strength = BLOOM_STRENGTH * this.bloomMul;
    if (this.composer) this.composer.render(delta);
    else this.renderer.render(this.scene, this.camera);
  }

  /**
   * Plongée du hero, en deux temps selon heroProgress (p) :
   *  - 0 → 0,35 : la caméra quitte la vue d'ensemble et descend vers le début de la courbe ;
   *  - 0,25 → 1 : travelling le long de la courbe, entre la ligne de prix et la rangée de chandeliers,
   *               en regardant un peu plus loin sur la courbe.
   */
  private computeHeroTarget(intro: number): void {
    const p = this.heroProgress;
    // Vue d'ensemble (avec l'arrivée de loin pendant l'intro).
    const overX = -(1 - intro) * 8;
    const overY = 1.6 + (1 - intro) * 7;
    const overZ = this.baseZ + (1 - intro) * 22;

    // Point de la courbe où se trouve la caméra pendant le travelling (de 8 % à 78 % de la courbe).
    const along = 0.08 + 0.7 * smoothstep(0.25, 1, p);
    this.curve.getPointAt(along, this.curvePoint);
    this.curve.getPointAt(Math.min(1, along + 0.1), this.curveAhead);
    // Caméra un peu au-dessus de la ligne, à mi-chemin entre la ligne de prix et la rangée de
    // chandeliers (z = -3,2) : on « passe entre les chandeliers ». Léger retrait sur x.
    const diveX = this.curvePoint.x - 4;
    const diveY = this.curvePoint.y + 0.9;
    const diveZ = (this.curvePoint.z - 3.2) / 2 + 0.3;

    const dive = smoothstep(0.08, 0.45, p); // commence quand le titre a presque disparu
    this.targetPos.set(overX + (diveX - overX) * dive, overY + (diveY - overY) * dive, overZ + (diveZ - overZ) * dive);
    // Point regardé : centre de la scène → plus loin sur la courbe.
    this.targetLook.set(
      0 + (this.curveAhead.x - 0) * dive,
      1 + (this.curveAhead.y + 0.3 - 1) * dive,
      0 + (this.curveAhead.z - 0) * dive,
    );
  }

  /** Chandeliers : ils poussent pendant l'intro puis « respirent ». Leur opacité suit le fade. */
  private updateCandles(t: number, reveal: number): void {
    for (const row of this.rows) {
      const count = row.bodies.count;
      (row.bodies.material as ThreeNs.MeshBasicMaterial).opacity = row.opacity * this.fade;
      (row.wicks.material as ThreeNs.MeshBasicMaterial).opacity = row.opacity * this.fade;
      for (let i = 0; i < count; i++) {
        const o = i * CANDLE_STRIDE;
        const p = row.data[o + 6];
        const grow = Math.min(1, Math.max(0, (reveal - p) / 0.08));
        const breathe = 1 + Math.sin(t * 1.3 + i * 0.7) * 0.06;
        const scale = Math.max(0.0001, grow);

        this.dummy.position.set(row.data[o], row.data[o + 1], row.data[o + 2]);
        this.dummy.scale.set(row.width, row.data[o + 3] * scale * breathe, row.width);
        this.dummy.updateMatrix();
        row.bodies.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(row.data[o], row.data[o + 4], row.data[o + 2]);
        this.dummy.scale.set(row.width * 0.16, row.data[o + 5] * scale, row.width * 0.16);
        this.dummy.updateMatrix();
        row.wicks.setMatrixAt(i, this.dummy.matrix);
      }
      row.bodies.instanceMatrix.needsUpdate = true;
      row.wicks.instanceMatrix.needsUpdate = true;
    }
  }

  /** Paliers : apparaissent l'un après l'autre (niveau 1, 2, 3) et pulsent doucement. */
  private updateSteps(t: number): void {
    this.steps.forEach((step, i) => {
      // Chaque palier s'allume un peu après le précédent.
      const local = smoothstep(i * 0.22, i * 0.22 + 0.5, this.stepsOpacity);
      step.visible = local > 0.01;
      (step.material as ThreeNs.MeshBasicMaterial).opacity = local * (0.75 + Math.sin(t * 2 + i) * 0.15);
      step.position.y = STEP_LAYOUT[i][1] - (1 - local) * 2; // monte en apparaissant
    });
  }

  /** Projette le curseur sur le plan z = 0 pour connaître sa position dans la scène. */
  private updateMouseWorld(): void {
    this.ndc.set(this.pointer.x, this.pointer.y);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.hit)) {
      (this.particleUniforms['uMouse'].value as ThreeNs.Vector3).copy(this.hit);
    }
  }
}
