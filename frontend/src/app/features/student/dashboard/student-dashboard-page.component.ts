import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AuthStore } from '../../../core/stores/auth.store';

// Tableau de bord apprenant. TODO : maquette « Apprenant · Tableau de bord » (progression, reprise).
@Component({
  selector: 'app-student-dashboard-page',
  template: `
    <p class="eyebrow">Espace apprenant</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Tableau de bord</h1>
    @if (authStore.user(); as user) {
      <p class="mt-3 text-text-muted">
        Bonjour {{ user.firstName }} — niveau accessible : {{ authStore.accessibleLevel() }}.
      </p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentDashboardPageComponent {
  protected readonly authStore = inject(AuthStore);
}
