import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/FormField";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Role, Permission } from "@/lib/api/roles.service";
import { rolesService } from "@/lib/api/roles.service";
import { z } from "zod";

const roleSchema = z.object({
  name: z.string().min(1, "Le nom du rôle est requis"),
  description: z.string().optional(),
  permissionIds: z.array(z.number()).optional(),
});

interface RoleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (formData: any, editingRole: Role | null) => Promise<void>;
  editingRole: Role | null;
  saving: boolean;
  error: string | null;
  formData: any;
  setFormData: (data: any) => void;
  onReset: () => void;
}

export default function RoleFormModal({
  open,
  onOpenChange,
  onSubmit,
  editingRole,
  saving,
  error,
  formData,
  setFormData,
  onReset,
}: RoleFormModalProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [groupedPermissions, setGroupedPermissions] = useState<Record<string, Permission[]>>({});

  useEffect(() => {
    if (open) {
      loadPermissions();
    }
  }, [open]);

  useEffect(() => {
    // Group permissions by resource
    const grouped: Record<string, Permission[]> = {};
    permissions.forEach((perm) => {
      if (!grouped[perm.resource]) {
        grouped[perm.resource] = [];
      }
      grouped[perm.resource].push(perm);
    });
    setGroupedPermissions(grouped);
  }, [permissions]);

  const loadPermissions = async () => {
    setLoadingPermissions(true);
    try {
      const allPermissions = await rolesService.getAllPermissions();
      setPermissions(allPermissions);
    } catch (error) {
      console.error("Error loading permissions:", error);
    } finally {
      setLoadingPermissions(false);
    }
  };

  const validateForm = () => {
    try {
      roleSchema.parse(formData);
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path.length > 0) {
            newErrors[err.path[0]] = err.message;
          }
        });
        setErrors(newErrors);
        return false;
      }
      return false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData, editingRole);
    }
  };

  const handleFieldChange = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handlePermissionToggle = (permissionId: number) => {
    const currentIds = formData.permissionIds || [];
    const newIds = currentIds.includes(permissionId)
      ? currentIds.filter((id: number) => id !== permissionId)
      : [...currentIds, permissionId];
    handleFieldChange("permissionIds", newIds);
  };

  const handleSelectAll = (resource: string) => {
    const resourcePermissions = groupedPermissions[resource] || [];
    const currentIds = formData.permissionIds || [];
    const resourceIds = resourcePermissions.map((p) => p.id);
    const allSelected = resourceIds.every((id) => currentIds.includes(id));
    
    if (allSelected) {
      // Deselect all
      handleFieldChange(
        "permissionIds",
        currentIds.filter((id: number) => !resourceIds.includes(id))
      );
    } else {
      // Select all
      const newIds = [...new Set([...currentIds, ...resourceIds])];
      handleFieldChange("permissionIds", newIds);
    }
  };

  const isPermissionSelected = (permissionId: number) => {
    return (formData.permissionIds || []).includes(permissionId);
  };

  const areAllSelected = (resource: string) => {
    const resourcePermissions = groupedPermissions[resource] || [];
    if (resourcePermissions.length === 0) return false;
    const currentIds = formData.permissionIds || [];
    return resourcePermissions.every((p) => currentIds.includes(p.id));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{editingRole ? "Modifier le rôle" : "Nouveau rôle"}</DialogTitle>
        </DialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Nom du rôle"
            id="roleName"
            value={formData.name || ""}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            required
            error={errors.name}
            disabled={editingRole?.is_system}
          />
          <FormField
            label="Description"
            id="roleDescription"
            value={formData.description || ""}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            textarea
            error={errors.description}
            disabled={editingRole?.is_system}
          />

          <div className="space-y-2">
            <Label>Permissions</Label>
            <ScrollArea className="h-[400px] border rounded-md p-4">
              {loadingPermissions ? (
                <div className="text-center text-muted-foreground py-4">
                  Chargement des permissions...
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedPermissions).map(([resource, perms]) => (
                    <div key={resource} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold capitalize">
                          {resource}
                        </Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectAll(resource)}
                          className="text-xs"
                        >
                          {areAllSelected(resource) ? "Tout désélectionner" : "Tout sélectionner"}
                        </Button>
                      </div>
                      <div className="space-y-2 ml-4">
                        {perms.map((perm) => (
                          <div key={perm.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`perm-${perm.id}`}
                              checked={isPermissionSelected(perm.id)}
                              onCheckedChange={() => handlePermissionToggle(perm.id)}
                              disabled={editingRole?.is_system}
                            />
                            <label
                              htmlFor={`perm-${perm.id}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="capitalize">{perm.action}</span>
                                {perm.description && (
                                  <span className="text-xs text-muted-foreground ml-2">
                                    {perm.description}
                                  </span>
                                )}
                              </div>
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            {errors.permissionIds && (
              <p className="text-sm text-destructive">{errors.permissionIds}</p>
            )}
          </div>

          {editingRole?.is_system && (
            <Alert>
              <AlertDescription>
                Ce rôle est un rôle système et ne peut pas être modifié.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onReset} disabled={saving}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving || editingRole?.is_system}>
              {saving ? "Enregistrement..." : editingRole ? "Modifier" : "Créer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

