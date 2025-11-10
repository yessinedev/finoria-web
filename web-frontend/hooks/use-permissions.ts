import { useAuthWithHydration } from '@/hooks/use-auth-hydration';
import { useMemo } from 'react';

/**
 * Hook to check user permissions
 */
export function usePermissions() {
  const { user } = useAuthWithHydration();

  const permissions = useMemo(() => {
    return new Set(user?.permissions || []);
  }, [user?.permissions]);

  const hasPermission = (permissionName: string): boolean => {
    if (!user) return false;
    // Owner role has all permissions
    if (user.role === 'owner') return true;
    return permissions.has(permissionName);
  };

  const hasAnyPermission = (permissionNames: string[]): boolean => {
    if (!user) return false;
    if (user.role === 'owner') return true;
    return permissionNames.some(name => permissions.has(name));
  };

  const hasAllPermissions = (permissionNames: string[]): boolean => {
    if (!user) return false;
    if (user.role === 'owner') return true;
    return permissionNames.every(name => permissions.has(name));
  };

  const hasRole = (roleName: string): boolean => {
    if (!user) return false;
    // Check legacy role field
    if (user.role === roleName) return true;
    // Check roles array
    return user.roles?.some(r => r.name === roleName) || false;
  };

  const hasAnyRole = (roleNames: string[]): boolean => {
    if (!user) return false;
    if (roleNames.includes(user.role)) return true;
    return user.roles?.some(r => roleNames.includes(r.name)) || false;
  };

  return {
    permissions: Array.from(permissions),
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    hasAnyRole,
    isOwner: user?.role === 'owner',
    isAdmin: hasRole('Admin') || hasRole('admin'),
  };
}

