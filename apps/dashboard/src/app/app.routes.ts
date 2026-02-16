import { Route } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { ownerOrAdminGuard } from './core/guards/role.guard';

export const appRoutes: Route[] = [
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: 'audit-log',
    loadComponent: () => import('./features/audit/audit').then(m => m.AuditComponent),
    canActivate: [authGuard, ownerOrAdminGuard]
  },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then(m => m.LoginComponent),
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];
