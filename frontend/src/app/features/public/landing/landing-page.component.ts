import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';

import { Level, LevelNumber } from '../../../core/models';
import { LevelService } from '../../../core/services/level.service';
import { hasFinePointer, prefersReducedMotion } from '../../../shared/utils/motion.util';
import { HeroSceneComponent } from './hero-scene/hero-scene.component';
import {
  DESKTOP_QUERY,
  GsapModules,
  initScrollAnimations,
  loadGsap,
  playHeroIntro,
  setupSceneScroll,
} from './landing-animations';
import { scrollToSection } from './scroll-to-section';
import { FaqComponent } from './sections/faq.component';
import { HowItWorksComponent } from './sections/how-it-works.component';
import { LandingFooterComponent } from './sections/landing-footer.component';
import { LandingHeroComponent } from './sections/landing-hero.component';
import { LandingNavComponent } from './sections/landing-nav.component';
import { LevelsPathComponent } from './sections/levels-path.component';
import { PricingComponent } from './sections/pricing.component';
import { RequestFormComponent } from './sections/request-form.component';
import { TrainerComponent } from './sections/trainer.component';

/**
 * Vitrine publique (landing « Nocturne »). Cette page :
 *  - assemble les sections (composants enfants) dans l'ordre de la maquette ;
 *  - charge les niveaux (GET /levels) et les transmet aux sections Parcours, Tarifs et Formulaire ;
 *  - relie une carte de tarif au formulaire (niveau présélectionné + défilement) ;
 *  - affiche la scène 3D derrière la page : fixe sur ordinateur (« décor » piloté par le défilement),
 *    limitée au hero sur mobile ou si l'utilisateur préfère réduire les animations ;
 *  - lance les animations GSAP (intro, plongée épinglée, apparitions) et les nettoie en quittant.
 */
