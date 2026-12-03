// Scène Three.js « Market Universe » du hero (aucune dépendance à Angular : classe TypeScript pure).
// Le composant HeroSceneComponent s'occupe du cycle de vie (création, pause, redimensionnement, nettoyage).
//
// Contenu de la scène :
//  1. une courbe de prix lumineuse (tube) qui se dessine de gauche à droite pendant l'intro ;
//  2. un champ de particules (shader) : des milliers de points serrés le long de la courbe,
//     un nuage en profondeur et des particules qui montent comme un flux de données ;
//  3. deux rangées de chandeliers 3D (InstancedMesh) qui « respirent » ;
//  4. une grille au sol qui se perd dans le brouillard, et un post-traitement « bloom » (lueur).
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

/** Durée de l'intro (dessin de la courbe + arrivée de la caméra), en secondes. */
const INTRO_SECONDS = 2.4;
/** Valeur finale de uReveal : un peu plus que 1 pour que les dernières particules soient entièrement visibles. */
const REVEAL_END = 1.12;
/** Force du bloom au repos. */
const BLOOM_STRENGTH = 0.85;
/** Largeur de la courbe dans la scène (unités Three.js). */
const CURVE_WIDTH = 50;

// ---------- Shaders des particules ----------
// Le vertex shader place chaque point, l'anime (respiration, montée, répulsion) et calcule sa taille.
const PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uPixelRatio;
  uniform float uRepel;
  uniform float uPulse;
  uniform float uFade;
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
    // Les points lointains s'effacent (effet de brouillard).
    float depth = smoothstep(75.0, 14.0, -mv.z);
    vAlpha = visible * depth * uFade * (aKind < 0.5 ? 0.85 : 0.3);
    vKind = aKind;
    gl_PointSize = aSize * (1.0 + vPulse * 2.0) * uPixelRatio * (22.0 / -mv.z);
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
}
const CANDLE_STRIDE = 7;

export class MarketScene {
  private readonly renderer: ThreeNs.WebGLRenderer;
  private readonly scene: ThreeNs.Scene;
  private readonly camera: ThreeNs.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;

  private readonly particleUniforms: Record<string, ThreeNs.IUniform>;
  private readonly lineMesh: ThreeNs.Mesh;
  private readonly haloMesh: ThreeNs.Mesh;
  private readonly lineIndexCount: number;
  private readonly rows: CandleRow[] = [];

  /** Objets réutilisés à chaque image (aucune allocation dans la boucle). */
  private readonly dummy: ThreeNs.Object3D;
  private readonly lookTarget: ThreeNs.Vector3;
  private readonly raycaster: ThreeNs.Raycaster;
  private readonly plane: ThreeNs.Plane;
  private readonly ndc: ThreeNs.Vector2;
  private readonly hit: ThreeNs.Vector3;

  // État de l'animation
  private frameId: number | null = null;
  private lastTime = 0;
  /** Temps écoulé pendant que la scène tourne (en secondes), indépendant des pauses. */
  private elapsed = 0;
  private pulseStart = -10;
  private pointer = { x: 0, y: 0, active: false };
  private smoothPointer = { x: 0, y: 0 };
  private scrollTarget = 0;
  private scroll = 0;
  private baseZ = 20;

