// Animations GSAP de la landing. Le HTML « déclare » ce qu'il veut avec des attributs data-*,
// ce fichier les trouve et crée les animations. Avantage : les composants restent simples
// (aucun code GSAP dans les sections) et tout le mouvement de la page est réglé ici.
//
//   data-split            titre découpé en mots qui montent depuis un masque
//   data-reveal           bloc qui apparaît (montée + fondu + flou)
//   data-stagger          les enfants directs apparaissent l'un après l'autre
//   data-count="1240"     compteur animé (data-decimals="1" pour 4,8)
//   data-bar              barre qui se remplit (scaleX depuis 0)
//   data-draw             trait qui se dessine en suivant le défilement
//   data-parallax="-80"   léger décalage vertical au défilement (en px)
//   data-hero="1..4"      éléments de l'intro du hero, dans l'ordre
//   data-hero-content     bloc du hero qui s'efface pendant la plongée épinglée (data-hero-extra : badges)
import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger';

export interface GsapModules {
  gsap: typeof Gsap;
  ScrollTrigger: typeof ScrollTriggerType;
}

/** Chargement à la demande de GSAP + ScrollTrigger (fichiers séparés, seulement sur la landing). */
export async function loadGsap(): Promise<GsapModules> {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  return { gsap, ScrollTrigger };
}

/** Courbe principale de la page (équivalent de cubic-bezier(0.16, 1, 0.3, 1)). */
const EASE = 'expo.out';

/**
 * Découpe le texte d'un titre en mots : <span class="nx-word"><span class="nx-word-inner">mot</span></span>.
 * Les éléments enfants (ex. <em>) sont conservés : on ne remplace que les nœuds texte.
 * Renvoie les spans intérieurs à animer.
 */
export function splitWords(element: HTMLElement): HTMLElement[] {
  if (element.dataset['splitDone']) {
    return Array.from(element.querySelectorAll<HTMLElement>('.nx-word-inner'));
  }
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);

  for (const node of textNodes) {
    const parts = (node.textContent ?? '').split(/(\s+)/); // garde les espaces comme éléments séparés
    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      if (part === '') continue;
      if (/^\s+$/.test(part)) {
        fragment.appendChild(document.createTextNode(' '));
        continue;
      }
      const outer = document.createElement('span');
      outer.className = 'nx-word';
      const inner = document.createElement('span');
      inner.className = 'nx-word-inner';
      inner.textContent = part;
      outer.appendChild(inner);
      fragment.appendChild(outer);
    }
    node.replaceWith(fragment);
  }
  element.dataset['splitDone'] = 'true';
  return Array.from(element.querySelectorAll<HTMLElement>('.nx-word-inner'));
}

/** Intro du hero : sur-titre, titre mot par mot, texte, boutons, preuves (token hero-delays). */
export function playHeroIntro({ gsap }: GsapModules, root: HTMLElement): void {
  const title = root.querySelector<HTMLElement>('[data-hero-title]');
  const timeline = gsap.timeline({ defaults: { ease: EASE } });
  timeline.fromTo('[data-hero="1"]', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1 }, 0.1);
  if (title) {
    gsap.set(title, { autoAlpha: 1 });
    timeline.fromTo(
      splitWords(title),
      { yPercent: 115, rotate: 6 },
      { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.06 },
      0.2,
    );
  }
  timeline.fromTo('[data-hero="2"]', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2 }, 0.75);
  timeline.fromTo('[data-hero="3"]', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2 }, 0.95);
  timeline.fromTo('[data-hero="4"]', { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2 }, 1.15);
}

