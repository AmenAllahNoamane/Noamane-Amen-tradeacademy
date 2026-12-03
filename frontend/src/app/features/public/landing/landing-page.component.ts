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

import { Level, LevelNumber } from '../../../core/models';
import { LevelService } from '../../../core/services/level.service';
import { hasFinePointer, prefersReducedMotion } from '../../../shared/utils/motion.util';
import { GsapModules, initScrollAnimations, loadGsap, playHeroIntro, trackHeroScroll } from './landing-animations';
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
 *  - lance les animations GSAP (intro du hero, apparitions au défilement) et les nettoie en quittant.
 */
@Component({
  selector: 'app-landing-page',
  imports: [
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
      <div class="cursor-halo" #halo aria-hidden="true"></div>
      <app-landing-nav />
      <main>
        <app-landing-hero [introPending]="introPending()" />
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

  @ViewChild('root', { static: true }) private root!: ElementRef<HTMLElement>;
  @ViewChild('halo', { static: true }) private halo!: ElementRef<HTMLElement>;
  @ViewChild(LandingHeroComponent, { static: true }) private hero!: LandingHeroComponent;

  // ---------- État (signals) ----------
  readonly levels = signal<Level[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  /** Niveau choisi depuis une carte de tarif, transmis au formulaire. */
  readonly selectedLevel = signal<LevelNumber | null>(null);
  /** Texte du hero masqué tant que l'intro n'a pas démarré (pas de « flash » avant l'animation). */
  readonly introPending = signal(!prefersReducedMotion());

  private gsap: GsapModules | null = null;
  /** Contexte GSAP : regroupe toutes les animations pour les annuler d'un coup (revert). */
  private gsapContext: gsap.Context | null = null; // type global fourni par le paquet gsap
  private scrollAnimationsReady = false;
  private destroyed = false;
  private removePointer: (() => void) | null = null;

  ngOnInit(): void {
    this.loadLevels();
  }

  async ngAfterViewInit(): Promise<void> {
    this.initCursorHalo();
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
        trackHeroScroll(this.gsap!, this.hero.section.nativeElement, (p) => this.hero.scene.setScroll(p));
      }, this.root.nativeElement);
    });
    this.introPending.set(false);
    this.startScrollAnimations();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.gsapContext?.revert(); // tue toutes les animations et ScrollTriggers créés dans le contexte
    this.removePointer?.();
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
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
        this.startScrollAnimations();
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
      }),
    );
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
    this.removePointer = () => window.removeEventListener('pointermove', onMove);
  }
}
