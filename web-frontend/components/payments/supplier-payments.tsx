"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CreditCard,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  FileText,
} from "lucide-react";
import { db } from "@/lib/database";
import type { SupplierPayment, SupplierInvoice, Supplier } from "@/types/types";
import PaymentDialog from "./PaymentDialog";
import { ActionsDropdown } from "@/components/common/actions-dropdown";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SupplierStatement from "./supplier-statement";

export default function SupplierPayments() {
  const { toast } = useToast();
  const [payments, setPayments] = useState<SupplierPayment[]>([]);
  const [invoices, setInvoices] = useState<SupplierInvoice[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<SupplierPayment | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<SupplierInvoice | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPayments, setTotalPayments] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    loadData(pageNumber); // Reload data when page changes
  };

  useEffect(() => {
    loadData(1); // Load first page on mount

    const unsubscribe = db.subscribe((table, action) => {
      if (["supplier_payments", "supplier_invoices"].includes(table)) {
        loadData(currentPage);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadData = async (page: number = currentPage) => {
    setLoading(true);
    setError(null);

    try {
      const [paymentsResult, invoicesResult, suppliersResult] = await Promise.all([
        db.payments.supplierPayments.getAll({ page, limit: itemsPerPage }),
        db.supplierInvoices.getAll(),
        db.suppliers.getAll(),
      ]);

      if (paymentsResult.success) {
        setPayments(paymentsResult.data || []);
        setTotalPayments(paymentsResult.total || 0);
        setTotalPages(paymentsResult.totalPages || 1);
      }
      if (invoicesResult.success) {
        setInvoices(invoicesResult.data || []);
      }
      if (suppliersResult.success) {
        setSuppliers(suppliersResult.data || []);
      }
    } catch (error: any) {
      setError(error.message || "Erreur lors du chargement des données");
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des données",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddPayment = (invoice?: SupplierInvoice) => {
    setSelectedPayment(null);
    setSelectedInvoice(invoice || null);
    setIsDialogOpen(true);
  };

  const handleEditPayment = (payment: SupplierPayment) => {
    setSelectedPayment(payment);
    setSelectedInvoice(null);
    setIsDialogOpen(true);
  };

  const handleDeletePayment = async (payment: SupplierPayment) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ce paiement de ${payment.amount} DNT ?`)) {
      return;
    }

    try {
      const result = await db.payments.supplierPayments.delete(payment.id);
      if (result.success) {
        toast({
          title: "Succès",
          description: "Paiement supprimé avec succès",
        });
        loadData(currentPage);
      } else {
        throw new Error(result.error || "Erreur lors de la suppression");
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la suppression du paiement",
        variant: "destructive",
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "DNT",
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(amount);
  };

  const formatPaymentMethod = (method?: string) => {
    const methods: Record<string, string> = {
      comptant: "Comptant",
      cheque: "Chèque",
      virement: "Virement",
      traite: "Traite",
      carte: "Carte",
      autre: "Autre",
    };
    return method ? methods[method] || method : "-";
  };

  const getPaymentMethodBadge = (method?: string) => {
    const variants: Record<string, "default" | "secondary" | "outline"> = {
      comptant: "default",
      cheque: "secondary",
      virement: "outline",
      traite: "secondary",
      carte: "outline",
      autre: "outline",
    };
    return variants[method || ""] || "outline";
  };

  // Calculate statistics - we need to load all payments for stats or calculate from backend
  // For now, we'll calculate from current page payments only (or load all for stats separately)
  // Note: For accurate statistics, you might want to add a separate stats endpoint
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Paiements fournisseurs</h1>
          <p className="text-muted-foreground">
            Gérez tous les paiements effectués à vos fournisseurs
          </p>
        </div>
      </div>

      <Tabs defaultValue="payments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="payments" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Paiements
          </TabsTrigger>
          <TabsTrigger value="statement" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Relevé Fournisseurs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="space-y-4">
          <div className="flex items-center justify-end">
            <Button onClick={() => handleAddPayment()}>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter un paiement
            </Button>
          </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total des paiements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalPaid)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalPayments} paiement{totalPayments > 1 ? "s" : ""}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Paiements ce mois
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                payments
                  .filter((p) => {
                    const paymentDate = new Date(p.paymentDate);
                    const now = new Date();
                    return (
                      paymentDate.getMonth() === now.getMonth() &&
                      paymentDate.getFullYear() === now.getFullYear()
                    );
                  })
                  .reduce((sum, p) => sum + p.amount, 0)
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Moyenne par paiement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                payments.length > 0 ? totalPaid / payments.length : 0
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Liste des paiements ({totalPayments})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {totalPayments === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Aucun paiement enregistré
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Fournisseur</TableHead>
                    <TableHead>Facture</TableHead>
                    <TableHead>Montant</TableHead>
                    <TableHead>Méthode</TableHead>
                    <TableHead>Référence</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>
                        {new Date(payment.paymentDate).toLocaleDateString("fr-FR")}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {payment.supplierName || "N/A"}
                          </div>
                          {payment.supplierCompany && (
                            <div className="text-sm text-muted-foreground">
                              {payment.supplierCompany}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {payment.invoiceNumber ? (
                          <Badge variant="outline">{payment.invoiceNumber}</Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{formatCurrency(payment.amount)}</span>
                          {payment.rasAmount && payment.rasAmount > 0 && (
                            <span className="text-xs text-muted-foreground">
                              RAS: {formatCurrency(payment.rasAmount)}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getPaymentMethodBadge(payment.paymentMethod)}>
                          {formatPaymentMethod(payment.paymentMethod)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {payment.reference ? (
                          <span className="text-sm font-mono">{payment.reference}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <ActionsDropdown
                          actions={[
                            {
                              label: "Modifier",
                              icon: <Edit className="h-4 w-4" />,
                              onClick: () => handleEditPayment(payment),
                            },
                            {
                              label: "Supprimer",
                              icon: <Trash2 className="h-4 w-4" />,
                              onClick: () => handleDeletePayment(payment),
                              className: "text-red-600",
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Affichage de {indexOfFirstItem + 1} à {Math.min(indexOfLastItem, totalPayments)} sur {totalPayments} paiements
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => paginate(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-sm font-medium">
                      Page {currentPage} sur {totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => paginate(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

          {/* Payment Dialog */}
          <PaymentDialog
            isOpen={isDialogOpen}
            onClose={() => {
              setIsDialogOpen(false);
              setSelectedPayment(null);
              setSelectedInvoice(null);
            }}
            onSuccess={() => {
              loadData(currentPage);
              setIsDialogOpen(false);
              setSelectedPayment(null);
              setSelectedInvoice(null);
            }}
            payment={selectedPayment}
            invoice={selectedInvoice}
            type="supplier"
            suppliers={suppliers}
            supplierInvoices={invoices}
          />
        </TabsContent>

        <TabsContent value="statement" className="space-y-4">
          <SupplierStatement />
        </TabsContent>
      </Tabs>
    </div>
  );
}

