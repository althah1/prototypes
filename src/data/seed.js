import { todayISO, addDays, nowStamp, TAX_RATE } from '../utils/helpers';
import bcrypt from 'bcryptjs';

const hash = (p) => bcrypt.hashSync(p, 10);

export function seed() {
  const t = todayISO();
  const y = addDays(t, -1);
  const d2 = addDays(t, -2);
  const d3 = addDays(t, -3);
  const d4 = addDays(t, -4);
  const d5 = addDays(t, -5);
  const ymd = (d) => d.replace(/-/g, '');

  return {
    /* ============================================================
       1. PENGGUNA SISTEM (RBAC) — DIpertahankan utk audit dari 0
       ============================================================ */
    users: [
      { id: 1, name: 'Administrator Utama', email: 'admin@mitradist.co.id', password: hash('Admin123'), role: 'admin', phone: '081200000001', status: 'active' },
      { id: 2, name: 'Supervisor Wilayah 1', email: 'spv1@mitradist.co.id', password: hash('Super123'), role: 'supervisor', phone: '081200000002', status: 'active' },
      { id: 3, name: 'Supervisor Wilayah 2', email: 'spv2@mitradist.co.id', password: hash('Super123'), role: 'supervisor', phone: '081200000006', status: 'active' },
      { id: 4, name: 'Sales Lapangan A', email: 'sales1@mitradist.co.id', password: hash('Sales123'), role: 'sales', phone: '081200000003', status: 'active', salesId: 1 },
      { id: 5, name: 'Sales Lapangan B', email: 'sales2@mitradist.co.id', password: hash('Sales123'), role: 'sales', phone: '081200000004', status: 'active', salesId: 2 },
      { id: 6, name: 'Sales Lapangan C', email: 'sales3@mitradist.co.id', password: hash('Sales123'), role: 'sales', phone: '081200000007', status: 'active', salesId: 3 },
      { id: 7, name: 'Sales Lapangan D', email: 'sales4@mitradist.co.id', password: hash('Sales123'), role: 'sales', phone: '081200000008', status: 'active', salesId: 4 },
      { id: 8, name: 'Staff Keuangan', email: 'finance@mitradist.co.id', password: hash('Finance123'), role: 'finance', phone: '081200000005', status: 'active' },
    ],

    /* ============================================================
       2. PERUSAHAAN & BANK — dikosongkan
       ============================================================ */
    companies: [],
    banks: [],

    /* ============================================================
       3. GUDANG & SUPPLIER — dikosongkan
       ============================================================ */
    warehouses: [],
    suppliers: [],

    /* ============================================================
       4. WILAYAH, SUPERVISOR & SALES — dikosongkan (akun user di atas tetap ada)
       ============================================================ */
    areas: [],
    supervisors: [],
    sales: [],

    /* ============================================================
       5. KATALOG PRODUK — dikosongkan
       ============================================================ */
    productCategories: [],
    categories: [],
    products: [],
    gudangDetails: [],

    /* ============================================================
       6. OUTLET PELANGGAN — dikosongkan
       ============================================================ */
    outlets: [],

    /* ============================================================
       7. KATEGORI PROSPEK & JENIS TUGAS — dikosongkan
       ============================================================ */
    prospectCategories: [],
    taskTypes: [],

    /* ============================================================
       8. TEMPLATE FORM AUDIT — dikosongkan
       ============================================================ */
    auditTemplates: [],

    /* ============================================================
       9. AGENDA TUGAS RUTE SALES — dikosongkan
       ============================================================ */
    tasks: [],

    /* ============================================================
       10. SALES ORDERS — dikosongkan
       ============================================================ */
    orders: [],

    /* ============================================================
       11. FAKTUR & INVOICE PENAGIHAN — dikosongkan
       ============================================================ */
    invoices: [],

    /* ============================================================
       12. PENAWARAN HARGA (QUOTATIONS) — dikosongkan
       ============================================================ */
    quotations: [],

    /* ============================================================
       13. AUDIT LAPANGAN FISIK TOKO — dikosongkan
       ============================================================ */
    audits: [],

    /* ============================================================
       14. PIPELINE PROSPEK TOKO BARU — dikosongkan
       ============================================================ */
    prospects: [],

    /* ============================================================
       15. GPS CHECKIN & TRACKING SALES — dikosongkan
       ============================================================ */
    checkins: [],

    violations: [],

    notifications: [],

    syncQueue: [],
  };
}
