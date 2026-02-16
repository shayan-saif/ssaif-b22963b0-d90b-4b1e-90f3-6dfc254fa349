import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RBACGuard } from './rbac.guard';
import { UserRole } from '@ssaif/data';

describe('RBACGuard', () => {
  let guard: RBACGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RBACGuard(reflector);
  });

  const createMockContext = (
    role: UserRole,
    organizationId: string,
    paramOrganizationId?: string,
  ): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { role, organizationId },
          params: { organizationId: paramOrganizationId },
        }),
      }),
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
    } as unknown as ExecutionContext;
  };

  it('should allow access when no role is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const context = createMockContext(UserRole.VIEWER, 'org-1');
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow OWNER when VIEWER role is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(UserRole.VIEWER);
    const context = createMockContext(UserRole.OWNER, 'org-1');
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow ADMIN when VIEWER role is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(UserRole.VIEWER);
    const context = createMockContext(UserRole.ADMIN, 'org-1');
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow ADMIN when ADMIN role is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(UserRole.ADMIN);
    const context = createMockContext(UserRole.ADMIN, 'org-1');
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should deny VIEWER when ADMIN role is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(UserRole.ADMIN);
    const context = createMockContext(UserRole.VIEWER, 'org-1');
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should deny ADMIN when OWNER role is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(UserRole.OWNER);
    const context = createMockContext(UserRole.ADMIN, 'org-1');
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should deny access for organization mismatch', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(UserRole.VIEWER);
    const context = createMockContext(UserRole.ADMIN, 'org-1', 'org-2');
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
