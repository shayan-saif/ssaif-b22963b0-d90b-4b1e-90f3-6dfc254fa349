import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole, hasRole } from '@ssaif/data';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RBACGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRole = this.reflector.getAllAndOverride<UserRole>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRole) return true;

    const { user, params } = context.switchToHttp().getRequest();

    if (!hasRole(user.role, requiredRole)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const resourceOrganizationId =
      params.organizationId ?? user.organizationId;

    if (user.organizationId !== resourceOrganizationId) {
      throw new ForbiddenException('Access denied: Organization mismatch');
    }

    return true;
  }
}
