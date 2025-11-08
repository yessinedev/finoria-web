"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  FileText,
  AlertCircle,
  CalendarIcon,
  Building2,
  ShoppingCart,
  Package,
  Plus,
  X,
  Save,
  Percent,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { db } from "@/lib/database";
import type { Client, Product, Sale } from "@/types/types";
import { FormField } from "@/components/common/FormField";
import { EntitySelect } from "@/components/common/EntitySelect";
import { FinancialSummaryCard } from "@/components/common/FinancialSummaryCard";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface UnifiedPurchaseOrderGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  onPurchaseOrderGenerated: () => void;
  availableSales: Sale[];
}

export default function UnifiedPurchaseOrderGenerator({
  isOpen,
  onClose,
  onPurchaseOrderGenerated,
  availableSales,
}: UnifiedPurchaseOrderGeneratorProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"from-sale" | "new-sale">(
    "from-sale"
  );
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [selectedClientForSale, setSelectedClientForSale] =
    useState<Client | null>(null);
  const [clientSales, setClientSales] = useState<Sale[]>([]);
  const [formData, setFormData] = useState({
    deliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Default 7 days from now
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [lineItems, setLineItems] = useState<any[]>([]);
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemDiscount, setNewItemDiscount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [companySettings, setCompanySettings] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [clientsResult, productsResult, settingsResult] =
        await Promise.all([
          db.clients.getAll(),
          db.products.getAll(),
          db.settings.get(),
        ]);

      if (clientsResult.success) setClients(clientsResult.data || []);
      if (productsResult.success) setProducts(productsResult.data || []);

      if (settingsResult.success && settingsResult.data) {
        setCompanySettings(settingsResult.data);
      }
    } catch (error) {
      setError("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  const handleClientSelection = (clientId: string) => {
    const client = clients.find((c) => c.id.toString() === clientId);
    setSelectedClient(client || null);
    setError(null);
  };

  const handleClientForSaleSelection = (clientId: string) => {
    const client = clients.find((c) => c.id.toString() === clientId);
    setSelectedClientForSale(client || null);
    setSelectedSale(null);
    setError(null);

    if (client) {
      const filteredSales = availableSales.filter(
        (s) => s.clientId === client.id
      );
      setClientSales(filteredSales);
    } else {
      setClientSales([]);
    }
  };

  const handleSaleSelection = (saleId: string) => {
    const sale = clientSales.find((s) => s.id.toString() === saleId);
    setSelectedSale(sale || null);
    setError(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "DNT",
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(amount);
  };

  const validateForm = () => {
    try {
      if (activeTab === "from-sale") {
        if (!selectedSale) {
          setError("Veuillez sélectionner une vente");
          return false;
        }
      } else if (activeTab === "new-sale") {
        if (!selectedClient) {
          setError("Veuillez sélectionner un client");
          return false;
        }
        if (lineItems.length === 0) {
          setError("Veuillez ajouter au moins un article");
          return false;
        }
      }

      setFormErrors({});
      return true;
    } catch (error) {
      return false;
    }
  };

  const addLineItem = () => {
    if (!selectedProduct) return;

    const product = products.find((p) => p.id === selectedProduct);
    if (!product) return;

    const discountAmount =
      (product.sellingPriceHT * newItemQuantity * newItemDiscount) / 100;
    const total = product.sellingPriceHT * newItemQuantity - discountAmount;

    const item = {
      id: Date.now(),
      productId: product.id,
      productName: product.name,
      description: product.description,
      quantity: newItemQuantity,
      unitPrice: product.sellingPriceHT,
      discount: newItemDiscount,
      totalPrice: total,
      fodecApplicable: product.fodecApplicable || false,
    };

    setLineItems([...lineItems, item]);
    setSelectedProduct(null);
    setNewItemQuantity(1);
    setNewItemDiscount(0);
  };

  const removeLineItem = (id: number) => {
    setLineItems(lineItems.filter((item) => item.id !== id));
  };

  const updateLineItem = (
    id: number,
    field: string,
    value: string | number
  ) => {
    setLineItems(
      lineItems.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (
            field === "quantity" ||
            field === "unitPrice" ||
            field === "discount"
          ) {
            const discountAmount =
              (updated.unitPrice * updated.quantity * updated.discount) / 100;
            updated.totalPrice =
              updated.unitPrice * updated.quantity - discountAmount;
          }
          return updated;
        }
        return item;
      })
    );
  };

  // Calculate totals for new sale
  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const totalDiscount = lineItems.reduce(
    (sum, item) => sum + (item.unitPrice * item.quantity * item.discount) / 100,
    0
  );
  const discountedSubtotal = subtotal - totalDiscount;

  // Calculate FODEC per line item only for FODEC-eligible products
  const fodecTax = companySettings?.fodecRate || 0;
  const fodecAmount = lineItems.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    if (product && product.fodecApplicable) {
      const itemTotal =
        item.unitPrice * item.quantity -
        (item.unitPrice * item.quantity * item.discount) / 100;
      return sum + (itemTotal * fodecTax) / 100;
    }
    return sum;
  }, 0);

  // Calculate tax (TVA) on (discounted subtotal + FODEC)
  const taxAmount = lineItems.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    const itemTvaRate =
      product && "tvaRate" in product ? (product.tvaRate as number) : 0;
    const itemTotal =
      item.unitPrice * item.quantity -
      (item.unitPrice * item.quantity * item.discount) / 100;
    let itemFodec = 0;
    if (product && product.fodecApplicable) {
      itemFodec = (itemTotal * fodecTax) / 100;
    }
    return sum + ((itemTotal + itemFodec) * itemTvaRate) / 100;
  }, 0);

  // TTC (final total) is HT + FODEC + TVA
  const finalTotal = discountedSubtotal + fodecAmount + taxAmount;

  const handleGeneratePurchaseOrder = async () => {
    if (!validateForm()) {
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      if (activeTab === "from-sale") {
        // Classic purchase order generation from existing sale
        if (!selectedSale) return;

        const result = await db.purchaseOrders.generateFromSale(
          selectedSale.id,
          formData.deliveryDate.toISOString()
        );
        if (result.success || result) {
          onPurchaseOrderGenerated();
          onClose();
          resetForm();
          toast({
            title: "Succès",
            description: "Bon de commande créé avec succès",
          });
        } else {
          setError("Erreur lors de la génération du bon de commande");
          toast({
            title: "Erreur",
            description: "Erreur lors de la génération du bon de commande",
            variant: "destructive",
          });
        }
      } else if (activeTab === "new-sale") {
        // Enhanced purchase order generation - create new sale and then purchase order
        const saleData = {
          clientId: selectedClient!.id,
          items: lineItems,
          totalAmount: finalTotal, // TTC amount
          taxAmount: taxAmount,
          discountAmount: 0,
          fodecAmount: fodecAmount,
          saleDate: new Date().toISOString(),
        };

        const saleResult = await db.sales.create(saleData);
        if (!saleResult.success) {
          throw new Error(
            saleResult.error || "Erreur lors de la création de la vente"
          );
        }

        // Create stock movement for each sold product
        for (const item of saleData.items) {
          try {
            await db.stockMovements.create({
              productId: item.productId,
              productName: item.productName,
              quantity: item.quantity,
              movementType: "OUT",
              sourceType: "sale",
              sourceId: saleResult.data.id,
              reference: `SALE-${saleResult.data.id}`,
              reason: "Produit vendu",
            });
          } catch (stockError) {
            console.error(
              `Failed to create stock movement for product ${item.productId}:`,
              stockError
            );
          }
        }

        // Generate purchase order from the newly created sale
        const purchaseOrderResult =
          await db.purchaseOrders.generateFromSale(
            saleResult.data.id,
            formData.deliveryDate.toISOString()
          );

        if (!purchaseOrderResult || !purchaseOrderResult.success || !purchaseOrderResult.data) {
          throw new Error(
            "Erreur lors de la génération du bon de commande"
          );
        }

        toast({
          title: "Succès",
          description: "Vente et bon de commande créés avec succès",
        });

        // Reset form and close
        resetForm();
        onPurchaseOrderGenerated();
        onClose();
      }
    } catch (error: any) {
      setError(error.message || "Erreur inattendue lors de la génération");
      toast({
        title: "Erreur",
        description:
          error.message || "Erreur inattendue lors de la génération",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setSelectedClient(null);
    setSelectedSale(null);
    setSelectedClientForSale(null);
    setClientSales([]);
    setLineItems([]);
    setFormData({
      deliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    setActiveTab("from-sale");
    setFormErrors({});
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          resetForm();
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Générateur de bon de commande
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-auto">
          <div className="flex flex-col gap-2 p-1">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Workflow Selection Tabs */}
            <div className="flex border-b">
              <button
                className={`py-2 px-4 font-medium text-sm ${
                  activeTab === "from-sale"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground"
                }`}
                onClick={() => setActiveTab("from-sale")}
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Depuis une vente
                </div>
              </button>
              <button
                className={`py-2 px-4 font-medium text-sm ${
                  activeTab === "new-sale"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground"
                }`}
                onClick={() => setActiveTab("new-sale")}
              >
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Nouvelle vente
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
              {/* Left Column - Client/Sale Selection and Configuration */}
              <div className="lg:col-span-1 flex flex-col gap-2">
                {activeTab === "from-sale" ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Sélection client & vente *
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <EntitySelect
                        label="Sélectionner un client *"
                        id="clientForSale"
                        value={selectedClientForSale?.id?.toString() || ""}
                        onChange={handleClientForSaleSelection}
                        options={clients}
                        getOptionLabel={(client) =>
                          `${client.name} (${client.company})`
                        }
                        getOptionValue={(client) => client.id.toString()}
                        required
                      />

                      {selectedClientForSale && (
                        <EntitySelect
                          label="Vente à utiliser *"
                          id="sale"
                          value={selectedSale?.id?.toString() || ""}
                          onChange={handleSaleSelection}
                          options={clientSales}
                          getOptionLabel={(sale) =>
                            `${new Date(sale.saleDate).toLocaleDateString(
                              "fr-FR"
                            )} - ${formatCurrency(sale.totalAmount)}`
                          }
                          getOptionValue={(sale) => sale.id.toString()}
                          required
                        />
                      )}

                      {selectedSale && (
                        <Card className="border-primary/20 bg-primary/5">
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-primary" />
                              <span className="font-medium">
                                Détails de la vente
                              </span>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div>
                                <p className="text-muted-foreground">Client:</p>
                                <p className="font-medium">
                                  {selectedSale.clientName}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">
                                  Date de vente:
                                </p>
                                <p className="font-medium">
                                  {new Date(
                                    selectedSale.saleDate
                                  ).toLocaleDateString("fr-FR")}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">
                                  Montant TTC:
                                </p>
                                <p className="font-medium text-primary">
                                  {formatCurrency(selectedSale.totalAmount)}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="h-5 w-5" />
                        Informations client
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <EntitySelect
                        label="Sélectionner un client *"
                        id="client"
                        value={selectedClient?.id?.toString() || ""}
                        onChange={handleClientSelection}
                        options={clients}
                        getOptionLabel={(client) =>
                          `${client.name} (${client.company})`
                        }
                        getOptionValue={(client) => client.id.toString()}
                        required
                      />

                      {selectedClient && (
                        <Card className="border-primary/20 bg-primary/5">
                          <CardContent className="space-y-2 pt-4">
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div>
                                <p className="text-muted-foreground">Nom:</p>
                                <p className="font-medium">
                                  {selectedClient.name}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">
                                  Entreprise:
                                </p>
                                <p className="font-medium">
                                  {selectedClient.company}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CalendarIcon className="h-5 w-5" />
                      Date de livraison
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !formData.deliveryDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.deliveryDate ? (
                            format(formData.deliveryDate, "PPP", { locale: fr })
                          ) : (
                            <span>Sélectionner une date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.deliveryDate}
                          onSelect={(date) =>
                            date &&
                            setFormData({ ...formData, deliveryDate: date })
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Workflow Specific Content */}
              <div className="lg:col-span-2 flex flex-col gap-2">
                {activeTab === "from-sale" ? (
                  selectedSale && (
                    <FinancialSummaryCard
                      subtotal={selectedSale.totalAmount - selectedSale.taxAmount - (selectedSale.fodecAmount || 0)}
                      tax={selectedSale.taxAmount}
                      total={selectedSale.totalAmount}
                      currency="DNT"
                    />
                  )
                ) : (
                  <Card className="flex-1 flex flex-col">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5" />
                        Création de vente
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col">
                      <div className="grid grid-cols-12 gap-2 items-end mb-4">
                        <div className="col-span-5">
                          <EntitySelect
                            label="Produit"
                            id="product"
                            value={selectedProduct?.toString() || ""}
                            onChange={(value) =>
                              setSelectedProduct(Number(value) || null)
                            }
                            options={products.filter((p) => p.isActive)}
                            getOptionLabel={(product) =>
                              `${product.name} (${
                                product.sellingPriceHT
                                  ? product.sellingPriceHT.toFixed(3)
                                  : "N/A"
                              } DNT)`
                            }
                            getOptionValue={(product) =>
                              product.id.toString()
                            }
                            placeholder="Sélectionner un produit"
                          />
                        </div>
                        <div className="col-span-2">
                          <Label htmlFor="quantity">Quantité</Label>
                          <input
                            id="quantity"
                            type="number"
                            min="1"
                            value={newItemQuantity === 0 ? "" : newItemQuantity}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNewItemQuantity(val === "" ? 1 : Number.parseInt(val) || 1);
                            }}
                            onFocus={(e) => e.target.select()}
                            placeholder="1"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>
                        <div className="col-span-2">
                          <Label htmlFor="discount">Remise (%)</Label>
                          <input
                            id="discount"
                            type="number"
                            min="0"
                            max="100"
                            value={newItemDiscount === 0 ? "" : newItemDiscount}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNewItemDiscount(val === "" ? 0 : Number.parseFloat(val) || 0);
                            }}
                            onFocus={(e) => e.target.select()}
                            placeholder="0"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Prix unitaire</Label>
                          <div className="flex h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm">
                            {selectedProduct
                              ? (() => {
                                  const product = products.find(
                                    (p) => p.id === selectedProduct
                                  );
                                  return product
                                    ? `${
                                        product.sellingPriceHT
                                          ? product.sellingPriceHT.toFixed(3)
                                          : "N/A"
                                      } DNT`
                                    : "0.000 DNT";
                                })()
                              : "0.000 DNT"}
                          </div>
                        </div>
                        <div className="col-span-1">
                          <Button
                            onClick={addLineItem}
                            className="w-full"
                            disabled={!selectedProduct}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Line Items Table */}
                      {lineItems.length > 0 && (
                        <div className="flex-1 overflow-auto mb-4">
                          <table className="w-full">
                            <thead className="bg-muted">
                              <tr>
                                <th className="text-left p-2">Article</th>
                                <th className="text-right p-2 w-20">Qté</th>
                                <th className="text-right p-2 w-24">
                                  Prix unit.
                                </th>
                                <th className="text-right p-2 w-28">
                                  Remise %
                                </th>
                                <th className="text-right p-2 w-32">Total</th>
                                <th className="text-right p-2 w-16"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {lineItems.map((item) => (
                                <tr key={item.id} className="border-t">
                                  <td className="p-2">
                                    <div>
                                      <div className="font-medium">
                                        {item.productName}
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        {item.description}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-2 text-right">
                                    <input
                                      type="number"
                                      min="1"
                                      value={item.quantity === 0 ? "" : item.quantity}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateLineItem(
                                          item.id,
                                          "quantity",
                                          val === "" ? 1 : Number.parseInt(val) || 1
                                        );
                                      }}
                                      onFocus={(e) => e.target.select()}
                                      className="w-20 md:w-24 text-right border rounded px-2 py-1 min-w-[80px]"
                                    />
                                  </td>
                                  <td className="p-2 text-right">
                                    <input
                                      type="number"
                                      min="0"
                                      value={item.unitPrice === 0 ? "" : item.unitPrice}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateLineItem(
                                          item.id,
                                          "unitPrice",
                                          val === "" ? 0 : Number.parseFloat(val) || 0
                                        );
                                      }}
                                      onFocus={(e) => e.target.select()}
                                      className="w-24 md:w-28 text-right border rounded px-2 py-1 min-w-[100px]"
                                    />
                                  </td>
                                  <td className="p-2 text-right">
                                    <input
                                      type="number"
                                      min="0"
                                      max="100"
                                      value={item.discount === 0 ? "" : item.discount}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateLineItem(
                                          item.id,
                                          "discount",
                                          val === "" ? 0 : Number.parseFloat(val) || 0
                                        );
                                      }}
                                      onFocus={(e) => e.target.select()}
                                      className="w-20 md:w-24 text-right border rounded px-2 py-1 min-w-[80px]"
                                    />
                                  </td>
                                  <td className="p-2 text-right font-medium">
                                    {item.totalPrice.toFixed(3)} DNT
                                  </td>
                                  <td className="p-2 text-right">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => removeLineItem(item.id)}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Financial Summary */}
                      <div className="border-t pt-4 mt-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Sous-total:</span>
                            <span>{subtotal.toFixed(3)} DNT</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>TVA (par article):</span>
                            <span>{taxAmount.toFixed(3)} DNT</span>
                          </div>
                          {fodecTax > 0 && (
                            <div className="flex justify-between text-sm">
                              <span>FODEC ({fodecTax}%):</span>
                              <span>{fodecAmount.toFixed(3)} DNT</span>
                            </div>
                          )}
                          <div className="border-t pt-2">
                            <div className="flex justify-between font-semibold">
                              <span>Total TTC:</span>
                              <span>{finalTotal.toFixed(3)} DNT</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex-shrink-0 border-t pt-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <Button variant="outline" onClick={onClose} disabled={isGenerating}>
              <X className="h-4 w-4 mr-2" />
              Annuler
            </Button>

            <Button
              onClick={handleGeneratePurchaseOrder}
              disabled={
                isGenerating ||
                (activeTab === "from-sale"
                  ? !selectedSale
                  : !selectedClient || lineItems.length === 0)
              }
            >
              <Save className="h-4 w-4 mr-2" />
              {isGenerating
                ? "Génération..."
                : "Générer le bon de commande"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

