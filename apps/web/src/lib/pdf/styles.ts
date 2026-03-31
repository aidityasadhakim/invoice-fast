import { StyleSheet } from "@react-pdf/renderer";

const COLORS = {
  text: "#1a1a1a",
  muted: "#6b7280",
  border: "#e5e7eb",
  headerBg: "#f9fafb",
};

export const styles = StyleSheet.create({
  page: {
    fontFamily: "Inter",
    fontSize: 10,
    color: COLORS.text,
    paddingTop: 40,
    paddingBottom: 60,
    paddingHorizontal: 40,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 48,
    height: 48,
    objectFit: "contain",
  },
  businessName: {
    fontSize: 16,
    fontWeight: 700,
  },
  businessDetail: {
    fontSize: 9,
    color: COLORS.muted,
    marginTop: 2,
  },

  // Meta + Bill To
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  metaBlock: {
    width: "48%",
  },
  metaLabel: {
    fontSize: 8,
    fontWeight: 700,
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  metaValue: {
    fontSize: 10,
    marginBottom: 3,
  },

  // Line items table
  tableHeader: {
    flexDirection: "row",
    backgroundColor: COLORS.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  colNo: { width: "6%" },
  colDesc: { width: "44%" },
  colQty: { width: "12%", textAlign: "right" },
  colPrice: { width: "19%", textAlign: "right" },
  colSubtotal: { width: "19%", textAlign: "right" },
  tableHeaderText: {
    fontSize: 8,
    fontWeight: 700,
    color: COLORS.muted,
    textTransform: "uppercase",
  },

  // Totals
  totalsContainer: {
    marginTop: 16,
    marginLeft: "auto",
    width: "45%",
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  totalsDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 10,
    color: COLORS.muted,
  },
  totalValue: {
    fontSize: 10,
  },
  grandTotalLabel: {
    fontSize: 12,
    fontWeight: 700,
  },
  grandTotalValue: {
    fontSize: 12,
    fontWeight: 700,
  },

  // Notes
  notesSection: {
    marginTop: 24,
  },
  notesLabel: {
    fontSize: 8,
    fontWeight: 700,
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 9,
    color: COLORS.muted,
    lineHeight: 1.5,
  },

  // Footer
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    fontSize: 9,
    color: COLORS.muted,
  },
});
