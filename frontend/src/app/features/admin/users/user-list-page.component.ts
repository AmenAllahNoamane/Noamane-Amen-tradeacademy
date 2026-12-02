import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Liste des apprenants. TODO : maquette « Admin · Apprenants » (UserService.getAll, DataTable, filtres).
@Component({
  selector: 'app-user-list-page',
  imports: [RouterLink],
  template: `
    <p class="eyebrow">Administration</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Apprenants</h1>
    <a routerLink="/admin/users/new" class="btn-primary mt-6">Nouvel apprenant</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListPageComponent {}
