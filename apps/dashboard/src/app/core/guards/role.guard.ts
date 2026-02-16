import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

const ALLOWED_ROLES = ['OWNER', 'ADMIN'];

export const ownerOrAdminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = localStorage.getItem('token');

  if (!token) {
    return router.parseUrl('/login');
  }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const role = payload?.role as string;
    if (ALLOWED_ROLES.includes(role)) {
      return true;
    }
  } catch {
    // invalid token
  }

  return router.parseUrl('/dashboard');
};
