import React from "react"
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card"

interface FinancialSummaryCardProps {
  subtotal: number
  tax: number
  total: number
  rasAmount?: number
  netAmountAfterRas?: number
  dueDate?: string
  paymentTerms?: string
  currency?: string
  className?: string
}

export const FinancialSummaryCard: React.FC<FinancialSummaryCardProps> = ({
  subtotal,
  tax,
  total,
  rasAmount = 0,
  netAmountAfterRas,
  dueDate,
  paymentTerms,
  currency = "DNT",
  className = "",
}) => {
  const displayTotal = netAmountAfterRas !== undefined ? netAmountAfterRas : total;
  const hasRas = rasAmount > 0;
  
  return (
    <Card className={className + " border-green-200 bg-green-50"}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-green-800">
          Récapitulatif financier
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Sous-total HT:</span>
          <span className="font-medium">{subtotal.toFixed(3)} {currency}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">TVA:</span>
          <span className="font-medium">{tax.toFixed(3)} {currency}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total TTC:</span>
          <span className="font-medium">{total.toFixed(3)} {currency}</span>
        </div>
        {hasRas && (
          <>
            <div className="flex justify-between text-sm text-amber-700">
              <span className="text-muted-foreground">Retenue à la source (RAS):</span>
              <span className="font-medium">-{rasAmount.toFixed(3)} {currency}</span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between text-lg font-bold text-green-800">
                <span>Net à payer:</span>
                <span>{displayTotal.toFixed(3)} {currency}</span>
              </div>
            </div>
          </>
        )}
        {!hasRas && (
          <div className="border-t pt-2">
            <div className="flex justify-between text-lg font-bold text-green-800">
              <span>Total TTC:</span>
              <span>{total.toFixed(3)} {currency}</span>
            </div>
          </div>
        )}
        {(dueDate || paymentTerms) && (
          <div className="text-xs text-muted-foreground pt-2 border-t">
            {dueDate && <p>Échéance: {dueDate}</p>}
            {paymentTerms && <p>Conditions: {paymentTerms}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
