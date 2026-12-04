import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';

import { prefersReducedMotion } from '../../../../shared/utils/motion.util';
import type { MarketScene, ScenePalette } from './market-scene';

/**
 * Arrière-plan 3D du hero (canvas décoratif, aria-hidden). Le texte est en HTML par-dessus.
 * Deux modes d'affichage, choisis par la page :
 *  - normal (mobile) : le canvas occupe la hauteur du hero et défile avec la page ;
 *  - fixed (ordinateur) : le canvas reste fixe pendant la plongée du hero épinglé, puis s'efface
 *    en fondu à l'arrivée de la section des niveaux (la page pilote l'opacité et la pause).
 *
 * Cycle de vie :
 *  - ngAfterViewInit : chargement À LA DEMANDE de Three.js (import() dynamique → fichier JS séparé,
 *    téléchargé seulement sur la landing), puis création de la scène ;
 *  - la boucle de rendu tourne HORS de la zone Angular (60 images/s sans détection de changements) ;
 *  - pause automatique quand le hero sort de l'écran (IntersectionObserver) ou que l'onglet est caché ;
 *  - ngOnDestroy : arrêt de la boucle, libération de la mémoire GPU, retrait des écouteurs.
 * Si WebGL est indisponible, un fond dégradé + une courbe SVG statique restent affichés.
 */
