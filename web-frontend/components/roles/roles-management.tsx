"use client";

import type { Role, Permission } from "@/lib/api/roles.service";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Plus, Edit, Trash2, Shield, Key, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DataTable } from "@/components/ui/data-table";
import { useDataTable } from "@/hooks/use-data-table";
import { rolesService } from "@/lib/api/roles.service";
import RoleFormModal from "@/components/roles/RoleFormModal";
import PermissionFormModal from "@/components/roles/PermissionFormModal";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { ActionsDropdown } from "@/components/common/actions-dropdown";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProtectedContent } from "@/components/common/ProtectedContent";

export default function RolesManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteRoleDialogOpen, setIsDeleteRoleDialogOpen] = useState(false);
  const [isDeletePermissionDialogOpen, setIsDeletePermissionDialogOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [permissionToDelete, setPermissionToDelete] = useState<Permission | null>(null);
  const { toast } = useToast();

  const [roleFormData, setRoleFormData] = useState({
    name: "",
    description: "",
    permissionIds: [] as number[],
  });

  const [permissionFormData, setPermissionFormData] = useState({
    name: "",
    resource: "",
    action: "",
    description: "",
  });

  // Data table configuration for roles
  const {
    data: filteredRoles,
    searchTerm: roleSearchTerm,
    setSearchTerm: setRoleSearchTerm,
    handleSort: handleRoleSort,
    handleFilter: handleRoleFilter,
    clearFilters: clearRoleFilters,
    sortConfig: roleSortConfig,
    filters: roleFilters,
  } = useDataTable(roles, { key: "name", direction: "asc" });

  // Data table configuration for permissions
  const {
    data: filteredPermissions,
    searchTerm: permissionSearchTerm,
    setSearchTerm: setPermissionSearchTerm,
    handleSort: handlePermissionSort,
    handleFilter: handlePermissionFilter,
    clearFilters: clearPermissionFilters,
    sortConfig: permissionSortConfig,
    filters: permissionFilters,
  } = useDataTable(permissions, { key: "name", direction: "asc" });

  const roleColumns = [
    {
      key: "name" as keyof Role,
      label: "Nom",
      sortable: true,
      filterable: true,
      render: (value: string, role: Role) => (
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4" />
          <div>
            <div className="font-medium">{value}</div>
            {role.description && (
              <div className="text-sm text-muted-foreground">{role.description}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "is_system" as keyof Role,
      label: "Type",
      sortable: true,
      render: (value: boolean) => (
        <Badge variant={value ? "default" : "secondary"}>
          {value ? "Système" : "Personnalisé"}
        </Badge>
      ),
    },
    {
      key: "permissions" as keyof Role,
      label: "Permissions",
      sortable: false,
      render: (value: Permission[] | undefined) => (
        <span className="text-sm text-muted-foreground">
          {value?.length || 0} permission{value && value.length > 1 ? "s" : ""}
        </span>
      ),
    },
  ];

  const permissionColumns = [
    {
      key: "name" as keyof Permission,
      label: "Nom",
      sortable: true,
      filterable: true,
      render: (value: string, permission: Permission) => (
        <div className="flex items-center gap-2">
          <Key className="h-4 w-4" />
          <div>
            <div className="font-medium">{value}</div>
            {permission.description && (
              <div className="text-sm text-muted-foreground">{permission.description}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "resource" as keyof Permission,
      label: "Ressource",
      sortable: true,
      filterable: true,
      render: (value: string) => <Badge variant="outline">{value}</Badge>,
    },
    {
      key: "action" as keyof Permission,
      label: "Action",
      sortable: true,
      filterable: true,
      render: (value: string) => <Badge variant="secondary">{value}</Badge>,
    },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesData, permissionsData] = await Promise.all([
        rolesService.getAllRoles(),
        rolesService.getAllPermissions(),
      ]);
      setRoles(rolesData);
      setPermissions(permissionsData);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Erreur lors du chargement des données");
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des rôles et permissions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRoleFormSubmit = async (formData: any, editingRole: Role | null) => {
    setSaving(true);
    setError(null);
    try {
      if (editingRole) {
        await rolesService.updateRole(editingRole.id, {
          name: formData.name,
          description: formData.description,
          permissionIds: formData.permissionIds,
        });
      } else {
        await rolesService.createRole({
          name: formData.name,
          description: formData.description,
          permissionIds: formData.permissionIds,
        });
      }
      await loadData();
      resetRoleForm();
      toast({
        title: "Succès",
        description: editingRole ? "Rôle mis à jour avec succès" : "Rôle créé avec succès",
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Erreur lors de la sauvegarde";
      setError(errorMessage);
      toast({
        title: "Erreur",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePermissionFormSubmit = async (formData: any, editingPermission: Permission | null) => {
    setSaving(true);
    setError(null);
    try {
      if (editingPermission) {
        await rolesService.updatePermission(editingPermission.id, {
          name: formData.name,
          resource: formData.resource,
          action: formData.action,
          description: formData.description,
        });
      } else {
        await rolesService.createPermission({
          name: formData.name,
          resource: formData.resource,
          action: formData.action,
          description: formData.description,
        });
      }
      await loadData();
      resetPermissionForm();
      toast({
        title: "Succès",
        description: editingPermission
          ? "Permission mise à jour avec succès"
          : "Permission créée avec succès",
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Erreur lors de la sauvegarde";
      setError(errorMessage);
      toast({
        title: "Erreur",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const resetRoleForm = () => {
    setRoleFormData({
      name: "",
      description: "",
      permissionIds: [],
    });
    setEditingRole(null);
    setIsRoleDialogOpen(false);
    setError(null);
  };

  const resetPermissionForm = () => {
    setPermissionFormData({
      name: "",
      resource: "",
      action: "",
      description: "",
    });
    setEditingPermission(null);
    setIsPermissionDialogOpen(false);
    setError(null);
  };

  const handleEditRole = async (role: Role) => {
    try {
      const roleWithPermissions = await rolesService.getRoleById(role.id);
      setEditingRole(roleWithPermissions);
      setRoleFormData({
        name: roleWithPermissions.name,
        description: roleWithPermissions.description || "",
        permissionIds: roleWithPermissions.permissions?.map((p) => p.id) || [],
      });
      setIsRoleDialogOpen(true);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des détails du rôle",
        variant: "destructive",
      });
    }
  };

  const handleEditPermission = (permission: Permission) => {
    setEditingPermission(permission);
    setPermissionFormData({
      name: permission.name,
      resource: permission.resource,
      action: permission.action,
      description: permission.description || "",
    });
    setIsPermissionDialogOpen(true);
  };

  const handleDeleteRole = (role: Role) => {
    setRoleToDelete(role);
    setIsDeleteRoleDialogOpen(true);
  };

  const handleDeletePermission = (permission: Permission) => {
    setPermissionToDelete(permission);
    setIsDeletePermissionDialogOpen(true);
  };

  const confirmDeleteRole = async () => {
    if (!roleToDelete) return;

    setDeleting(true);
    try {
      await rolesService.deleteRole(roleToDelete.id);
      await loadData();
      setIsDeleteRoleDialogOpen(false);
      setRoleToDelete(null);
      toast({
        title: "Succès",
        description: "Rôle supprimé avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors de la suppression du rôle",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeletePermission = async () => {
    if (!permissionToDelete) return;

    setDeleting(true);
    try {
      await rolesService.deletePermission(permissionToDelete.id);
      await loadData();
      setIsDeletePermissionDialogOpen(false);
      setPermissionToDelete(null);
      toast({
        title: "Succès",
        description: "Permission supprimée avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          error instanceof Error ? error.message : "Erreur lors de la suppression de la permission",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const renderRoleActions = (role: Role) => (
    <ActionsDropdown
      actions={[
        {
          label: "Modifier",
          icon: <Edit className="h-4 w-4" />,
          onClick: () => handleEditRole(role),
          disabled: role.is_system,
        },
        {
          label: "Supprimer",
          icon: <Trash2 className="h-4 w-4" />,
          onClick: () => handleDeleteRole(role),
          className: "text-red-600",
          disabled: role.is_system,
        },
      ]}
    />
  );

  const renderPermissionActions = (permission: Permission) => (
    <ActionsDropdown
      actions={[
        {
          label: "Modifier",
          icon: <Edit className="h-4 w-4" />,
          onClick: () => handleEditPermission(permission),
        },
        {
          label: "Supprimer",
          icon: <Trash2 className="h-4 w-4" />,
          onClick: () => handleDeletePermission(permission),
          className: "text-red-600",
        },
      ]}
    />
  );

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Gestion des rôles et permissions</h1>
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Gestion des rôles et permissions</h1>
        <p className="text-muted-foreground">
          Gérez les rôles et permissions de votre organisation
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="roles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="roles">Rôles</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Rôles
                  </CardTitle>
                  <CardDescription>
                    Gérez les rôles et leurs permissions ({roles.length} rôle{roles.length > 1 ? "s" : ""})
                  </CardDescription>
                </div>
                <ProtectedContent permission="roles.create">
                  <Button onClick={() => { resetRoleForm(); setIsRoleDialogOpen(true); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nouveau rôle
                  </Button>
                </ProtectedContent>
              </div>
            </CardHeader>
            <CardContent>
              <DataTable
                data={filteredRoles}
                columns={roleColumns}
                sortConfig={roleSortConfig}
                searchTerm={roleSearchTerm}
                filters={roleFilters}
                onSort={handleRoleSort}
                onSearch={setRoleSearchTerm}
                onFilter={handleRoleFilter}
                onClearFilters={clearRoleFilters}
                loading={loading}
                emptyMessage="Aucun rôle trouvé"
                actions={renderRoleActions}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Key className="h-5 w-5" />
                    Permissions
                  </CardTitle>
                  <CardDescription>
                    Gérez les permissions disponibles ({permissions.length} permission
                    {permissions.length > 1 ? "s" : ""})
                  </CardDescription>
                </div>
                <ProtectedContent permission="roles.create">
                  <Button onClick={() => { resetPermissionForm(); setIsPermissionDialogOpen(true); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nouvelle permission
                  </Button>
                </ProtectedContent>
              </div>
            </CardHeader>
            <CardContent>
              <DataTable
                data={filteredPermissions}
                columns={permissionColumns}
                sortConfig={permissionSortConfig}
                searchTerm={permissionSearchTerm}
                filters={permissionFilters}
                onSort={handlePermissionSort}
                onSearch={setPermissionSearchTerm}
                onFilter={handlePermissionFilter}
                onClearFilters={clearPermissionFilters}
                loading={loading}
                emptyMessage="Aucune permission trouvée"
                actions={renderPermissionActions}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Role Form Modal */}
      <RoleFormModal
        open={isRoleDialogOpen}
        onOpenChange={setIsRoleDialogOpen}
        onSubmit={handleRoleFormSubmit}
        editingRole={editingRole}
        saving={saving}
        error={error}
        formData={roleFormData}
        setFormData={setRoleFormData}
        onReset={resetRoleForm}
      />

      {/* Permission Form Modal */}
      <PermissionFormModal
        open={isPermissionDialogOpen}
        onOpenChange={setIsPermissionDialogOpen}
        onSubmit={handlePermissionFormSubmit}
        editingPermission={editingPermission}
        saving={saving}
        error={error}
        formData={permissionFormData}
        setFormData={setPermissionFormData}
        onReset={resetPermissionForm}
      />

      {/* Delete Role Dialog */}
      <Dialog open={isDeleteRoleDialogOpen} onOpenChange={setIsDeleteRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer le rôle</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer le rôle <strong>{roleToDelete?.name}</strong> ? Cette
              action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteRoleDialogOpen(false)} disabled={deleting}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={confirmDeleteRole} disabled={deleting}>
              {deleting ? "Suppression..." : "Supprimer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Permission Dialog */}
      <Dialog open={isDeletePermissionDialogOpen} onOpenChange={setIsDeletePermissionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer la permission</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer la permission <strong>{permissionToDelete?.name}</strong> ?
              Cette permission ne pourra pas être supprimée si elle est utilisée par un ou plusieurs rôles.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeletePermissionDialogOpen(false)}
              disabled={deleting}
            >
              Annuler
            </Button>
            <Button variant="destructive" onClick={confirmDeletePermission} disabled={deleting}>
              {deleting ? "Suppression..." : "Supprimer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

