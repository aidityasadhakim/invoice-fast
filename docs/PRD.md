# Product Requirements Document — InvoiceFast

> AI-Native Invoice Generator
> Versi: 1.0.0
> Author: Aidityas Adhakim
> Repository: github.com/aidityasadhakim/code-fast
> Status: Draft — Ready for Development

---

## 1. Overview

InvoiceFast adalah web app untuk generate dan manage invoice profesional. Dibangun di atas code-fast boilerplate sebagai project demo untuk course "Ship SaaS Pertamamu dengan AI-Native Codebase" — menunjukkan cara developer modern build dan ship produk nyata menggunakan AI-native workflow dengan Claude Code.

App ini bukan hanya demo teknikal. Outputnya cukup solid untuk dipakai sebagai starting point oleh siapapun yang butuh invoice generator sederhana untuk bisnis atau freelance mereka.

---

## 2. Problem Statement

Freelancer dan pemilik bisnis kecil di Indonesia menghadapi tiga masalah utama dalam proses invoicing:

- Tool seperti Wave atau FreshBooks terlalu kompleks dan berbayar untuk kebutuhan sederhana
- Bikin invoice manual di Word atau Google Docs memakan waktu dan tidak konsisten tampilannya
- Tidak ada tool lokal yang simpel, gratis, dan bisa generate PDF langsung

InvoiceFast menyelesaikan ini dengan satu flow yang jelas: isi form, generate PDF, kirim ke klien.

---

## 3. Goals & Success Metrics

### 3.1 Course Goals

- Peserta berhasil clone code-fast dan menjalankan app di localhost dalam 10 menit
- Peserta memahami AI-native workflow melalui live demo before/after dengan Claude Code
- Peserta berhasil build dan deploy InvoiceFast ke Vercel di akhir course

### 3.2 Product Goals

- User dapat membuat invoice lengkap dalam kurang dari 5 menit
- PDF yang dihasilkan terlihat professional dan siap dikirim ke klien
- App bisa digunakan sebagai starting point untuk customisasi lebih lanjut

---

## 4. Target Users

User utama app ini adalah siapapun yang perlu kirim invoice ke klien — freelancer, consultant, UMKM, atau agensi kecil. Tidak ada segmentasi khusus karena flow-nya universal.

Dalam konteks course, user adalah peserta yang build app ini dari nol menggunakan code-fast boilerplate dan Claude Code.

---

## 5. Scope

### 5.1 In Scope (MVP)

- Authentication — register dan login via email/password menggunakan Better Auth
- Onboarding minimal — modal isi nama bisnis saat pertama kali login
- Dashboard — overview total invoice, total paid, total outstanding
- Invoice management — create, read, update, delete invoice
- Line items — multiple items per invoice dengan qty, harga satuan, subtotal
- Invoice fields — nomor auto-increment, tanggal, due date, status, discount, tax, catatan
- Client fields — nama klien, email, alamat (diketik manual per invoice)
- Business profile — nama bisnis, alamat, email, nomor telepon, logo URL, currency, locale
- PDF generation — satu template clean dan professional, download langsung
- Filter dan search — di halaman list invoice
- Deploy ke Vercel

### 5.2 Out of Scope

- Client management (database klien tersimpan)
- Payment integration (Pakasir tersedia sebagai optional guide terpisah)
- Multiple workspace atau multi-user per akun
- Email sending otomatis ke klien
- Multiple PDF template
- Recurring invoice
- Expense tracking

---

## 6. Feature Requirements

### 6.1 Authentication

Menggunakan Better Auth yang sudah tersedia di code-fast boilerplate.

