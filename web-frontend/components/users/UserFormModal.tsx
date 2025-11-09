import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/FormField";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { User } from "@/lib/api/users.service";
import type { Role } from "@/lib/api/roles.service";
import { rolesService } from "@/lib/api/roles.service";
import { z } from "zod";

const userSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").optional().or(z.literal("")),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  roleId: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

interface UserFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (formData: any, editingUser: User | null) => Promise<void>;
  editingUser: User | null;
  saving: boolean;
  error: string | null;
  formData: any;
  setFormData: (data: any) => void;
  onReset: () => void;
}

export default function UserFormModal({
  open,
  onOpenChange,
  onSubmit,
  editingUser,
  saving,
  error,
  formData,
  setFormData,
  onReset,
}: UserFormModalProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [roles, setRoles] = useState<Role[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  useEffect(() => {
    if (open) {
      loadRoles();
    }
  }, [open]);

  const loadRoles = async () => {
    setLoadingRoles(true);
    try {
      const allRoles = await rolesService.getAllRoles();
      setRoles(allRoles);
    } catch (error) {
      console.error("Error loading roles:", error);
    } finally {
      setLoadingRoles(false);
    }
  };

  const validateForm = () => {
    try {
      // For update, password is optional
      const schema = editingUser
        ? userSchema.extend({
            password: z.string().min(8).optional().or(z.literal("")),
          })
        : userSchema;
      schema.parse(formData);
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
      // Remove password from formData if it's empty (for updates)
      const submitData = { ...formData };
      if (editingUser && !submitData.password) {
        delete submitData.password;
      }
      onSubmit(submitData, editingUser);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{editingUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</DialogTitle>
        </DialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Email"
            id="userEmail"
            value={formData.email}
            onChange={(e) => handleFieldChange("email", e.target.value)}
            type="email"
            required
            error={errors.email}
          />
          <FormField
            label={editingUser ? "Nouveau mot de passe (laisser vide pour ne pas modifier)" : "Mot de passe"}
            id="userPassword"
            value={formData.password || ""}
            onChange={(e) => handleFieldChange("password", e.target.value)}
            type="password"
            required={!editingUser}
            error={errors.password}
          />
          <FormField
            label="Prénom"
            id="userFirstName"
            value={formData.firstName || ""}
            onChange={(e) => handleFieldChange("firstName", e.target.value)}
            error={errors.firstName}
          />
          <FormField
            label="Nom"
            id="userLastName"
            value={formData.lastName || ""}
            onChange={(e) => handleFieldChange("lastName", e.target.value)}
            error={errors.lastName}
          />
          <div className="space-y-2">
            <Label htmlFor="userRole">Rôle</Label>
            <Select
              value={formData.roleId?.toString() || "none"}
              onValueChange={(value) => handleFieldChange("roleId", value === "none" ? undefined : parseInt(value))}
              disabled={loadingRoles}
            >
              <SelectTrigger id="userRole">
                <SelectValue placeholder="Sélectionner un rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Aucun rôle</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id.toString()}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.roleId && <p className="text-sm text-destructive">{errors.roleId}</p>}
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="userIsActive"
              checked={formData.isActive !== undefined ? formData.isActive : true}
              onCheckedChange={(checked) => handleFieldChange("isActive", checked)}
            />
            <Label htmlFor="userIsActive">Actif</Label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onReset} disabled={saving}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement..." : editingUser ? "Modifier" : "Créer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

