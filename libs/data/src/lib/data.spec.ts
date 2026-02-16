import { UserRole, RolePriority, hasRole } from './data';

describe('RBAC logic (libs/data)', () => {
  describe('RolePriority', () => {
    it('should rank OWNER highest', () => {
      expect(RolePriority[UserRole.OWNER]).toBe(3);
    });

    it('should rank ADMIN above VIEWER', () => {
      expect(RolePriority[UserRole.ADMIN]).toBe(2);
      expect(RolePriority[UserRole.VIEWER]).toBe(1);
    });
  });

  describe('hasRole', () => {
    it('should allow same role', () => {
      expect(hasRole(UserRole.VIEWER, UserRole.VIEWER)).toBe(true);
      expect(hasRole(UserRole.ADMIN, UserRole.ADMIN)).toBe(true);
      expect(hasRole(UserRole.OWNER, UserRole.OWNER)).toBe(true);
    });

    it('should allow higher role when lower required', () => {
      expect(hasRole(UserRole.OWNER, UserRole.VIEWER)).toBe(true);
      expect(hasRole(UserRole.OWNER, UserRole.ADMIN)).toBe(true);
      expect(hasRole(UserRole.ADMIN, UserRole.VIEWER)).toBe(true);
    });

    it('should deny lower role when higher required', () => {
      expect(hasRole(UserRole.VIEWER, UserRole.ADMIN)).toBe(false);
      expect(hasRole(UserRole.VIEWER, UserRole.OWNER)).toBe(false);
      expect(hasRole(UserRole.ADMIN, UserRole.OWNER)).toBe(false);
    });
  });
});