@Component({
  selector: 'app-hero-scene',
  template: `
    <div class="fallback" aria-hidden="true">
      <svg viewBox="0 0 1200 600" preserveAspectRatio="none">
        <defs>
          <linearGradient id="hs-line" x1="0" x2="1">
            <stop offset="0" stop-color="#8b9cff" stop-opacity="0" />
            <stop offset=".5" stop-color="#b9c3ff" />
            <stop offset="1" stop-color="#6fe3ff" />
          </linearGradient>
        </defs>
        <path
          d="M0 470 C120 450 160 380 260 400 S420 300 520 330 S680 200 780 240 S930 140 1020 150 S1150 80 1200 60"
          fill="none"
          stroke="url(#hs-line)"
          stroke-width="2.5"
        />
      </svg>
    </div>
    <canvas #canvas aria-hidden="true" [class.ready]="ready()"></canvas>
  `,
  styles: `
    :host {
      position: absolute;
      left: 0;
      top: 0;
      z-index: 0;
      width: 100%;
      height: 100svh;
      overflow: hidden;
      display: block;
      pointer-events: none;
    }
    :host(.fixed) {
      position: fixed;
      inset: 0;
      height: auto;
    }
    .fallback {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(60% 50% at 70% 40%, rgba(139, 156, 255, 0.18), transparent 70%),
        radial-gradient(40% 40% at 20% 80%, rgba(111, 227, 255, 0.08), transparent 70%), #07080b;
    }
    .fallback svg {
      position: absolute;
      inset: 20% 0 10%;
      width: 100%;
      height: 70%;
      opacity: 0.6;
      filter: drop-shadow(0 0 12px rgba(139, 156, 255, 0.6));
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      transition: opacity 1.2s ease;
    }
    canvas.ready {
      opacity: 1;
    }
  `,
  host: { '[class.fixed]': 'fixed' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroSceneComponent implements AfterViewInit, OnDestroy {
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @ViewChild('canvas', { static: true }) private canvasRef!: ElementRef<HTMLCanvasElement>;

  /** Vrai : canvas fixe derrière la page (ordinateur). Faux : limité au hero (mobile). */
  @Input() fixed = false;

  /** Vrai quand la première image 3D est prête : le canvas apparaît en fondu. */
  readonly ready = signal(false);

  private scene: MarketScene | null = null;
  private destroyed = false;
  private visible = true;
  /** Faux après la section des niveaux : boucle en pause même si le canvas est « visible ». */
  private active = true;
  private resizeObserver?: ResizeObserver;
  private intersectionObserver?: IntersectionObserver;
  private readonly cleanups: (() => void)[] = [];

  async ngAfterViewInit(): Promise<void> {
    try {
      // Les modules sont chargés en parallèle ; le bundler les place dans des fichiers séparés.
      const [THREE, composerModule, renderModule, bloomModule, outputModule, sceneModule] = await Promise.all([
        import('three'),
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/RenderPass.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
        import('three/examples/jsm/postprocessing/OutputPass.js'),
        import('./market-scene'),
      ]);
      if (this.destroyed) return; // l'utilisateur a quitté la page pendant le chargement

      const lowEnd = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4;
      this.zone.runOutsideAngular(() => {
        this.scene = new sceneModule.MarketScene(
          THREE,
          this.canvasRef.nativeElement,
          { quality: lowEnd ? 'low' : 'high', reducedMotion: prefersReducedMotion(), palette: this.readPalette() },
          {
            EffectComposer: composerModule.EffectComposer,
            RenderPass: renderModule.RenderPass,
            UnrealBloomPass: bloomModule.UnrealBloomPass,
            OutputPass: outputModule.OutputPass,
          },
        );
        this.observe();
        this.updateRunning(); // démarre seulement si la scène est active et visible
      });
      this.ready.set(true);
    } catch (error) {
      // WebGL indisponible (vieux navigateur, GPU désactivé) : le fond statique reste affiché.
      console.warn('Scène 3D désactivée :', error);
    }
  }

  /** Avancement de la plongée dans le hero (0 = haut, 1 = fin de la plongée), fourni par GSAP. */
  setHeroProgress(progress: number): void {
    this.scene?.setHeroProgress(progress);
  }

  /**
   * Active ou met en pause la scène (appelée par la page via ScrollTrigger sur la section des niveaux).
   * En pause : plus aucun calcul. À la reprise, l'animation repart là où elle s'était arrêtée.
   */
  setActive(active: boolean): void {
    this.active = active;
    this.updateRunning();
  }

  /** Impulsion lumineuse le long de la courbe (survol du bouton principal). */
  pulse(): void {
    this.scene?.pulse();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.cleanups.forEach((cleanup) => cleanup());
    this.scene?.dispose();
    this.scene = null;
  }

  /** Couleurs lues dans les variables CSS --nx-* de la page : une seule source, les tokens. */
  private readPalette(): ScenePalette {
    const style = getComputedStyle(this.host.nativeElement);
    const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    return {
      bg: read('--nx-bg', '#07080b'),
      accent: read('--nx-accent', '#8b9cff'),
      accentHi: read('--nx-accent-hi', '#b9c3ff'),
      cyan: read('--nx-cyan', '#6fe3ff'),
      up: read('--nx-up', '#5be3a6'),
      down: read('--nx-down', '#ff7a85'),
      particle: read('--nx-muted', '#9aa3b2'),
    };
  }

  /** Écouteurs : taille, visibilité, onglet, souris. Tous retirés dans ngOnDestroy. */
  private observe(): void {
    const host = this.host.nativeElement;

    this.resizeObserver = new ResizeObserver(([entry]) => {
      this.scene?.resize(entry.contentRect.width, entry.contentRect.height);
    });
    this.resizeObserver.observe(host);
    this.scene?.resize(host.clientWidth, host.clientHeight);

    // Pause quand le hero n'est plus visible : aucun calcul inutile pendant la lecture de la page.
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.updateRunning();
    });
    this.intersectionObserver.observe(host);

    const onVisibility = () => this.updateRunning();
    document.addEventListener('visibilitychange', onVisibility);
    this.cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

    // Le canvas est sous le texte : on écoute la souris sur toute la fenêtre.
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return; // sur tactile : mouvement automatique
      this.scene?.setPointer((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    this.cleanups.push(() => window.removeEventListener('pointermove', onPointer));
  }

  private updateRunning(): void {
    if (this.active && this.visible && !document.hidden) this.scene?.start();
    else this.scene?.stop();
  }
}
