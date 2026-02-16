export enum UserRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  VIEWER = 'VIEWER',
}

export const RolePriority: Record<UserRole, number> = {
  [UserRole.OWNER]: 3,
  [UserRole.ADMIN]: 2,
  [UserRole.VIEWER]: 1,
};

export const hasRole = (
  userRole: UserRole,
  requiredRole: UserRole,
): boolean => {
  return RolePriority[userRole] >= RolePriority[requiredRole];
};

export enum TaskStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum TaskCategory {
  WORK = 'WORK',
  PERSONAL = 'PERSONAL',
}
