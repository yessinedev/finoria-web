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
import {
  FileText,
  AlertCircle,
  Building2,
  ShoppingCart,
  Package,
  Plus,
  X,
  User,
  Car,
  Percent,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { db } from "@/lib/database";
import type { SupplierOrder, ReceptionNote, Supplier, Product } from "@/types/types";
import { EntitySelect } from "@/components/common/EntitySelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";

interface UnifiedReceptionNoteGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  onReceptionNoteGenerated: () => void;
  availableSupplierOrders: SupplierOrder[];
  initialSupplierOrder?: SupplierOrder | null;
}

export default function UnifiedReceptionNoteGenerator({
  isOpen,
  onClose,
  onReceptionNoteGenerated,
  availableSupplierOrders,
  initialSupplierOrder = null,
}: UnifiedReceptionNoteGeneratorProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"from-order" | "new-order">(
    "from-order"
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<SupplierOrder | null>(null);
  const [selectedSupplierForOrder, setSelectedSupplierForOrder] =
    useState<Supplier | null>(null);
  const [supplierOrders, setSupplierOrders] = useState<SupplierOrder[]>([]);
  const [formData, setFormData] = useState({
    driverName: "",
    vehicleRegistration: "",
    notes: "",
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [lineItems, setLineItems] = useState<any[]>([]);
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemDiscount, setNewItemDiscount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [itemQuantities, setItemQuantities] = useState<Record<number, number>>({});

  useEffect(() => {
    if (isOpen) {
      loadData();
      if (initialSupplierOrder) {
        setActiveTab("from-order");
        setSelectedSupplierForOrder(suppliers.find(s => s.id === initialSupplierOrder.supplierId) || null);
        setSelectedOrder(initialSupplierOrder);
        setSupplierOrders([initialSupplierOrder]);
        // Initialize item quantities with ordered quantities
        const initialQuantities: Record<number, number> = {};
        (initialSupplierOrder.items || []).forEach(item => {
          initialQuantities[item.id] = item.quantity;
        });
        setItemQuantities(initialQuantities);
      }
    }
  }, [isOpen, initialSupplierOrder]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [suppliersResult, productsResult] =
        await Promise.all([
          db.suppliers.getAll(),
          db.products.getAll(),
        ]);

      if (suppliersResult.success) setSuppliers(suppliersResult.data || []);
      if (productsResult.success) setProducts(productsResult.data || []);

      // Set supplier orders
      setSupplierOrders(availableSupplierOrders);

      // If initial supplier order provided, set it up
      if (initialSupplierOrder) {
        setSelectedSupplierForOrder(suppliersResult.data?.find((s: Supplier) => s.id === initialSupplierOrder.supplierId) || null);
        setSelectedOrder(initialSupplierOrder);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des données",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter orders when supplier is selected
  useEffect(() => {
    if (selectedSupplierForOrder) {
      const filtered = availableSupplierOrders.filter(order => order.supplierId === selectedSupplierForOrder.id);
      setSupplierOrders(filtered);
      setSelectedOrder(null);
    } else {
      setSupplierOrders(availableSupplierOrders);
    }
  }, [selectedSupplierForOrder, availableSupplierOrders]);

  // Initialize quantities when order is selected
  useEffect(() => {
    if (selectedOrder && selectedOrder.items) {
      const initialQuantities: Record<number, number> = {};
      selectedOrder.items.forEach(item => {
        initialQuantities[item.id] = item.quantity;
      });
      setItemQuantities(initialQuantities);
    }
  }, [selectedOrder]);

  const handleSupplierForOrderSelection = (supplierId: string) => {
    const supplier = suppliers.find((s) => s.id === Number(supplierId));
    setSelectedSupplierForOrder(supplier || null);
  };

  const handleOrderSelection = (orderId: string) => {
    const order = supplierOrders.find((o) => o.id === Number(orderId));
    setSelectedOrder(order || null);
  };

  const handleSupplierSelection = (supplierId: string) => {
    const supplier = suppliers.find((s) => s.id === Number(supplierId));
    setSelectedSupplier(supplier || null);
  };

  const addLineItem = () => {
    if (!selectedProduct) return;

    const product = products.find((p) => p.id === selectedProduct);
    if (!product) return;

    const purchasePrice = product.purchasePriceHT || 0;
    const discountAmount = (purchasePrice * newItemQuantity * newItemDiscount) / 100;
    const totalPrice = purchasePrice * newItemQuantity - discountAmount;

    const newItem = {
      id: Date.now(),
      productId: product.id,
      productName: product.name,
      quantity: newItemQuantity,
      unitPrice: purchasePrice,
      discount: newItemDiscount,
      totalPrice: totalPrice,
    };

    setLineItems([...lineItems, newItem]);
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

  const handleQuantityChange = (itemId: number, value: string) => {
    const numValue = parseInt(value) || 0;
    setItemQuantities(prev => ({
      ...prev,
      [itemId]: numValue
    }));
  };

  // Calculate totals for new supplier order
  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const totalDiscount = lineItems.reduce(
    (sum, item) => sum + (item.unitPrice * item.quantity * item.discount) / 100,
    0
  );
  const discountedSubtotal = subtotal - totalDiscount;

  // Calculate tax (TVA) per product
  const taxAmount = lineItems.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    const itemTvaRate =
      product && "tvaRate" in product ? (product.tvaRate as number) : 0;
    const itemTotal = item.unitPrice * item.quantity - (item.unitPrice * item.quantity * item.discount) / 100;
    return sum + (itemTotal * itemTvaRate) / 100;
  }, 0);

  // Total amount is subtotal + tax
  const totalAmount = discountedSubtotal + taxAmount;

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (activeTab === "from-order") {
      if (!selectedOrder) {
        errors.order = "Veuillez sélectionner une commande fournisseur";
      }
    } else if (activeTab === "new-order") {
      if (!selectedSupplier) {
        errors.supplier = "Veuillez sélectionner un fournisseur";
      }
      if (lineItems.length === 0) {
        errors.items = "Veuillez ajouter au moins un article";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleGenerateReceptionNote = async () => {
    if (!validateForm()) {
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      if (activeTab === "from-order") {
        // Classic reception note generation from existing supplier order
        if (!selectedOrder) return;

        // Reception number will be generated automatically by the backend
        // Prepare items data
        const itemsData = (selectedOrder.items || []).map(item => ({
          productId: item.productId,
          productName: item.productName,
          orderedQuantity: item.quantity,
          receivedQuantity: itemQuantities[item.id] || item.quantity,
          unitPrice: item.unitPrice
        }));
        
        const receptionNoteData = {
          supplierOrderId: selectedOrder.id,
          driverName: formData.driverName || null,
          vehicleRegistration: formData.vehicleRegistration || null,
          receptionDate: new Date().toISOString(),
          notes: formData.notes || null,
          items: itemsData
        };

        const result = await db.receptionNotes.create(receptionNoteData);
        if (result.success && result.data) {
          onReceptionNoteGenerated();
          onClose();
          resetForm();
          toast({
            title: "Succès",
            description: "Bon de réception créé avec succès",
          });
        } else {
          setError("Erreur lors de la création du bon de réception");
          toast({
            title: "Erreur",
            description: "Erreur lors de la création du bon de réception",
            variant: "destructive",
          });
        }
      } else if (activeTab === "new-order") {
        // Enhanced reception note generation - create new supplier order and then reception note
        // Order number will be generated by supplier order handler
        const orderData = {
          supplierId: selectedSupplier!.id,
          totalAmount: totalAmount,
          taxAmount: taxAmount,
          orderDate: new Date().toISOString(),
          items: lineItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            totalPrice: item.totalPrice,
          })),
        };

        const orderResult = await db.supplierOrders.create(orderData);
        if (!orderResult.success) {
          throw new Error(
            orderResult.error || "Erreur lors de la création de la commande fournisseur"
          );
        }

        // Generate reception note from the newly created order
        // Reception number will be generated automatically by the backend
        const receptionNoteData = {
          supplierOrderId: orderResult.data.id,
          driverName: formData.driverName || null,
          vehicleRegistration: formData.vehicleRegistration || null,
          receptionDate: new Date().toISOString(),
          notes: formData.notes || null,
          items: lineItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            orderedQuantity: item.quantity,
            receivedQuantity: item.quantity,
            unitPrice: item.unitPrice
          }))
        };

        const receptionNoteResult = await db.receptionNotes.create(receptionNoteData);
        
        if (!receptionNoteResult.success) {
          throw new Error(
            "Erreur lors de la création du bon de réception"
          );
        }

        toast({
          title: "Succès",
          description: "Commande fournisseur et bon de réception créés avec succès",
        });

        // Reset form and close
        resetForm();
        onReceptionNoteGenerated();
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
    setSelectedSupplier(null);
    setSelectedOrder(null);
    setSelectedSupplierForOrder(null);
    setSupplierOrders([]);
    setLineItems([]);
    setFormData({
      driverName: "",
      vehicleRegistration: "",
      notes: "",
    });
    setActiveTab("from-order");
    setFormErrors({});
    setItemQuantities({});
  };

  const formatCurrency = (amount: number | undefined | null) => {
    if (amount === undefined || amount === null || isNaN(amount)) {
      return "0.000 DNT";
    }
    return `${amount.toFixed(3)} DNT`;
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
            Générateur de bon de réception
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
                className={cn(
                  "py-2 px-4 font-medium text-sm",
                  activeTab === "from-order"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground"
                )}
                onClick={() => setActiveTab("from-order")}
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Depuis une commande fournisseur
                </div>
              </button>
              <button
                className={cn(
                  "py-2 px-4 font-medium text-sm",
                  activeTab === "new-order"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground"
                )}
                onClick={() => setActiveTab("new-order")}
              >
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Nouvelle commande fournisseur
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
              {/* Left Column - Supplier/Order Selection and Configuration */}
              <div className="lg:col-span-1 flex flex-col gap-2">
                {activeTab === "from-order" ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Sélection commande fournisseur *
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <EntitySelect
                        label="Sélectionner un fournisseur *"
                        id="supplierForOrder"
                        value={selectedSupplierForOrder?.id?.toString() || ""}
                        onChange={handleSupplierForOrderSelection}
                        options={suppliers}
                        getOptionLabel={(supplier) =>
                          `${supplier.name}${supplier.company ? ` (${supplier.company})` : ""}`
                        }
                        getOptionValue={(supplier) => supplier.id.toString()}
                        required
                      />

                      {selectedSupplierForOrder && (
                        <EntitySelect
                          label="Commande fournisseur à utiliser *"
                          id="order"
                          value={selectedOrder?.id?.toString() || ""}
                          onChange={handleOrderSelection}
                          options={supplierOrders}
                          getOptionLabel={(order) =>
                            `${order.orderNumber} - ${new Date(order.orderDate).toLocaleDateString("fr-FR")} - ${formatCurrency(order?.totalAmount)}`
                          }
                          getOptionValue={(order) => order.id.toString()}
                          required
                        />
                      )}

                      {selectedOrder && (
                        <Card className="border-primary/20 bg-primary/5">
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-primary" />
                              <span className="font-medium">
                                Détails de la commande
                              </span>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div>
                                <p className="text-muted-foreground">Fournisseur:</p>
                                <p className="font-medium">
                                  {selectedOrder.supplierName}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">
                                  Date de commande:
                                </p>
                                <p className="font-medium">
                                  {new Date(
                                    selectedOrder.orderDate
                                  ).toLocaleDateString("fr-FR")}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">
                                  Montant TTC:
                                </p>
                                <p className="font-medium text-primary">
                                  {formatCurrency(selectedOrder?.totalAmount)}
                                </p>
                              </div>
                              {selectedOrder.supplierPhone && (
                                <div>
                                  <p className="text-muted-foreground">Téléphone:</p>
                                  <p className="font-medium">
                                    {selectedOrder.supplierPhone}
                                  </p>
                                </div>
                              )}
                              {selectedOrder.supplierEmail && (
                                <div>
                                  <p className="text-muted-foreground">Email:</p>
                                  <p className="font-medium">
                                    {selectedOrder.supplierEmail}
                                  </p>
                                </div>
                              )}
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
                        Informations fournisseur
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <EntitySelect
                        label="Sélectionner un fournisseur *"
                        id="supplier"
                        value={selectedSupplier?.id?.toString() || ""}
                        onChange={handleSupplierSelection}
                        options={suppliers}
                        getOptionLabel={(supplier) =>
                          `${supplier.name}${supplier.company ? ` (${supplier.company})` : ""}`
                        }
                        getOptionValue={(supplier) => supplier.id.toString()}
                        required
                      />

                      {selectedSupplier && (
                        <Card className="border-primary/20 bg-primary/5">
                          <CardContent className="space-y-2 pt-4">
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div>
                                <p className="text-muted-foreground">Nom:</p>
                                <p className="font-medium">
                                  {selectedSupplier.name}
                                </p>
                              </div>
                              {selectedSupplier.company && (
                                <div>
                                  <p className="text-muted-foreground">Entreprise:</p>
                                  <p className="font-medium">
                                    {selectedSupplier.company}
                                  </p>
                                </div>
                              )}
                              {selectedSupplier.phone && (
                                <div>
                                  <p className="text-muted-foreground">Téléphone:</p>
                                  <p className="font-medium">
                                    {selectedSupplier.phone}
                                  </p>
                                </div>
                              )}
                              {selectedSupplier.email && (
                                <div>
                                  <p className="text-muted-foreground">Email:</p>
                                  <p className="font-medium">
                                    {selectedSupplier.email}
                                  </p>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Driver and Vehicle Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Car className="h-5 w-5" />
                      Informations de livraison
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="driverName" className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Nom du chauffeur
                      </Label>
                      <Input
                        id="driverName"
                        value={formData.driverName}
                        onChange={(e) =>
                          setFormData({ ...formData, driverName: e.target.value })
                        }
                        placeholder="Nom du chauffeur"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="vehicleRegistration" className="flex items-center gap-2">
                        <Car className="h-4 w-4" />
                        Immatriculation du véhicule
                      </Label>
                      <Input
                        id="vehicleRegistration"
                        value={formData.vehicleRegistration}
                        onChange={(e) =>
                          setFormData({ ...formData, vehicleRegistration: e.target.value })
                        }
                        placeholder="Immatriculation du véhicule"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) =>
                          setFormData({ ...formData, notes: e.target.value })
                        }
                        placeholder="Informations supplémentaires..."
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Items and Summary */}
              <div className="lg:col-span-2 flex flex-col gap-2">
                {activeTab === "from-order" ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>Articles de la commande</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {selectedOrder && selectedOrder.items && selectedOrder.items.length > 0 ? (
                        <div className="space-y-4">
                          <div className="border rounded-md overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Produit</TableHead>
                                  <TableHead className="w-24">Qté commandée</TableHead>
                                  <TableHead className="w-32">Prix d'achat</TableHead>
                                  <TableHead className="w-24">Qté reçue</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedOrder.items.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.productName}</TableCell>
                                    <TableCell>{item.quantity}</TableCell>
                                    <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                                    <TableCell>
                                      <Input
                                        type="number"
                                        min="0"
                                        value={itemQuantities[item.id] === undefined ? item.quantity : (itemQuantities[item.id] === 0 ? "" : itemQuantities[item.id])}
                                        onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        placeholder={item.quantity.toString()}
                                        className="w-20"
                                      />
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          
                          {selectedOrder.items.some(item => 
                            itemQuantities[item.id] !== undefined && 
                            itemQuantities[item.id] !== item.quantity
                          ) && (
                            <Alert>
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription>
                                Des écarts ont été détectés entre les quantités commandées et reçues.
                              </AlertDescription>
                            </Alert>
                          )}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-4">
                          Sélectionnez une commande pour voir les articles
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle>Articles de la commande</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex gap-2">
                          <EntitySelect
                            label="Produit"
                            id="product"
                            value={selectedProduct?.toString() || ""}
                            onChange={(value) => setSelectedProduct(Number(value))}
                            options={products}
                            getOptionLabel={(product) => `${product.name} - ${formatCurrency(product.purchasePriceHT || 0)}`}
                            getOptionValue={(product) => product.id.toString()}
                            className="flex-1"
                          />
                          <div className="flex gap-2">
                            <div className="w-24">
                              <Label>Qté</Label>
                              <Input
                                type="number"
                                min="1"
                                value={newItemQuantity === 0 ? "" : newItemQuantity}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setNewItemQuantity(val === "" ? 1 : Number(val) || 1);
                                }}
                                onFocus={(e) => e.target.select()}
                                placeholder="1"
                              />
                            </div>
                            <div className="w-24">
                              <Label>Remise %</Label>
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                value={newItemDiscount === 0 ? "" : newItemDiscount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setNewItemDiscount(val === "" ? 0 : Number(val) || 0);
                                }}
                                onFocus={(e) => e.target.select()}
                                placeholder="0"
                              />
                            </div>
                            <Button
                              type="button"
                              onClick={addLineItem}
                              disabled={!selectedProduct}
                              className="mt-6"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {lineItems.length > 0 && (
                          <div className="border rounded-md overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Produit</TableHead>
                                  <TableHead className="w-20">Qté</TableHead>
                                  <TableHead className="w-24">Prix unit.</TableHead>
                                  <TableHead className="w-20">Remise %</TableHead>
                                  <TableHead className="w-24">Total</TableHead>
                                  <TableHead className="w-10"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {lineItems.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell className="font-medium">
                                      {item.productName}
                                    </TableCell>
                                    <TableCell>
                                      <Input
                                        type="number"
                                        min="1"
                                        value={item.quantity === 0 ? "" : item.quantity}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          updateLineItem(
                                            item.id,
                                            "quantity",
                                            val === "" ? 1 : Number(val) || 1
                                          );
                                        }}
                                        onFocus={(e) => e.target.select()}
                                        className="w-20"
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <Input
                                        type="number"
                                        min="0"
                                        value={item.unitPrice === 0 ? "" : item.unitPrice}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          updateLineItem(
                                            item.id,
                                            "unitPrice",
                                            val === "" ? 0 : Number(val) || 0
                                          );
                                        }}
                                        onFocus={(e) => e.target.select()}
                                        placeholder="0.000"
                                        className="w-24"
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={item.discount === 0 ? "" : item.discount}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          updateLineItem(
                                            item.id,
                                            "discount",
                                            val === "" ? 0 : Number(val) || 0
                                          );
                                        }}
                                        onFocus={(e) => e.target.select()}
                                        className="w-20"
                                      />
                                    </TableCell>
                                    <TableCell>
                                      {formatCurrency(item.totalPrice)}
                                    </TableCell>
                                    <TableCell>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeLineItem(item.id)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {lineItems.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle>Résumé financier</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Sous-total HT:</span>
                            <span>{formatCurrency(discountedSubtotal)}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>TVA:</span>
                            <span>{formatCurrency(taxAmount)}</span>
                          </div>
                          <div className="flex justify-between font-semibold pt-2 border-t">
                            <span>Total TTC:</span>
                            <span className="text-primary">{formatCurrency(totalAmount)}</span>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            onClick={handleGenerateReceptionNote}
            disabled={isGenerating}
          >
            {isGenerating
              ? "Création..."
              : activeTab === "from-order"
              ? "Créer le bon de réception"
              : "Créer la commande et le bon de réception"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
