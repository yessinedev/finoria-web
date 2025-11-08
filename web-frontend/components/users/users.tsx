"use client";

import type { User } from "@/lib/api/users.service";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Edit, Trash2, User as UserIcon, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DataTable } from "@/components/ui/data-table";
import { useDataTable } from "@/hooks/use-data-table";
import { usersService } from "@/lib/api/users.service";
import UserFormModal from "@/components/users/UserFormModal";
import UserDeleteDialog from "@/components/users/UserDeleteDialog";
import { useToast } from "@/hooks/use-toast";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ActionsDropdown } from "@/components/common/actions-dropdown";
import { Badge as BadgeComponent } from "@/components/ui/badge";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const { toast } = useToast();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    roleId: undefined as number | undefined,
    isActive: true,
  });

  // Data table configuration
  const {
    data: filteredUsers,
    searchTerm,
    setSearchTerm,
    handleSort,
    handleFilter,
    clearFilters,
    sortConfig,
    filters,
  } = useDataTable(users, { key: "email", direction: "asc" });

  // Pagination calculations
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const columns = [
    {
      key: "email" as keyof User,
      label: "Email",
      sortable: true,
      filterable: true,
      render: (value: string, user: User) => (
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4" />
          <div>
            <div className="font-medium">{value}</div>
            {(user.first_name || user.last_name) && (
              <div className="text-sm text-muted-foreground">
                {[user.first_name, user.last_name].filter(Boolean).join(" ")}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "assigned_role" as keyof User,
      label: "Rôle",
      sortable: false,
      render: (value: User["assigned_role"]) => {
        if (value) {
          return <BadgeComponent variant="secondary">{value.name}</BadgeComponent>;
        }
        return <span className="text-muted-foreground">Aucun rôle</span>;
      },
    },
    {
      key: "is_active" as keyof User,
      label: "Statut",
      sortable: true,
      render: (value: boolean) => (
        <BadgeComponent variant={value ? "default" : "secondary"}>
          {value ? "Actif" : "Inactif"}
        </BadgeComponent>
      ),
    },
    {
      key: "created_at" as keyof User,
      label: "Date de création",
      sortable: true,
      render: (value: string) => new Date(value).toLocaleDateString("fr-FR"),
    },
  ];

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const allUsers = await usersService.getAllUsers();
      setUsers(allUsers);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Erreur lors du chargement des utilisateurs");
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des utilisateurs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUserFormSubmit = async (formData: any, editingUser: User | null) => {
    setSaving(true);
    setError(null);
    try {
      if (editingUser) {
        // Update user
        const updateData: any = {
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName,
          isActive: formData.isActive,
        };
        await usersService.updateUser(editingUser.id, updateData);
        
        // Update role if changed
        if (formData.roleId !== undefined && formData.roleId !== editingUser.assigned_role?.id) {
          if (formData.roleId) {
            await usersService.setUserRole(editingUser.id, formData.roleId);
          }
          // Note: Currently, the API doesn't support removing a role (setting to no role)
          // If roleId is null/undefined and user has a role, we skip role update
        }
      } else {
        // Create user
        const createData: any = {
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          isActive: formData.isActive,
        };
        if (formData.roleId) {
          createData.roleId = formData.roleId;
        }
        await usersService.createUser(createData);
      }
      await loadUsers();
      resetForm();
      toast({
        title: "Succès",
        description: editingUser ? "Utilisateur mis à jour avec succès" : "Utilisateur créé avec succès",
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

  const resetForm = () => {
    setFormData({
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      roleId: undefined,
      isActive: true,
    });
    setEditingUser(null);
    setIsDialogOpen(false);
    setError(null);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      password: "", // Don't populate password
      firstName: user.first_name || "",
      lastName: user.last_name || "",
      roleId: user.assigned_role?.id,
      isActive: user.is_active,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (user: User) => {
    setUserToDelete(user);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;

    setDeleting(true);
    try {
      await usersService.deleteUser(userToDelete.id);
      await loadUsers();
      setIsDeleteDialogOpen(false);
      setUserToDelete(null);
      toast({
        title: "Succès",
        description: "Utilisateur supprimé avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors de la suppression de l'utilisateur",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const renderActions = (user: User) => (
    <ActionsDropdown
      actions={[
        {
          label: "Modifier",
          icon: <Edit className="h-4 w-4" />,
          onClick: () => handleEdit(user),
        },
        {
          label: "Supprimer",
          icon: <Trash2 className="h-4 w-4" />,
          onClick: () => handleDelete(user),
          className: "text-red-600",
        },
      ]}
    />
  );

  if (loading && !isDialogOpen) {
    return (
      <div className="p-6 flex flex-col gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Gestion des utilisateurs</h1>
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Gestion des utilisateurs</h1>
          <p className="text-muted-foreground">
            Gérez les utilisateurs de votre organisation ({users.length} utilisateur
            {users.length > 1 ? "s" : ""})
          </p>
        </div>
        <Button onClick={() => { resetForm(); setIsDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvel utilisateur
        </Button>
        <UserFormModal
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onSubmit={handleUserFormSubmit}
          editingUser={editingUser}
          saving={saving}
          error={error}
          formData={formData}
          setFormData={setFormData}
          onReset={resetForm}
        />
      </div>
      {error && !isDialogOpen && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="h-5 w-5" />
            Liste des utilisateurs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={currentUsers}
            columns={columns}
            sortConfig={sortConfig}
            searchTerm={searchTerm}
            filters={filters}
            onSort={handleSort}
            onSearch={setSearchTerm}
            onFilter={handleFilter}
            onClearFilters={clearFilters}
            loading={loading}
            emptyMessage="Aucun utilisateur trouvé"
            actions={renderActions}
          />
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Affichage de {indexOfFirstItem + 1} à {Math.min(indexOfLastItem, filteredUsers.length)} sur {filteredUsers.length} utilisateurs
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => paginate(currentPage - 1)}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => paginate(page)}
                        isActive={currentPage === page}
                        className="cursor-pointer"
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => paginate(currentPage + 1)}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Delete Confirmation Dialog */}
      <UserDeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        user={userToDelete}
        onConfirm={confirmDelete}
        deleting={deleting}
      />
    </div>
  );
}