/** Toutes les animations liées au défilement. Appelée une fois le contenu (tarifs) affiché. */
export function initScrollAnimations({ gsap }: GsapModules, root: HTMLElement): void {
  const once = (trigger: Element, start = 'top 85%') => ({ trigger, start, once: true });

  root.querySelectorAll<HTMLElement>('[data-split]').forEach((heading) => {
    gsap.fromTo(
      splitWords(heading),
      { yPercent: 110, rotate: 5 },
      { yPercent: 0, rotate: 0, duration: 1.15, ease: EASE, stagger: 0.055, scrollTrigger: once(heading) },
    );
  });

  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
    gsap.fromTo(
      element,
      { y: 40, autoAlpha: 0, filter: 'blur(8px)' },
      { y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.1, ease: EASE, scrollTrigger: once(element) },
    );
  });

  root.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
    const children = Array.from(group.children);
    if (children.length === 0) return;
    gsap.fromTo(
      children,
      { y: 48, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 1, ease: EASE, stagger: 0.09, scrollTrigger: once(group) },
    );
  });

  // Compteurs : la valeur finale est déjà écrite dans le HTML (lisible sans JavaScript).
  root.querySelectorAll<HTMLElement>('[data-count]').forEach((element) => {
    const target = Number(element.dataset['count']);
    const decimals = Number(element.dataset['decimals'] ?? 0);
    const format = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const counter = { value: 0 };
    element.textContent = format.format(0);
    gsap.to(counter, {
      value: target,
      duration: 1.8,
      ease: 'power3.out',
      scrollTrigger: once(element, 'top 90%'),
      onUpdate: () => {
        element.textContent = format.format(counter.value);
      },
    });
  });

  root.querySelectorAll<HTMLElement>('[data-bar]').forEach((bar) => {
    gsap.from(bar, { scaleX: 0, transformOrigin: 'left center', duration: 1.4, ease: EASE, scrollTrigger: once(bar, 'top 92%') });
  });

  root.querySelectorAll<HTMLElement>('[data-draw]').forEach((line) => {
    // Trait horizontal (desktop) ou vertical (mobile) : on agrandit dans le sens de sa longueur.
    const vertical = line.offsetHeight > line.offsetWidth;
    gsap.fromTo(
      line,
      vertical ? { scaleY: 0 } : { scaleX: 0 },
      {
        ...(vertical ? { scaleY: 1 } : { scaleX: 1 }),
        transformOrigin: vertical ? 'center top' : 'left center',
        ease: 'none',
        scrollTrigger: { trigger: line.parentElement ?? line, start: 'top 75%', end: 'bottom 45%', scrub: 0.6 },
      },
    );
  });

  root.querySelectorAll<HTMLElement>('[data-parallax]').forEach((element) => {
    gsap.to(element, {
      y: Number(element.dataset['parallax']),
      ease: 'none',
      scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/** Ce que la scène 3D expose au défilement (implémenté par HeroSceneComponent). */
export interface ScrollDrivenScene {
  setHeroProgress(progress: number): void;
  setActive(active: boolean): void;
}

/** Point de bascule : écran large = épinglage + canvas fixe ; sinon version simplifiée. */
export const DESKTOP_QUERY = '(min-width: 901px)';

/**
 * Animation 3D pilotée par le défilement (GSAP ScrollTrigger + scrub).
 * gsap.matchMedia() crée des animations différentes selon la largeur d'écran et les annule
 * automatiquement quand la condition change (redimensionnement) ou quand on appelle revert().
 *
 * Ordinateur : le hero est ÉPINGLÉ (pin) pendant 1,5 hauteur d'écran ; pendant ce défilement, la caméra
 * plonge dans la scène (progression 0 → 1) et le contenu du hero remonte en s'effaçant.
 * Mobile : pas d'épinglage ; légère plongée pendant que le hero quitte l'écran.
 * Dans les deux cas, la scène se termine à l'arrivée de la section des niveaux (voir endSceneAtLevels).
 *
 * scrub: 1 → la progression suit la barre de défilement avec 1 s de retard élastique (pas de saccade).
 */
export function setupSceneScroll(
  modules: GsapModules,
  root: HTMLElement,
  hero: HTMLElement,
  scene: ScrollDrivenScene,
): gsap.MatchMedia {
  const { gsap } = modules;
  const mm = gsap.matchMedia();

  mm.add(DESKTOP_QUERY, () => {
    const proxy = { progress: 0 };
    const content = hero.querySelector('[data-hero-content]');
    const extras = hero.querySelectorAll('[data-hero-extra]');

    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: '+=150%', // 1,5 hauteur d'écran de défilement pendant l'épinglage
        pin: true,
        scrub: 1,
        anticipatePin: 1,
      },
    });
    // Progression de la plongée sur toute la durée de l'épinglage.
    timeline.to(proxy, { progress: 1, duration: 1, onUpdate: () => scene.setHeroProgress(proxy.progress) }, 0);
    // Badge « live » et indicateur de défilement disparaissent tout de suite.
    timeline.to(extras, { autoAlpha: 0, duration: 0.12 }, 0);
    // Titre et boutons remontent et s'effacent progressivement.
    if (content) {
      timeline.to(content, { y: -160, autoAlpha: 0, ease: 'power1.out', duration: 0.35 }, 0);
    }

    endSceneAtLevels(modules, root, scene);
    // Nettoyage spécifique (passage en mobile) : la scène revient au début de la plongée.
    return () => scene.setHeroProgress(0);
  });

  mm.add(`not all and ${DESKTOP_QUERY}`, () => {
    const proxy = { progress: 0 };
    gsap.to(proxy, {
      progress: 1,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1 },
      // Plongée plus courte : on reste près de la vue d'ensemble.
      onUpdate: () => scene.setHeroProgress(proxy.progress * 0.45),
    });
    endSceneAtLevels(modules, root, scene);
  });

  return mm;
}

/**
 * Fin de la scène 3D à l'arrivée de la section des niveaux (#parcours) :
 *  1. fondu de l'opacité du canvas, lié au défilement (scrub 0,6 s : environ 0,6 à 1 s selon la vitesse) ;
 *  2. une fois le fondu terminé (onEnter), la boucle de rendu est mise en pause : plus aucun calcul ;
 *  3. en remontant (onLeaveBack), la boucle reprend là où elle était, puis le canvas réapparaît en fondu.
 * Sous la section des niveaux, on voit donc le fond normal du site (couleur, grain, lueurs des sections).
 */
function endSceneAtLevels({ gsap, ScrollTrigger }: GsapModules, root: HTMLElement, scene: ScrollDrivenScene): void {
  const levels = root.querySelector<HTMLElement>('#parcours');
  const canvasHost = root.querySelector<HTMLElement>('app-hero-scene');
  if (!levels || !canvasHost) return;

  // Fondu : de « le haut de la section entre par le bas de l'écran » à « il atteint 55 % de l'écran ».
  gsap.fromTo(
    canvasHost,
    { autoAlpha: 1 },
    {
      autoAlpha: 0, // opacité 0 puis visibility: hidden (le canvas ne compte plus pour l'affichage)
      ease: 'none',
      scrollTrigger: { trigger: levels, start: 'top bottom', end: 'top 55%', scrub: 0.6 },
    },
  );

  // Pause un peu après la fin du fondu, reprise dès qu'on remonte au-dessus.
  ScrollTrigger.create({
    trigger: levels,
    start: 'top 45%',
    onEnter: () => scene.setActive(false),
    onLeaveBack: () => scene.setActive(true),
  });
}
