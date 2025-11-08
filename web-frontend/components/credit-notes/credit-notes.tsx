"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FileText,
  Download,
  Eye,
  Plus,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Calendar,
  DollarSign,
  MoreVertical,
  Printer,
} from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { useDataTable } from "@/hooks/use-data-table";
import { db } from "@/lib/database";
import type { CreditNote, Invoice, Client } from "@/types/types";
import { PDFViewer, pdf, PDFDownloadLink, BlobProvider } from "@react-pdf/renderer";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";
import { CreditNotePDFDocument } from "@/components/credit-notes/credit-note-pdf";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ActionsDropdown } from "@/components/common/actions-dropdown";
import { SearchableEntitySelect } from "@/components/common/SearchableEntitySelect";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormField } from "@/components/common/FormField";
import { Checkbox } from "@/components/ui/checkbox";

export default function CreditNotes() {
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedCreditNote, setSelectedCreditNote] = useState<CreditNote | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const { toast } = useToast();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Form state for creating credit notes
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [reason, setReason] = useState("");
  const [creating, setCreating] = useState(false);
  
  // State for tracking selected items and their credit quantities
  const [creditItems, setCreditItems] = useState<Record<number, { 
    selected: boolean; 
    creditQuantity: number;
    creditDiscount?: number;
  }>>({});

  // DataTable logic
  const filteredCreditNotesByDate = creditNotes.filter((creditNote) => {
    if (dateFilter === "all") return true;
    const creditNoteDate = new Date(creditNote.issueDate);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - creditNoteDate.getTime()) / (1000 * 60 * 60 * 24));

    switch (dateFilter) {
      case "today":
        return daysDiff === 0;
      case "week":
        return daysDiff <= 7;
      case "month":
        return daysDiff <= 30;
      case "quarter":
        return daysDiff <= 90;
      default:
        return true;
    }
  });

  const {
    data: filteredCreditNotes,
    handleSort,
    handleFilter,
    clearFilters,
    sortConfig,
    filters,
  } = useDataTable(filteredCreditNotesByDate, { key: "issueDate", direction: "desc" });

  // Pagination calculations
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentCreditNotes = filteredCreditNotes.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredCreditNotes.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const columns = [
    {
      key: "number" as keyof CreditNote,
      label: "N° Avoir",
      sortable: true,
      filterable: true,
      render: (value: string) => (
        <div className="flex items-center gap-1">
          <FileText className="h-4 w-4" />
          <span className="font-mono font-medium text-primary">{value}</span>
        </div>
      ),
    },
    {
      key: "originalInvoiceId" as keyof CreditNote,
      label: "Facture d'origine",
      sortable: true,
      render: (value: number, creditNote: CreditNote) => (
        <span className="font-mono font-medium">FAC-{value}</span>
      ),
    },
    {
      key: "clientName" as keyof CreditNote,
      label: "Client",
      sortable: true,
      filterable: true,
      render: (value: string, creditNote: CreditNote) => (
        <div>
          <div className="font-medium">{value}</div>
          <div className="text-sm text-muted-foreground">{creditNote.clientCompany}</div>
        </div>
      ),
    },
    {
      key: "totalAmount" as keyof CreditNote,
      label: "Montant TTC",
      sortable: true,
      render: (value: number) => <span className="font-medium">{formatCurrency(value)}</span>,
    },
    {
      key: "issueDate" as keyof CreditNote,
      label: "Date d'émission",
      sortable: true,
      render: (value: string) => new Date(value).toLocaleDateString("fr-FR"),
    },
    {
      key: "status" as keyof CreditNote,
      label: "Statut",
      sortable: true,
      render: (value: string) => {
        // Default to "En attente" if status is not defined
        const status = value || "En attente";
        let statusText = "En attente";
        let statusColor = "bg-yellow-100 text-yellow-800";
        
        if (status === "Confirmée") {
          statusText = "Confirmée";
          statusColor = "bg-green-100 text-green-800";
        } else if (status === "Annulée") {
          statusText = "Annulée";
          statusColor = "bg-red-100 text-red-800";
        }
        
        return (
          <Badge className={`${statusColor} whitespace-nowrap`}>
            {statusText}
          </Badge>
        );
      },
    },
  ];

  useEffect(() => {
    loadData();
    loadCompanySettings();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [creditNotesResult, invoicesResult, clientsResult, productsResult] = await Promise.all([
        db.creditNotes.getAll(),
        db.invoices.getAll(),
        db.clients.getAll(),
        db.products.getAll()
      ]);

      if (creditNotesResult.success) {
        setCreditNotes(creditNotesResult.data || []);
      } else {
        setError(creditNotesResult.error || "Erreur lors du chargement des factures d'avoir");
      }

      if (invoicesResult.success) {
        setInvoices(invoicesResult.data || []);
      }

      if (clientsResult.success) {
        setClients(clientsResult.data || []);
      }

      if (productsResult.success) {
        setProducts(productsResult.data || []);
      }
    } catch (error) {
      setError("Erreur inattendue lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  const loadCompanySettings = async () => {
    try {
      const settingsResult = await db.settings.get();
      if (settingsResult.success && settingsResult.data) {
        setCompanySettings(settingsResult.data);
      }
    } catch (error) {
      console.error("Error loading company settings:", error);
    }
  };

  const handleViewCreditNote = async (creditNote: CreditNote) => {
    // If the credit note doesn't have items, fetch them
    if (!creditNote.items || !Array.isArray(creditNote.items)) {
      try {
        const itemsResult = await db.creditNotes.getItems(creditNote.id);
        if (itemsResult.success) {
          const updatedCreditNote = {
            ...creditNote,
            items: itemsResult.data || []
          };
          setSelectedCreditNote(updatedCreditNote);
        } else {
          // If fetching items fails, still show the credit note without items
          setSelectedCreditNote(creditNote);
        }
      } catch (error) {
        console.error("Error fetching credit note items:", error);
        // Still show the credit note without items
        setSelectedCreditNote(creditNote);
      }
    } else {
      setSelectedCreditNote(creditNote);
    }
    setIsPreviewOpen(true);
  };

  const handleDownloadCreditNote = async (creditNote: CreditNote) => {
    try {
      const blob = await pdf(
        <CreditNotePDFDocument 
          creditNote={creditNote} 
          companySettings={companySettings}
          products={products}
        />
      ).toBlob();
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `avoir-${creditNote.number}.pdf`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);
      
      toast({
        title: "Succès",
        description: "La facture d'avoir a été téléchargée avec succès",
      });
    } catch (error) {
      console.error("Error downloading credit note:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors du téléchargement de la facture d'avoir",
        variant: "destructive",
      });
    }
  };

  const handleUpdateCreditNoteStatus = async (creditNoteId: number, newStatus: string) => {
    try {
      const result = await db.creditNotes.updateStatus(creditNoteId, newStatus);
      if (result.success) {
        // Update the local state
        setCreditNotes(prevCreditNotes => 
          prevCreditNotes.map(cn => 
            cn.id === creditNoteId ? { ...cn, status: newStatus } : cn
          )
        );
        
        // If we're viewing this credit note, update that too
        if (selectedCreditNote && selectedCreditNote.id === creditNoteId) {
          setSelectedCreditNote({ ...selectedCreditNote, status: newStatus });
        }
        
        toast({
          title: "Succès",
          description: `Statut de la facture d'avoir mis à jour avec succès et stock mis à jour.`,
        });
        
        // Reload data to ensure consistency
        await loadData();
      } else {
        throw new Error(result.error || "Erreur lors de la mise à jour du statut");
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors de la mise à jour du statut",
        variant: "destructive",
      });
    }
  };

  const handleInvoiceSelect = async (invoiceId: number | null) => {
    setSelectedInvoiceId(invoiceId);
    
    if (invoiceId) {
      // Find the selected invoice
      const invoice = invoices.find(inv => inv.id === invoiceId) || null;
      setSelectedInvoice(invoice);
      
      // Initialize credit items state
      if (invoice && invoice.items) {
        const initialCreditItems: Record<number, { 
          selected: boolean; 
          creditQuantity: number;
          creditDiscount?: number;
        }> = {};
        
        invoice.items.forEach(item => {
          initialCreditItems[item.id] = {
            selected: true, // By default, select all items
            creditQuantity: item.quantity, // By default, credit full quantity
            creditDiscount: item.discount || 0 // Keep original discount
          };
        });
        
        setCreditItems(initialCreditItems);
      }
    } else {
      setSelectedInvoice(null);
      setCreditItems({});
    }
  };

  const handleCreateCreditNote = async () => {
    if (!selectedInvoiceId) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner une facture.",
        variant: "destructive",
      });
      return;
    }

    // Check if at least one item is selected
    const hasSelectedItems = Object.values(creditItems).some(item => item.selected);
    if (!hasSelectedItems) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner au moins un article à créditer.",
        variant: "destructive",
      });
      return;
    }

    setCreating(true);
    try {
      // Prepare credit note items based on selected items
      const creditNoteItems = selectedInvoice?.items
        .filter(item => creditItems[item.id]?.selected)
        .map(item => {
          const creditItem = creditItems[item.id];
          const creditQuantity = creditItem?.creditQuantity || 0;
          const creditDiscount = creditItem?.creditDiscount || item.discount || 0;
          
          // Calculate total price based on credited quantity
          const totalPrice = creditQuantity * item.unitPrice * (1 - creditDiscount / 100);
          
          return {
            productId: item.productId,
            productName: item.productName,
            quantity: creditQuantity,
            unitPrice: item.unitPrice,
            discount: creditDiscount,
            totalPrice: totalPrice
          };
        }) || [];

      // Calculate totals - amount is HT (with discount applied)
      const amount = creditNoteItems.reduce((sum, item) => sum + item.totalPrice, 0);
      
      // Calculate TVA based on product rates
      let taxAmount = 0;
      for (const item of creditNoteItems) {
        const product = products.find(p => p.id === item.productId);
        const tvaRate = (product && 'tvaRate' in product) ? product.tvaRate : 0;
        taxAmount += (item.totalPrice * tvaRate) / 100;
      }
      
      const totalAmount = amount + taxAmount;

      // Generate a unique credit note number
      // We need to get the last credit note number from the database
      // For now, we'll generate a temporary number - in a real implementation,
      // this would be done on the backend
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const timestamp = String(now.getTime()).slice(-4); // Last 4 digits of timestamp
      const creditNoteNumber = `AV-${year}${month}${day}-${timestamp}`;

      const creditNoteData = {
        originalInvoiceId: selectedInvoiceId,
        clientId: selectedInvoice?.clientId || 0,
        amount: amount,
        taxAmount: taxAmount,
        totalAmount: totalAmount,
        reason: reason.trim() || '', // Allow empty reason (empty string to satisfy NOT NULL constraint)
        status: "Confirmée", // Set status to confirmed immediately to track stock movements
        dueDate: new Date().toISOString(),
        items: creditNoteItems
      };

      const result = await db.creditNotes.create(creditNoteData);
      if (result.success) {
        await loadData(); // Refresh the list
        setIsCreating(false);
        setSelectedInvoiceId(null);
        setSelectedInvoice(null);
        setCreditItems({});
        setReason("");
        toast({
          title: "Succès",
          description: "Facture d'avoir créée avec succès et stock mis à jour.",
        });
      } else {
        throw new Error(result.error || "Erreur lors de la création de la facture d'avoir");
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors de la création de la facture d'avoir",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  // Calculate statistics
  const totalAmount = filteredCreditNotes.reduce((sum, creditNote) => sum + creditNote.totalAmount, 0);
  const confirmedAmount = 0;
  const pendingAmount = 0;

  const handlePrintCreditNote = async (creditNote: CreditNote) => {
    try {
      const blob = await pdf(
        <CreditNotePDFDocument 
          creditNote={creditNote} 
          companySettings={companySettings}
          products={products}
        />
      ).toBlob();
      
      const url = URL.createObjectURL(blob);
      const printWindow = window.open(url);
      if (printWindow) {
        printWindow.addEventListener('load', () => {
          printWindow.print();
        });
      }
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      console.error("Error printing credit note:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors de l'impression de la facture d'avoir",
        variant: "destructive",
      });
    }
  };

  const renderActions = (creditNote: CreditNote) => (
    <ActionsDropdown
      actions={[
        {
          label: "Voir",
          icon: <Eye className="h-4 w-4" />,
          onClick: () => handleViewCreditNote(creditNote),
        },
        {
          label: "Télécharger PDF",
          icon: <Download className="h-4 w-4" />,
          onClick: () => handleDownloadCreditNote(creditNote),
        },
        {
          label: "Imprimer",
          icon: <Printer className="h-4 w-4" />,
          onClick: () => handlePrintCreditNote(creditNote),
        },
        ...(creditNote.status !== "Confirmée" ? [
          {
            label: "Confirmer",
            icon: <CheckCircle className="h-4 w-4" />,
            onClick: () => handleUpdateCreditNoteStatus(creditNote.id, "Confirmée"),
          }
        ] : []),
        ...(creditNote.status !== "Annulée" && creditNote.status !== "Confirmée" ? [
          {
            label: "Annuler",
            icon: <XCircle className="h-4 w-4" />,
            onClick: () => handleUpdateCreditNoteStatus(creditNote.id, "Annulée"),
          }
        ] : []),
      ]}
    />
  );

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Gestion des factures d'avoir</h1>
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col gap-2">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Gestion des factures d'avoir</h1>
          <p className="text-muted-foreground">
            Consultez et gérez toutes vos factures d'avoir ({creditNotes.length} facture{creditNotes.length > 1 ? "s" : ""})
          </p>
        </div>

        <Button onClick={() => setIsCreating(true)} className="w-fit">
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle facture d'avoir
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total des avoirs</p>
                <p className="text-2xl font-bold text-blue-900">{formatCurrency(totalAmount)}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Montant confirmé</p>
                <p className="text-2xl font-bold text-green-900">{formatCurrency(confirmedAmount)}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-600 font-medium">En attente</p>
                <p className="text-2xl font-bold text-orange-900">{formatCurrency(pendingAmount)}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="dateFilter">Filtrer par période</Label>
              <select
                id="dateFilter"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Toutes les périodes</option>
                <option value="today">Aujourd'hui</option>
                <option value="week">Cette semaine</option>
                <option value="month">Ce mois</option>
                <option value="quarter">Ce trimestre</option>
              </select>
            </div>

            {dateFilter !== "all" && (
              <Button
                variant="outline"
                onClick={() => {
                  setDateFilter("all");
                  clearFilters();
                }}
              >
                Réinitialiser
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Credit Notes Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Liste des factures d'avoir ({filteredCreditNotes.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={currentCreditNotes}
            columns={columns}
            sortConfig={sortConfig}
            searchTerm={searchTerm}
            filters={filters}
            onSort={handleSort}
            onSearch={setSearchTerm}
            onFilter={handleFilter}
            onClearFilters={clearFilters}
            loading={loading}
            emptyMessage="Aucune facture d'avoir trouvée"
            actions={renderActions}
          />
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Affichage de {indexOfFirstItem + 1} à {Math.min(indexOfLastItem, filteredCreditNotes.length)} sur {filteredCreditNotes.length} factures d'avoir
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

      {/* Create Credit Note Modal */}
      <Dialog open={isCreating} onOpenChange={(open) => {
        setIsCreating(open);
        if (!open) {
          setSelectedClientId(null);
          setSelectedInvoiceId(null);
          setSelectedInvoice(null);
          setCreditItems({});
          setReason("");
        }
      }}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Créer une facture d'avoir
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-auto space-y-4 py-4">
            {/* Step 1: Search and Select Client */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Sélectionner le client *</CardTitle>
              </CardHeader>
              <CardContent>
                <SearchableEntitySelect
                  label="Client"
                  id="client"
                  value={selectedClientId?.toString() || ""}
                  onChange={(value) => {
                    const clientId = value ? Number(value) : null;
                    setSelectedClientId(clientId);
                    setSelectedInvoiceId(null);
                    setSelectedInvoice(null);
                    setCreditItems({});
                  }}
                  options={clients}
                  getOptionLabel={(client) =>
                    `${client.name}${client.company ? ` (${client.company})` : ''}`
                  }
                  getOptionValue={(client) => client.id.toString()}
                  placeholder="Rechercher un client..."
                  required
                />
              </CardContent>
            </Card>

            {/* Step 2: Search and Select Invoice (only show if client is selected) */}
            {selectedClientId && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Sélectionner la facture d'origine *</CardTitle>
                </CardHeader>
                <CardContent>
                  <SearchableEntitySelect
                    label="Facture"
                    id="invoice"
                    value={selectedInvoiceId?.toString() || ""}
                    onChange={(value) => handleInvoiceSelect(value ? Number(value) : null)}
                    options={invoices.filter(inv => inv.clientId === selectedClientId)}
                    getOptionLabel={inv => `#${inv.number} - ${formatCurrency(inv.totalAmount)} - ${new Date(inv.issueDate).toLocaleDateString('fr-FR')}`}
                    getOptionValue={inv => inv.id.toString()}
                    placeholder="Rechercher une facture..."
                    required
                  />
                </CardContent>
              </Card>
            )}

            {/* Step 3: Items/lines selection */}
            {selectedInvoice && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Sélectionner les articles et quantités à remettre en avoir</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={Object.values(creditItems).length > 0 && Object.values(creditItems).every(item => item.selected)}
                            onCheckedChange={(checked) => {
                              const newCreditItems = {...creditItems};
                              Object.keys(newCreditItems).forEach(key => {
                                newCreditItems[Number(key)].selected = !!checked;
                              });
                              setCreditItems(newCreditItems);
                            }}
                          />
                        </TableHead>
                        <TableHead>Produit</TableHead>
                        <TableHead className="text-right">Quantité facturée</TableHead>
                        <TableHead className="text-right">Quantité à créditer</TableHead>
                        <TableHead className="text-right">Prix unitaire</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedInvoice.items.map((item) => {
                        const creditItem = creditItems[item.id] || { selected: false, creditQuantity: 0 };
                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              <Checkbox
                                checked={creditItem.selected}
                                onCheckedChange={(checked) => {
                                  setCreditItems({
                                    ...creditItems,
                                    [item.id]: {
                                      ...creditItem,
                                      selected: !!checked
                                    }
                                  });
                                }}
                              />
                            </TableCell>
                            <TableCell className="font-medium">{item.productName}</TableCell>
                            <TableCell className="text-right">{item.quantity}</TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="0"
                                max={item.quantity}
                                value={creditItem.creditQuantity === 0 ? "" : creditItem.creditQuantity}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const newQuantity = val === "" ? 0 : Math.min(Math.max(0, Number(val) || 0), item.quantity);
                                  setCreditItems({
                                    ...creditItems,
                                    [item.id]: {
                                      ...creditItem,
                                      creditQuantity: newQuantity
                                    }
                                  });
                                }}
                                onFocus={(e) => e.target.select()}
                                className="w-24 text-right ml-auto"
                                disabled={!creditItem.selected}
                                placeholder="0"
                              />
                            </TableCell>
                            <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(creditItem.selected ? (creditItem.creditQuantity * item.unitPrice) : 0)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Step 4: Reason for credit note */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Motif (facultatif)</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  label="Raison de la facture d'avoir"
                  id="reason"
                  textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Entrez le motif de la facture d'avoir..."
                />
              </CardContent>
            </Card>
          </div>

          {/* Footer buttons */}
          <DialogFooter className="gap-2 pt-6 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setIsCreating(false);
                setSelectedClientId(null);
                setSelectedInvoiceId(null);
                setSelectedInvoice(null);
                setCreditItems({});
                setReason("");
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleCreateCreditNote}
              disabled={creating || !selectedClientId || !selectedInvoiceId}
            >
              {creating ? "Création en cours..." : "Créer la facture d'avoir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credit Note Preview Modal */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Aperçu de la facture d'avoir
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            {selectedCreditNote && (
              <div className="h-full border rounded-lg overflow-hidden">
                <PDFViewer className="w-full h-full min-h-[500px]" showToolbar={false}>
                  <CreditNotePDFDocument 
                    creditNote={selectedCreditNote} 
                    companySettings={companySettings}
                    products={products}
                  />
                </PDFViewer>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            {selectedCreditNote && (
              <>
                <PDFDownloadLink
                  document={
                    <CreditNotePDFDocument 
                      creditNote={selectedCreditNote} 
                      companySettings={companySettings}
                      products={products}
                    />
                  }
                  fileName={`avoir-${selectedCreditNote.number}.pdf`}
                >
                  {({ loading }) => (
                    <Button variant="outline" disabled={loading}>
                      <Download className="h-4 w-4 mr-2" />
                      {loading ? "Préparation..." : "Télécharger"}
                    </Button>
                  )}
                </PDFDownloadLink>
                <BlobProvider
                  document={
                    <CreditNotePDFDocument 
                      creditNote={selectedCreditNote} 
                      companySettings={companySettings}
                      products={products}
                    />
                  }
                >
                  {({ url, loading }) => (
                    <Button
                      disabled={loading || !url}
                      onClick={() => {
                        if (url) {
                          const printWindow = window.open(url);
                          if (printWindow) {
                            printWindow.addEventListener('load', () => {
                              printWindow.print();
                            });
                          }
                        }
                      }}
                    >
                      <Printer className="h-4 w-4 mr-2" />
                      {loading ? "Préparation..." : "Imprimer"}
                    </Button>
                  )}
                </BlobProvider>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}