@Component({
  selector: 'app-landing-page',
  imports: [
    HeroSceneComponent,
    LandingNavComponent,
    LandingHeroComponent,
    LevelsPathComponent,
    TrainerComponent,
    PricingComponent,
    HowItWorksComponent,
    FaqComponent,
    RequestFormComponent,
    LandingFooterComponent,
  ],
  template: `
    <div class="nx" #root>
      <app-hero-scene [fixed]="stage()" />
      <div class="cursor-halo" #halo aria-hidden="true"></div>
      <app-landing-nav />
      <main>
        <app-landing-hero [introPending]="introPending()" [stage]="stage()" (ctaPulse)="scene.pulse()" />
        <app-levels-path [levels]="levels()" />
        <app-trainer />
        <app-pricing
          [levels]="levels()"
          [loading]="loading()"
          [error]="error()"
          (chooseLevel)="onChooseLevel($event)"
          (retry)="loadLevels()"
        />
        <app-how-it-works />
        <app-faq />
        <app-request-form [levels]="levels()" [preselectedLevel]="selectedLevel()" />
      </main>
      <app-landing-footer />
    </div>
  `,
  styles: `
    /* Halo lumineux qui suit la souris (desktop uniquement) */
    .cursor-halo {
      position: fixed;
      left: 0;
      top: 0;
      z-index: 0;
      width: 560px;
      height: 560px;
      margin: -280px 0 0 -280px;
      border-radius: 50%;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(closest-side, rgba(139, 156, 255, 0.09), transparent);
      transition: opacity 0.6s;
      will-change: transform;
    }
    .cursor-halo.on {
      opacity: 1;
    }
    main {
      position: relative;
      z-index: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPageComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly levelService = inject(LevelService);
  private readonly zone = inject(NgZone);
  private readonly route = inject(ActivatedRoute);

  @ViewChild('root', { static: true }) private root!: ElementRef<HTMLElement>;
  @ViewChild('halo', { static: true }) private halo!: ElementRef<HTMLElement>;
  @ViewChild(LandingHeroComponent, { static: true }) private hero!: LandingHeroComponent;
  @ViewChild(HeroSceneComponent, { static: true }) protected scene!: HeroSceneComponent;

  // ---------- État (signals) ----------
  readonly levels = signal<Level[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  /** Niveau choisi depuis une carte de tarif, transmis au formulaire. */
  readonly selectedLevel = signal<LevelNumber | null>(null);
  /** Texte du hero masqué tant que l'intro n'a pas démarré (pas de « flash » avant l'animation). */
  readonly introPending = signal(!prefersReducedMotion());
  /** Décor 3D fixe sur toute la page : écran large ET animations autorisées. */
  readonly stage = signal(this.isDesktop());

  private gsap: GsapModules | null = null;
  /** Contexte GSAP : regroupe toutes les animations pour les annuler d'un coup (revert). */
  private gsapContext: gsap.Context | null = null; // type global fourni par le paquet gsap
  private scrollAnimationsReady = false;
  private destroyed = false;
  /** matchMedia GSAP (épinglage ordinateur / version mobile), annulé dans ngOnDestroy. */
  private sceneScroll: gsap.MatchMedia | null = null;
  private readonly cleanups: (() => void)[] = [];
  /** Le fragment de l'URL (/#demande) n'est traité qu'une fois, à l'arrivée sur la page. */
  private fragmentHandled = false;

  ngOnInit(): void {
    this.loadLevels();
  }

  async ngAfterViewInit(): Promise<void> {
    this.initCursorHalo();
    this.watchViewport();
    if (prefersReducedMotion()) return; // contenus affichés directement, aucune animation

    try {
      this.gsap = await loadGsap();
    } catch {
      this.introPending.set(false); // GSAP indisponible : on affiche simplement le texte
      return;
    }
    if (this.destroyed) return;

    const { gsap } = this.gsap;
    this.zone.runOutsideAngular(() => {
      this.gsapContext = gsap.context(() => {
        playHeroIntro(this.gsap!, this.root.nativeElement);
      }, this.root.nativeElement);
      this.sceneScroll = setupSceneScroll(this.gsap!, this.root.nativeElement, this.hero.section.nativeElement, this.scene);
    });
    this.introPending.set(false);
    this.startScrollAnimations();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.sceneScroll?.revert(); // retire l'épinglage et les ScrollTriggers de la scène
    this.gsapContext?.revert(); // tue toutes les animations et ScrollTriggers créés dans le contexte
    this.cleanups.forEach((cleanup) => cleanup());
  }

  /** GET /levels, triés par numéro. Rappelé par le bouton « Réessayer » des tarifs. */
  loadLevels(): void {
    this.loading.set(true);
    this.error.set(false);
    this.levelService.getAll().subscribe({
      next: (levels) => {
        this.levels.set([...levels].sort((a, b) => a.number - b.number));
        this.loading.set(false);
        this.startScrollAnimations();
        this.scrollToFragmentWithoutGsap();
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
        this.startScrollAnimations();
        this.scrollToFragmentWithoutGsap();
      },
    });
  }

  /** Carte de tarif → coche le niveau dans le formulaire puis fait défiler jusqu'à lui. */
  onChooseLevel(level: LevelNumber): void {
    this.selectedLevel.set(level);
    scrollToSection('demande');
  }

  /**
   * Les apparitions au défilement ne sont créées qu'une fois GSAP chargé ET les tarifs affichés
   * (sinon les cartes, ajoutées plus tard dans le DOM, ne seraient pas animées).
   * requestAnimationFrame : on attend que Angular ait mis à jour le DOM.
   */
  private startScrollAnimations(): void {
    if (this.scrollAnimationsReady || !this.gsap || this.loading() || this.destroyed) return;
    this.scrollAnimationsReady = true;
    const modules = this.gsap;
    this.zone.runOutsideAngular(() =>
      requestAnimationFrame(() => {
        if (this.destroyed) return;
        this.gsapContext?.add(() => initScrollAnimations(modules, this.root.nativeElement));
        modules.ScrollTrigger.refresh();
        this.scrollToFragment(); // la hauteur de la page est maintenant définitive
      }),
    );
  }

  /**
   * Arrivée avec un fragment (/#demande depuis la connexion ou l'espace apprenant).
   * Le routeur (anchorScrolling) défile dès l'affichage, mais la page change ensuite de hauteur :
   * tarifs chargés, épinglage du hero par GSAP (+150 % d'écran). On recommence donc le défilement
   * une fois la mise en page définitive, sinon on s'arrêterait au mauvais endroit.
   */
  private scrollToFragment(): void {
    const fragment = this.route.snapshot.fragment;
    if (this.fragmentHandled || !fragment) return;
    this.fragmentHandled = true;
    scrollToSection(fragment);
  }

  /** Sans GSAP (animations réduites ou chargement impossible) : seuls les tarifs changent la hauteur. */
  private scrollToFragmentWithoutGsap(): void {
    if (!prefersReducedMotion()) return; // avec GSAP, startScrollAnimations() s'en charge
    requestAnimationFrame(() => this.scrollToFragment());
  }

  /** Halo qui suit la souris : position mise à jour hors zone Angular, uniquement en transform. */
  private initCursorHalo(): void {
    if (prefersReducedMotion() || !hasFinePointer()) return;
    const halo = this.halo.nativeElement;
    const onMove = (event: PointerEvent) => {
      halo.classList.add('on');
      halo.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    };
    this.zone.runOutsideAngular(() => window.addEventListener('pointermove', onMove, { passive: true }));
    this.cleanups.push(() => window.removeEventListener('pointermove', onMove));
  }

  private isDesktop(): boolean {
    return typeof window !== 'undefined' && !prefersReducedMotion() && !!window.matchMedia?.(DESKTOP_QUERY).matches;
  }

  /** Passage ordinateur ↔ mobile (redimensionnement) : le canvas devient fixe ou limité au hero. */
  private watchViewport(): void {
    const query = window.matchMedia?.(DESKTOP_QUERY);
    if (!query) return;
    const onChange = () => this.stage.set(this.isDesktop());
    query.addEventListener('change', onChange);
    this.cleanups.push(() => query.removeEventListener('change', onChange));
  }
}
