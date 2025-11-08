import { apiClient } from './api-client';

export interface Permission {
  id: number;
  name: string;
  resource: string;
  action: string;
  description?: string;
}

export interface Role {
  id: number;
  organization_id?: number;
  name: string;
  description?: string;
  is_system: boolean;
  permissions?: Permission[];
  created_at?: string;
  updated_at?: string;
}

export interface CreateRoleData {
  name: string;
  description?: string;
  permissionIds?: number[];
}

export interface UpdateRoleData {
  name?: string;
  description?: string;
  permissionIds?: number[];
}

export const rolesService = {
  async getAllPermissions(): Promise<Permission[]> {
    return apiClient.get<Permission[]>('/roles/permissions');
  },

  async getAllRoles(): Promise<Role[]> {
    return apiClient.get<Role[]>('/roles');
  },

  async getRoleById(id: number): Promise<Role> {
    return apiClient.get<Role>(`/roles/${id}`);
  },

  async createRole(data: CreateRoleData): Promise<Role> {
    return apiClient.post<Role>('/roles', data);
  },

  async updateRole(id: number, data: UpdateRoleData): Promise<Role> {
    return apiClient.put<Role>(`/roles/${id}`, data);
  },

  async deleteRole(id: number): Promise<void> {
    return apiClient.delete(`/roles/${id}`);
  },

  async getRolePermissions(id: number): Promise<Permission[]> {
    return apiClient.get<Permission[]>(`/roles/${id}/permissions`);
  },

  async setRolePermissions(id: number, permissionIds: number[]): Promise<Role> {
    return apiClient.put<Role>(`/roles/${id}/permissions`, { permissionIds });
  },

  async createPermission(data: {
    name: string;
    resource: string;
    action: string;
    description?: string;
  }): Promise<Permission> {
    return apiClient.post<Permission>('/roles/permissions', data);
  },

  async updatePermission(id: number, data: {
    name?: string;
    resource?: string;
    action?: string;
    description?: string;
  }): Promise<Permission> {
    return apiClient.put<Permission>(`/roles/permissions/${id}`, data);
  },

  async deletePermission(id: number): Promise<void> {
    return apiClient.delete(`/roles/permissions/${id}`);
  },
};