  constructor(
    private readonly THREE: Three,
    canvas: HTMLCanvasElement,
    private readonly options: MarketSceneOptions,
    post: PostModules | null,
  ) {
    const { palette, quality } = options;
    const high = quality === 'high';

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !high, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1.5));
    this.renderer.setClearColor(palette.bg, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(palette.bg, 0.026);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

    this.dummy = new THREE.Object3D();
    this.lookTarget = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.ndc = new THREE.Vector2();
    this.hit = new THREE.Vector3();

    // ---------- Courbe de prix ----------
    const candles = generateCandles(70, 7);
    const curve = this.buildCurve(candles);

    const tube = new THREE.TubeGeometry(curve, 700, 0.045, 6, false);
    this.lineIndexCount = tube.index ? tube.index.count : 0;
    this.lineMesh = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: palette.accentHi }));
    const haloTube = new THREE.TubeGeometry(curve, 350, 0.28, 8, false);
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
      uMouse: { value: new THREE.Vector3(999, 999, 0) },
      uColorLine: { value: new THREE.Color(palette.accentHi) },
      uColorCloud: { value: new THREE.Color(palette.particle) },
      uColorPulse: { value: new THREE.Color(palette.cyan) },
    };
    this.scene.add(this.buildParticles(curve, high ? 22000 : 7000, high ? 12000 : 3500));

    // ---------- Chandeliers : une rangée sur la courbe, une rangée lointaine ----------
    this.rows.push(this.buildCandleRow(candles, { z: -3.2, yOffset: 0, scale: 1, dim: 0.9, xSpan: CURVE_WIDTH }));
    this.rows.push(
      this.buildCandleRow(generateCandles(56, 21, 0.03), { z: -18, yOffset: 3, scale: 1.5, dim: 0.32, xSpan: 92 }),
    );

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

  /** Met la boucle en pause (hero hors écran, onglet caché). */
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

  /** Progression du défilement dans le hero (0 = haut de page, 1 = hero quitté). */
  setScroll(progress: number): void {
    this.scrollTarget = Math.min(1, Math.max(0, progress));
    if (this.options.reducedMotion) {
      this.scroll = this.scrollTarget;
      this.renderFrame(0);
    }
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

  private buildParticles(curve: ThreeNs.CatmullRomCurve3, lineCount: number, cloudCount: number): ThreeNs.Points {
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
    const samples = curve.getSpacedPoints(1200);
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
    return { bodies, wicks, data, width: (layout.xSpan / count) * 0.55 };
  }

  // ======================= Animation =======================

  private renderFrame(delta: number): void {
    this.elapsed += delta;
    const t = this.elapsed;
    // Lissage indépendant de la fréquence d'affichage (équivaut à lerp 0.05 à 60 images/s).
    const ease = 1 - Math.pow(0.95, delta * 60);

    // Intro : de 0 à 1 en INTRO_SECONDS, courbe « ease-out cubique ».
    const intro = 1 - Math.pow(1 - Math.min(1, t / INTRO_SECONDS), 3);
    const reveal = intro * REVEAL_END;

    // Souris (ou mouvement automatique doux sur mobile).
    const targetX = this.pointer.active ? this.pointer.x : Math.sin(t * 0.3) * 0.5;
    const targetY = this.pointer.active ? this.pointer.y : Math.cos(t * 0.23) * 0.3;
    this.smoothPointer.x += (targetX - this.smoothPointer.x) * ease;
    this.smoothPointer.y += (targetY - this.smoothPointer.y) * ease;
    this.scroll += (this.scrollTarget - this.scroll) * (delta === 0 ? 1 : ease * 2);

    // Caméra : arrivée de loin pendant l'intro, parallaxe, plongée au défilement.
    const s = this.scroll;
    const z = this.baseZ + (1 - intro) * 22 - s * (this.baseZ - 5);
    this.camera.position.set(
      this.smoothPointer.x * 2.6 - (1 - intro) * 8 + s * 3,
      1.6 + this.smoothPointer.y * 1.4 + (1 - intro) * 7 - s * 1.4,
      z,
    );
    this.lookTarget.set(s * 6, 1 - s * 0.5, -s * 10);
    this.camera.lookAt(this.lookTarget);

    // Uniforms des particules.
    const u = this.particleUniforms;
    u['uTime'].value = t;
    u['uReveal'].value = reveal;
    u['uFade'].value = 1 - s * 0.75;
    u['uPulse'].value = (t - this.pulseStart) / 1.2; // 0 → 1 en 1,2 s, puis hors courbe
    u['uRepel'].value = this.options.quality === 'high' && this.pointer.active ? 1 : 0;
    if (this.pointer.active) this.updateMouseWorld();

    // Courbe : on ne dessine qu'une partie des triangles pendant l'intro.
    const drawn = Math.floor((this.lineIndexCount * Math.min(1, reveal)) / 3) * 3;
    this.lineMesh.geometry.setDrawRange(0, drawn);
    this.haloMesh.geometry.setDrawRange(0, Math.floor(((this.haloMesh.geometry.index?.count ?? 0) * Math.min(1, reveal)) / 3) * 3);

    this.updateCandles(t, reveal);

    if (this.bloom) this.bloom.strength = BLOOM_STRENGTH * (1 - s * 0.6);
    if (this.composer) this.composer.render(delta);
    else this.renderer.render(this.scene, this.camera);
  }

  /** Chandeliers : ils poussent pendant l'intro puis « respirent ». */
  private updateCandles(t: number, reveal: number): void {
    for (const row of this.rows) {
      const count = row.bodies.count;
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

  /** Projette le curseur sur le plan z = 0 pour connaître sa position dans la scène. */
  private updateMouseWorld(): void {
    this.ndc.set(this.pointer.x, this.pointer.y);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.hit)) {
      (this.particleUniforms['uMouse'].value as ThreeNs.Vector3).copy(this.hit);
    }
  }
}
