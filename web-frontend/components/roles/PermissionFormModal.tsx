import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/FormField";
import type { Permission } from "@/lib/api/roles.service";
import { z } from "zod";

const permissionSchema = z.object({
  name: z.string().min(1, "Le nom de la permission est requis"),
  resource: z.string().min(1, "La ressource est requise"),
  action: z.string().min(1, "L'action est requise"),
  description: z.string().optional(),
});

interface PermissionFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (formData: any, editingPermission: Permission | null) => Promise<void>;
  editingPermission: Permission | null;
  saving: boolean;
  error: string | null;
  formData: any;
  setFormData: (data: any) => void;
  onReset: () => void;
}

export default function PermissionFormModal({
  open,
  onOpenChange,
  onSubmit,
  editingPermission,
  saving,
  error,
  formData,
  setFormData,
  onReset,
}: PermissionFormModalProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    try {
      permissionSchema.parse(formData);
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
      onSubmit(formData, editingPermission);
    }
  };

  const handleFieldChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    // Auto-generate name if not editing
    if (!editingPermission && (field === "resource" || field === "action")) {
      const resource = field === "resource" ? value : formData.resource || "";
      const action = field === "action" ? value : formData.action || "";
      if (resource && action) {
        setFormData((prev: any) => ({
          ...prev,
          [field]: value,
          name: `${resource}.${action}`,
        }));
      } else {
        setFormData((prev: any) => ({ ...prev, [field]: value }));
      }
    } else {
      setFormData((prev: any) => ({ ...prev, [field]: value }));
    }
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {editingPermission ? "Modifier la permission" : "Nouvelle permission"}
          </DialogTitle>
        </DialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Ressource"
            id="permissionResource"
            value={formData.resource || ""}
            onChange={(e) => handleFieldChange("resource", e.target.value)}
            required
            error={errors.resource}
            placeholder="Ex: clients, products, invoices"
          />
          <FormField
            label="Action"
            id="permissionAction"
            value={formData.action || ""}
            onChange={(e) => handleFieldChange("action", e.target.value)}
            required
            error={errors.action}
            placeholder="Ex: create, read, update, delete"
          />
          <FormField
            label="Nom"
            id="permissionName"
            value={formData.name || ""}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            required
            error={errors.name}
            placeholder="Ex: clients.create"
            disabled={!editingPermission}
          />
          <FormField
            label="Description"
            id="permissionDescription"
            value={formData.description || ""}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            textarea
            error={errors.description}
            placeholder="Description de la permission"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onReset} disabled={saving}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement..." : editingPermission ? "Modifier" : "Créer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