| Feature | Requirement | Priority |
|---|---|---|
| Register | Email + password, validasi format email | P0 |
| Login | Email + password, session-based | P0 |
| Logout | Clear session, redirect ke /login | P0 |
| Protected routes | Semua /dashboard/* harus authenticated | P0 |
| Onboarding modal | Muncul sekali saat pertama login, wajib isi nama bisnis | P1 |

### 6.2 Dashboard

Halaman pertama setelah login. Menampilkan summary dan akses cepat ke fitur utama.

| Komponen | Detail | Priority |
|---|---|---|
| Summary cards | Total Invoice, Total Paid (IDR), Total Outstanding (IDR) | P0 |
| Recent invoices | 5 invoice terakhir dengan status badge | P1 |
| Quick action | Tombol "Buat Invoice Baru" prominent di atas | P0 |

### 6.3 Invoice Management

| Feature | Detail | Priority |
|---|---|---|
| List invoice | Table dengan kolom: No, Klien, Tanggal, Due Date, Total, Status | P0 |
| Filter | Filter by status: All, Draft, Sent, Paid | P1 |
| Search | Search by nama klien atau nomor invoice | P1 |
| Create invoice | Form lengkap dengan semua field | P0 |
| Edit invoice | Edit semua field kecuali nomor invoice (auto) | P0 |
| Delete invoice | Soft delete dengan konfirmasi dialog | P0 |
| View detail | Halaman detail invoice dengan preview layout | P0 |
| Download PDF | Generate dan download PDF dari halaman detail | P0 |
| Update status | Ubah status dari detail page: Draft > Sent > Paid | P0 |

### 6.4 Invoice Fields

| Field | Type | Notes |
|---|---|---|
| Nomor Invoice | Auto-generated | Format: INV-001, INV-002, dst. Tidak bisa diedit manual |
| Tanggal Invoice | Date picker | Default: hari ini |
| Due Date | Date picker | Default: 14 hari dari tanggal invoice |
| Nama Klien | Text input | Required |
| Email Klien | Email input | Optional, untuk referensi |
| Alamat Klien | Textarea | Optional |
| Line Items | Dynamic rows | Min 1 item. Kolom: Nama, Qty, Harga Satuan, Subtotal (auto) |
| Discount | Percentage input | Default: 0%. Applied ke subtotal sebelum tax |
| Tax | Percentage input | Default: 0%. Applied setelah discount |
| Total | Calculated | Subtotal - Discount + Tax. Read-only |
| Catatan | Textarea | Optional. Tampil di PDF sebagai notes ke klien |
| Status | Enum | draft (default), sent, paid |

### 6.5 PDF Generation

Satu template fixed, clean, dan professional. Tidak ada pilihan template di MVP.

| Elemen PDF | Detail |
|---|---|
| Header | Logo bisnis (jika ada) + nama bisnis + alamat + email + no telepon |
| Invoice meta | Nomor invoice, tanggal, due date |
| Bill to | Nama klien, email, alamat |
| Line items table | No, Deskripsi, Qty, Harga Satuan, Subtotal |
| Summary | Subtotal, Discount, Tax, Total (bold, besar) |
| Notes | Catatan dari seller ke klien (jika ada) |
| Footer | Terima kasih + nama bisnis |
| Currency | Mengikuti setting currency di profil bisnis (default: IDR) |

### 6.6 Business Profile Settings

Diisi saat onboarding (nama bisnis wajib), sisanya bisa dilengkapi di halaman settings.

| Field | Type | Notes |
|---|---|---|
| Nama Bisnis | Text | Required. Diisi saat onboarding |
| Alamat | Textarea | Optional |
| Email Bisnis | Email | Optional |
| Nomor Telepon | Text | Optional |
| Logo URL | URL input | Optional. Preview langsung setelah input |
| Currency | Select | Default: IDR. Options: IDR, USD, SGD, MYR |
| Locale | Select | Default: id-ID. Options: id-ID, en-US |

---

## 7. User Flows

### 7.1 First-Time User Flow

```
Register > Login > Onboarding Modal (isi nama bisnis) > Dashboard
```

### 7.2 Create Invoice Flow

```
Dashboard
  > Klik "Buat Invoice Baru"
  > Isi form (client info + line items + discount/tax + notes)
  > Review total
  > Save as Draft
  > View Detail
  > Download PDF
```

### 7.3 Update Invoice Status Flow

```
List Invoice > Klik invoice > Detail page > Klik "Mark as Sent" atau "Mark as Paid" > Status updated
```

### 7.4 PDF Download Flow

```
Detail Invoice > Klik "Download PDF" > PDF ter-generate > Browser download otomatis
```

---

## 8. Pages & Routes

| Route | Halaman | Auth Required |
|---|---|---|
| /login | Login page | No |
| /register | Register page | No |
| /dashboard | Dashboard overview | Yes |
| /dashboard/invoices | List semua invoice | Yes |
| /dashboard/invoices/new | Form buat invoice baru | Yes |
| /dashboard/invoices/[id] | Detail invoice + download PDF | Yes |
| /dashboard/invoices/[id]/edit | Edit invoice | Yes |
| /dashboard/settings | Business profile settings | Yes |

---

## 9. Data Model

### 9.1 Users

Tabel users sudah di-handle oleh Better Auth di `packages/auth`. Tidak perlu custom schema untuk user.

### 9.2 business_profiles

```ts
export const businessProfiles = pgTable("business_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id).unique(),
  businessName: text("business_name").notNull(),
  address: text("address"),
  email: text("email"),
  phone: text("phone"),
  logoUrl: text("logo_url"),
  currency: text("currency").notNull().default("IDR"),
  locale: text("locale").notNull().default("id-ID"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

### 9.3 invoices

```ts
export const invoiceStatusEnum = pgEnum("invoice_status", ["draft", "sent", "paid"]);

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  invoiceNumber: text("invoice_number").notNull(),      // INV-001
  invoiceSequence: integer("invoice_sequence").notNull(), // counter per user
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email"),
  clientAddress: text("client_address"),
  invoiceDate: date("invoice_date").notNull(),
  dueDate: date("due_date").notNull(),
  status: invoiceStatusEnum("status").notNull().default("draft"),
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }).notNull().default("0"),
  taxPercent: decimal("tax_percent", { precision: 5, scale: 2 }).notNull().default("0"),
  subtotal: decimal("subtotal", { precision: 15, scale: 2 }).notNull().default("0"),
  discountAmount: decimal("discount_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  taxAmount: decimal("tax_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  total: decimal("total", { precision: 15, scale: 2 }).notNull().default("0"),
  notes: text("notes"),
  deletedAt: timestamp("deleted_at"),                   // soft delete
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

### 9.4 invoice_items

```ts
export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  unitPrice: decimal("unit_price", { precision: 15, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 15, scale: 2 }).notNull(), // quantity * unitPrice
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

---

## 10. Tech Stack

Seluruh stack mengikuti code-fast boilerplate. Tidak ada penambahan dependency di luar yang sudah ada kecuali untuk PDF generation.

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 16 (App Router) | Dari boilerplate |
| API | tRPC + Zod v4 | Dari boilerplate |
| Database | Neon PostgreSQL + Drizzle ORM | Dari boilerplate |
| Auth | Better Auth | Dari boilerplate |
| UI | Tailwind CSS v4 + shadcn/ui | Dari boilerplate |
| Monorepo | Turborepo + pnpm workspaces | Dari boilerplate |
| PDF | @react-pdf/renderer | Ditambahkan di Episode 7 |
| Testing | Vitest | Dari boilerplate |
| Linting | Biome | Dari boilerplate |
| Deploy | Vercel + Neon | Target deployment |

---

## 11. Relevansi ke Struktur Course

| Episode | Yang Dibangun | Fitur App |
|---|---|---|
| Ep 1 | Clone + Setup | Dev server jalan di localhost |
| Ep 2 | AI-Native Demo | Before/after Claude Code dengan AGENTS.md |
| Ep 3 | Database Schema | Tabel invoices, invoice_items, business_profiles |
| Ep 4 | tRPC API | CRUD router untuk invoice + tests |
| Ep 5 | Auth + Routes | Login, register, protected routes, onboarding modal |
| Ep 6 | Frontend UI | Dashboard, list, form create/edit, detail |
| Ep 7 | PDF Generation | Download PDF dari halaman detail |
| Ep 8 | Deploy | App live di Vercel |
| Ep 9 (optional) | Payment | Pakasir integration guide (markdown terpisah) |

---

## 12. Non-Functional Requirements

- Performance — halaman dashboard dan list invoice load dalam < 2 detik
- PDF generation — selesai dalam < 5 detik untuk invoice dengan 10 line items
- Mobile responsive — semua halaman usable di mobile (min 375px)
- Type safety — tidak ada `any` type kecuali dengan justifikasi di komentar
- Test coverage — semua tRPC router punya minimal 1 happy path test dengan `vitest::` prefix
- Error handling — semua form punya validasi client-side dan server-side via Zod

---

## 13. Open Questions

| Pertanyaan | Status | Impact |
|---|---|---|
| Library PDF mana yang paling compatible dengan Next.js 16 + Turborepo? | Perlu ditest sebelum Ep 7 | Blocker untuk Ep 7 |
| Bagaimana handle invoice number reset? Per user atau global? | Keputusan: per user | Low |
| Apakah soft delete perlu halaman "Archived Invoices"? | Out of scope MVP | Low |
| Pakasir guide — apakah jadi bagian repo atau dokumen terpisah? | Dokumen terpisah (markdown) | Low |

---

*InvoiceFast PRD v1.0 — Aidityas Adhakim — GoGrow*
