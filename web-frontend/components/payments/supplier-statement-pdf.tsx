import React from "react";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
} from "@react-pdf/renderer";
import { formatCurrency } from "@/lib/utils";

const styles = StyleSheet.create({
  page: {
    fontSize: 11,
    padding: 32,
    backgroundColor: '#fff',
    color: '#222',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#e0e7ff',
    paddingBottom: 8,
  },
  companyNameBox: {
    backgroundColor: '#eef2ff',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    minWidth: 120,
    justifyContent: 'center',
  },
  companyNameText: {
    fontSize: 16,
    color: '#6366f1',
    fontWeight: 700,
    textAlign: 'center',
  },
  title: {
    fontSize: 24,
    color: '#6366f1',
    fontWeight: 700,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  supplierInfo: {
    marginTop: 12,
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    border: '1px solid #e5e7eb',
  },
  supplierText: {
    fontSize: 12,
    marginBottom: 4,
  },
  table: {
    width: 'auto',
    marginTop: 8,
    marginBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    alignItems: 'center',
    minHeight: 24,
  },
  tableHeader: {
    backgroundColor: '#eef2ff',
    fontWeight: 700,
  },
  tableCell: {
    padding: 6,
    fontSize: 10,
    flexGrow: 1,
  },
  tableCellDate: {
    width: 80,
    padding: 6,
    fontSize: 10,
  },
  tableCellLabel: {
    width: 200,
    padding: 6,
    fontSize: 10,
  },
  tableCellDueDate: {
    width: 80,
    padding: 6,
    fontSize: 10,
  },
  tableCellDebit: {
    width: 100,
    padding: 6,
    fontSize: 10,
    textAlign: 'right',
  },
  tableCellCredit: {
    width: 100,
    padding: 6,
    fontSize: 10,
    textAlign: 'right',
  },
  tableCellBalance: {
    width: 100,
    padding: 6,
    fontSize: 10,
    textAlign: 'right',
    fontWeight: 700,
  },
  totalsRow: {
    flexDirection: 'row',
    borderTopWidth: 2,
    borderTopColor: '#6366f1',
    backgroundColor: '#f3f4f6',
    paddingTop: 8,
    paddingBottom: 8,
    marginTop: 8,
  },
  totalsLabel: {
    flexGrow: 3,
    padding: 6,
    fontSize: 11,
    fontWeight: 700,
    textAlign: 'right',
  },
});

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return dateString;
  }
}

interface StatementEntry {
  type: 'opening_balance' | 'invoice' | 'payment';
  date: string;
  label: string;
  dueDate: string | null;
  debit: number;
  credit: number;
  balance: number;
  reference: string | null;
}

interface SupplierStatementPDFProps {
  statement: {
    supplier: {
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
  };
  companySettings?: any;
}

export function SupplierStatementPDFDocument({ statement, companySettings }: SupplierStatementPDFProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        {/* Header */}
        <View style={styles.header}>
          <View>
            {companySettings?.logo ? (
              <View style={styles.companyNameBox}>
                <Text style={styles.companyNameText}>{companySettings.name || 'Votre Entreprise'}</Text>
              </View>
            ) : (
              <View style={styles.companyNameBox}>
                <Text style={styles.companyNameText}>{companySettings?.name || 'Votre Entreprise'}</Text>
              </View>
            )}
          </View>
          <View>
            <Text style={styles.title}>Relevé Fournisseurs</Text>
            <Text style={styles.subtitle}>
              Du {formatDate(statement.period.startDate)} au {formatDate(statement.period.endDate)}
            </Text>
          </View>
        </View>

        {/* Supplier Info */}
        <View style={styles.supplierInfo}>
          <Text style={styles.supplierText}>
            Fournisseur : {statement.supplier.code} {statement.supplier.name}
            {statement.supplier.company && ` - ${statement.supplier.company}`}
          </Text>
        </View>

        {/* Statement Table */}
        <View style={styles.table}>
          {/* Table Header */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={styles.tableCellDate}>Date</Text>
            <Text style={styles.tableCellLabel}>Libellé</Text>
            <Text style={styles.tableCellDueDate}>Échéance</Text>
            <Text style={styles.tableCellDebit}>Débit</Text>
            <Text style={styles.tableCellCredit}>Crédit</Text>
            <Text style={styles.tableCellBalance}>Solde</Text>
          </View>

          {/* Table Rows */}
          {statement.entries.length === 0 ? (
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { flexGrow: 6, textAlign: 'center' }]}>
                Aucune transaction dans cette période
              </Text>
            </View>
          ) : (
            <>
              {statement.entries.map((entry, index) => (
                <View key={index} style={styles.tableRow}>
                  <Text style={styles.tableCellDate}>{formatDate(entry.date)}</Text>
                  <Text style={styles.tableCellLabel}>{entry.label}</Text>
                  <Text style={styles.tableCellDueDate}>
                    {entry.dueDate ? formatDate(entry.dueDate) : '-'}
                  </Text>
                  <Text style={styles.tableCellDebit}>
                    {entry.debit > 0 ? formatCurrency(entry.debit) : '-'}
                  </Text>
                  <Text style={styles.tableCellCredit}>
                    {entry.credit > 0 ? formatCurrency(entry.credit) : '-'}
                  </Text>
                  <Text style={[
                    styles.tableCellBalance,
                    entry.balance < 0 ? { color: '#10b981' } : entry.balance > 0 ? { color: '#ef4444' } : {}
                  ]}>
                    {formatCurrency(entry.balance)}
                  </Text>
                </View>
              ))}

              {/* Totals Row */}
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>Totaux de la Période</Text>
                <Text style={styles.tableCellDebit}>{formatCurrency(statement.totals.debit)}</Text>
                <Text style={styles.tableCellCredit}>{formatCurrency(statement.totals.credit)}</Text>
                <Text style={[
                  styles.tableCellBalance,
                  statement.totals.balance < 0 ? { color: '#10b981' } : statement.totals.balance > 0 ? { color: '#ef4444' } : {}
                ]}>
                  {formatCurrency(statement.totals.balance)}
                </Text>
              </View>
            </>
          )}
        </View>
      </Page>
    </Document>
  );
}

