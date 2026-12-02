import { ChangeDetectionStrategy, Component } from '@angular/core';

// Niveaux et tarifs. TODO : LevelService.getAll / update, LevelPricingCard.
@Component({
  selector: 'app-level-list-page',
  template: `
    <p class="eyebrow">Administration</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Niveaux et tarifs</h1>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelListPageComponent {}
