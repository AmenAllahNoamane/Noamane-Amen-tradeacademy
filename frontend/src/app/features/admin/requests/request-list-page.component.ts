import { ChangeDetectionStrategy, Component } from '@angular/core';

// Demandes d'inscription. TODO : maquette « Admin · Demandes » (ContactRequestService, statusLabel).
@Component({
  selector: 'app-request-list-page',
  template: `
    <p class="eyebrow">Administration</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Demandes d'inscription</h1>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestListPageComponent {}
