import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../auth/auth.service';
import { AuthRequest } from '../types/auth';
import { RolesService } from '../services/roles.service';

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const payload = AuthService.verifyToken(token);
    (req as AuthRequest).user = payload;
    (req as AuthRequest).organizationId = payload.organizationId;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// Legacy role-based check (for backward compatibility)
export const requireRole = (...roles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check legacy role field first
    if (roles.includes(authReq.user.role)) {
      return next();
    }

    // Check if user has a role with matching name
    try {
      const userRoles = await RolesService.getUserRoles(
        authReq.user.userId,
        authReq.user.organizationId
      );
      const hasRole = userRoles.some(r => roles.includes(r.name));
      
      if (!hasRole) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
      
      next();
    } catch (error) {
      console.error('Error checking user roles:', error);
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
  };
};

// Permission-based check (preferred)
export const requirePermission = (permissionName: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    try {
      const hasPermission = await RolesService.userHasPermission(
        authReq.user.userId,
        authReq.user.organizationId,
        permissionName
      );

      if (!hasPermission) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    } catch (error) {
      console.error('Error checking permission:', error);
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
  };
};

// Check multiple permissions (user needs at least one)
export const requireAnyPermission = (...permissionNames: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    try {
      const permissions = await RolesService.getUserPermissions(
        authReq.user.userId,
        authReq.user.organizationId
      );
      const userPermissionNames = permissions.map(p => p.name);
      
      const hasAnyPermission = permissionNames.some(name => 
        userPermissionNames.includes(name)
      );

      if (!hasAnyPermission) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    } catch (error) {
      console.error('Error checking permissions:', error);
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
  };
};

