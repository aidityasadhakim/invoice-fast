import { Document, Image, Page, Text, View } from "@react-pdf/renderer";

import "./fonts";
import { styles } from "./styles";

interface LineItem {
  description: string;
  quantity: string;
  unitPrice: string;
  subtotal: string;
}

export interface InvoiceDocumentProps {
  // Business profile
  businessName: string;
  businessAddress?: string | null;
  businessEmail?: string | null;
  businessPhone?: string | null;
  logoUrl?: string | null;

  // Invoice metadata
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  status: string;

  // Client
  clientName: string;
  clientEmail?: string | null;
  clientAddress?: string | null;

  // Line items
  items: LineItem[];

  // Totals
  subtotal: string;
  discountPercent: string;
  discountAmount: string;
  taxPercent: string;
  taxAmount: string;
  total: string;

  // Notes
  notes?: string | null;

  // Formatting
  currency: string;
  locale: string;
}

function formatCurrency(value: string, locale: string, currency: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number.parseFloat(value));
}

export function InvoiceDocument(props: InvoiceDocumentProps) {
  const fmt = (value: string) => formatCurrency(value, props.locale, props.currency);
  const hasDiscount = Number.parseFloat(props.discountAmount) > 0;
  const hasTax = Number.parseFloat(props.taxAmount) > 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {props.logoUrl && <Image src={props.logoUrl} style={styles.logo} />}
            <View>
              <Text style={styles.businessName}>{props.businessName}</Text>
              {props.businessAddress && (
                <Text style={styles.businessDetail}>{props.businessAddress}</Text>
              )}
              {props.businessEmail && (
                <Text style={styles.businessDetail}>{props.businessEmail}</Text>
              )}
              {props.businessPhone && (
                <Text style={styles.businessDetail}>{props.businessPhone}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Meta + Bill To */}
        <View style={styles.metaRow}>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Invoice Details</Text>
            <Text style={styles.metaValue}>Invoice: {props.invoiceNumber}</Text>
            <Text style={styles.metaValue}>Date: {props.invoiceDate}</Text>
            <Text style={styles.metaValue}>Due: {props.dueDate}</Text>
            <Text style={styles.metaValue}>
              Status: {props.status.charAt(0).toUpperCase() + props.status.slice(1)}
            </Text>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Bill To</Text>
            <Text style={styles.metaValue}>{props.clientName}</Text>
            {props.clientEmail && <Text style={styles.metaValue}>{props.clientEmail}</Text>}
            {props.clientAddress && <Text style={styles.metaValue}>{props.clientAddress}</Text>}
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colNo]}>#</Text>
          <Text style={[styles.tableHeaderText, styles.colDesc]}>Description</Text>
          <Text style={[styles.tableHeaderText, styles.colQty]}>Qty</Text>
          <Text style={[styles.tableHeaderText, styles.colPrice]}>Unit Price</Text>
          <Text style={[styles.tableHeaderText, styles.colSubtotal]}>Subtotal</Text>
        </View>
        {props.items.map((item, index) => (
          <View style={styles.tableRow} key={`item-${index}`}>
            <Text style={styles.colNo}>{index + 1}</Text>
            <Text style={styles.colDesc}>{item.description}</Text>
            <Text style={styles.colQty}>{item.quantity}</Text>
            <Text style={styles.colPrice}>{fmt(item.unitPrice)}</Text>
            <Text style={styles.colSubtotal}>{fmt(item.subtotal)}</Text>
          </View>
        ))}

        {/* Totals */}
        <View style={styles.totalsContainer}>
          <View style={styles.totalsRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>{fmt(props.subtotal)}</Text>
          </View>
          {hasDiscount && (
            <View style={styles.totalsRow}>
              <Text style={styles.totalLabel}>Discount ({props.discountPercent}%)</Text>
              <Text style={styles.totalValue}>-{fmt(props.discountAmount)}</Text>
            </View>
          )}
          {hasTax && (
            <View style={styles.totalsRow}>
              <Text style={styles.totalLabel}>Tax ({props.taxPercent}%)</Text>
              <Text style={styles.totalValue}>+{fmt(props.taxAmount)}</Text>
            </View>
          )}
          <View style={styles.totalsDivider} />
          <View style={styles.totalsRow}>
            <Text style={styles.grandTotalLabel}>Total</Text>
            <Text style={styles.grandTotalValue}>{fmt(props.total)}</Text>
          </View>
        </View>

        {/* Notes */}
        {props.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{props.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <Text style={styles.footer} fixed>
          Terima kasih — {props.businessName}
        </Text>
      </Page>
    </Document>
  );
}
