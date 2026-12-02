import { ChangeDetectionStrategy, Component } from '@angular/core';

// Tableau de bord admin. TODO : maquette « Admin · Tableau de bord » (StatsService, StatCard).
@Component({
  selector: 'app-admin-dashboard-page',
  template: `
    <p class="eyebrow">Administration</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Tableau de bord</h1>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardPageComponent {}
