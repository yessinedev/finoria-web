"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EntitySelect } from "@/components/common/EntitySelect";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  FileText,
  Download,
  Printer,
  Loader2,
  AlertCircle,
  CalendarIcon,
} from "lucide-react";
import { db } from "@/lib/database";
import type { Client } from "@/types/types";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { pdf } from "@react-pdf/renderer";
import { ClientStatementPDFDocument } from "./client-statement-pdf";

interface StatementEntry {
  type: 'opening_balance' | 'invoice' | 'delivery_receipt' | 'payment';
  date: string;
  label: string;
  dueDate: string | null;
  debit: number;
  credit: number;
  balance: number;
  reference: string | null;
}

interface ClientStatement {
  client: {
    id: number;
    code: string;
    name: string;
    company: string | null;
  };
  period: {
    startDate: string;
    endDate: string;
  };
  openingBalance: number;
  entries: StatementEntry[];
  totals: {
    debit: number;
    credit: number;
    balance: number;
  };
}

export default function ClientStatement() {
  const { toast } = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [statement, setStatement] = useState<ClientStatement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    loadClients();
    loadCompanySettings();
  }, []);

  const loadCompanySettings = async () => {
    try {
      const result = await db.settings.get();
      if (result.success && result.data) {
        setCompanySettings(result.data);
      }
    } catch (error: any) {
      console.error("Error loading company settings:", error);
    }
  };

  const loadClients = async () => {
    try {
      const result = await db.clients.getAll();
      if (result.success) {
        setClients(result.data || []);
      }
    } catch (error: any) {
      console.error("Error loading clients:", error);
    }
  };

  const handleGenerate = async () => {
    if (!selectedClientId) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un client",
        variant: "destructive",
      });
      return;
    }

    if (!startDate || !endDate) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner les dates de début et de fin",
        variant: "destructive",
      });
      return;
    }

    if (startDate > endDate) {
      toast({
        title: "Erreur",
        description: "La date de début doit être antérieure à la date de fin",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await db.payments.clientPayments.getStatement({
        clientId: Number(selectedClientId),
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      if (result.success && result.data) {
        setStatement(result.data);
      } else {
        throw new Error(result.error || "Erreur lors de la génération du relevé");
      }
    } catch (error: any) {
      setError(error.message || "Erreur lors de la génération du relevé");
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la génération du relevé",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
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

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy", { locale: fr });
    } catch {
      return dateString;
    }
  };

  const handleExportPDF = async () => {
    if (!statement) return;
    
    setIsGeneratingPDF(true);
    try {
      // Ensure company settings are loaded
      let currentCompanySettings = companySettings;
      if (!currentCompanySettings) {
        const result = await db.settings.get();
        if (result.success && result.data) {
          currentCompanySettings = result.data;
          setCompanySettings(result.data);
        }
      }

      const blob = await pdf(
        <ClientStatementPDFDocument
          statement={statement}
          companySettings={currentCompanySettings}
        />
      ).toBlob();
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `releve-client-${statement.client.code}-${formatDate(statement.period.startDate)}-${formatDate(statement.period.endDate)}.pdf`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);

      toast({
        title: "Succès",
        description: "PDF généré avec succès",
      });
    } catch (error: any) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la génération du PDF",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = async () => {
    if (!statement) return;
    
    setIsPrinting(true);
    try {
      // Ensure company settings are loaded
      let currentCompanySettings = companySettings;
      if (!currentCompanySettings) {
        const result = await db.settings.get();
        if (result.success && result.data) {
          currentCompanySettings = result.data;
          setCompanySettings(result.data);
        }
      }

      const blob = await pdf(
        <ClientStatementPDFDocument
          statement={statement}
          companySettings={currentCompanySettings}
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
    } catch (error: any) {
      console.error("Error printing statement:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors de l'impression",
        variant: "destructive",
      });
    } finally {
      setIsPrinting(false);
    }
  };

  const getEntryColor = (entry: StatementEntry) => {
    if (entry.type === 'opening_balance') {
      return entry.balance < 0 ? "text-green-600" : entry.balance > 0 ? "text-red-600" : "";
    }
    if (entry.balance < 0) {
      return "text-green-600 font-medium";
    } else if (entry.balance > 0) {
      return "text-red-600 font-medium";
    }
    return "";
  };

  return (
    <div className="p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Relevé Clients</h1>
          <p className="text-muted-foreground">
            Générez un relevé de compte client avec les factures, bons de livraison et paiements
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Paramètres du relevé</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <EntitySelect
                label="Client *"
                id="client"
                value={selectedClientId}
                onChange={setSelectedClientId}
                options={clients}
                getOptionLabel={(client) =>
                  `${client.name}${client.company ? ` (${client.company})` : ""}`
                }
                getOptionValue={(client) => client.id.toString()}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Date de début *
              </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? (
                      format(startDate, "PPP", { locale: fr })
                    ) : (
                      <span>Sélectionner une date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Date de fin *
              </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? (
                      format(endDate, "PPP", { locale: fr })
                    ) : (
                      <span>Sélectionner une date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="mt-4">
            <Button onClick={handleGenerate} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Génération...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Générer le relevé
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Statement Report */}
      {statement && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Relevé Clients</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Date du {formatDate(statement.period.startDate)} au {formatDate(statement.period.endDate)}
                </p>
                <p className="text-sm font-medium mt-2">
                  Client : {statement.client.code} {statement.client.name}
                  {statement.client.company && ` - ${statement.client.company}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleExportPDF}
                  disabled={isGeneratingPDF}
                >
                  {isGeneratingPDF ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Génération...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      PDF
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handlePrint}
                  disabled={isPrinting}
                >
                  {isPrinting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Impression...
                    </>
                  ) : (
                    <>
                      <Printer className="h-4 w-4 mr-2" />
                      Imprimer
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Libellé</TableHead>
                    <TableHead>Échéance</TableHead>
                    <TableHead className="text-right">Débit</TableHead>
                    <TableHead className="text-right">Crédit</TableHead>
                    <TableHead className="text-right">Solde</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statement.entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        Aucune transaction dans cette période
                      </TableCell>
                    </TableRow>
                  ) : (
                    <>
                      {statement.entries.map((entry, index) => (
                        <TableRow key={index}>
                          <TableCell>{formatDate(entry.date)}</TableCell>
                          <TableCell>{entry.label}</TableCell>
                          <TableCell>
                            {entry.dueDate ? formatDate(entry.dueDate) : "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.debit > 0 ? formatCurrency(entry.debit) : "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.credit > 0 ? formatCurrency(entry.credit) : "-"}
                          </TableCell>
                          <TableCell className={cn("text-right font-medium", getEntryColor(entry))}>
                            {formatCurrency(entry.balance)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {/* Totals Row */}
                      <TableRow className="font-bold bg-muted">
                        <TableCell colSpan={3} className="text-right">
                          Totaux de la Période
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(statement.totals.debit)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(statement.totals.credit)}
                        </TableCell>
                        <TableCell className={cn(
                          "text-right",
                          statement.totals.balance < 0 ? "text-green-600" : statement.totals.balance > 0 ? "text-red-600" : ""
                        )}>
                          {formatCurrency(statement.totals.balance)}
                        </TableCell>
                      </TableRow>
                    </>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
