import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { seed } from '../data/seed';
import { nowStamp, todayISO } from '../utils/helpers';
import { buildGudangDetails } from '../utils/gudangUtils';
import { apiRequest } from '../utils/api';

const STORAGE_KEY = 'sfa_react_db_v3';
const SEED_SCHEMA_REV = 'v3_8_mysql_api_full';
const DbContext = createContext(null);

const TABLE_ALIASES = {
  outlet: 'outlets',
  outlets: 'outlet',
  area_kerja: 'areas',
  areas: 'area_kerja',
  satuan_produk: 'satuan',
  satuan: 'satuan_produk',
  audit_form_templates: 'audit_templates',
  audit_templates: 'audit_form_templates',
  supervisors: 'supervisor',
  supervisor: 'supervisors',
  tugas: 'tugas_sales',
  tugas_sales: 'tugas',
};

function normalizeAllTables(db) {
  if (Array.isArray(db.users)) {
    db.users = db.users.map((u) => ({
      ...u,
      nama: u.nama || u.name || '',
      name: u.name || u.nama || '',
      role: (u.role || '').toLowerCase(),
      sales_id: u.sales_id ?? u.salesId ?? null,
      salesId: u.salesId ?? u.sales_id ?? null,
    }));
  }

  // Sinkronisasi tabel tugas & tugas_sales
  const rawTugas = Array.isArray(db.tugas) && db.tugas.length
    ? db.tugas
    : Array.isArray(db.tugas_sales) ? db.tugas_sales : [];
  const syncedTugas = rawTugas.map((t) => ({
    ...t,
    tanggal: t.tanggal || t.tanggal_tugas || todayISO(),
    tanggal_tugas: t.tanggal_tugas || t.tanggal || todayISO(),
    tipe: t.tipe || t.jenis_tugas || 'order',
    jenis_tugas: t.jenis_tugas || t.tipe || 'order',
    status: t.status || 'pending',
  }));
  db.tugas = syncedTugas;
  db.tugas_sales = syncedTugas;

  // Sinkronisasi supervisor & supervisors
  const rawSupervisors = Array.isArray(db.supervisors) && db.supervisors.length
    ? db.supervisors
    : Array.isArray(db.supervisor) ? db.supervisor : [];
  db.supervisors = rawSupervisors;
  db.supervisor = rawSupervisors;

  const rawAreas = Array.isArray(db.area_kerja) && db.area_kerja.length
    ? db.area_kerja
    : Array.isArray(db.areas) ? db.areas : [];
  const syncedAreas = rawAreas.map((a) => ({
    ...a,
    kode: a.kode || a.kode_area || '',
    kode_area: a.kode_area || a.kode || '',
    nama: a.nama || a.nama_wilayah || '',
    nama_wilayah: a.nama_wilayah || a.nama || '',
    deskripsi: a.deskripsi || a.deskripsi_area || '',
    latitude: Number(a.latitude ?? a.lat ?? -7.7956),
    longitude: Number(a.longitude ?? a.lng ?? 110.3695),
    lat: Number(a.lat ?? a.latitude ?? -7.7956),
    lng: Number(a.lng ?? a.longitude ?? 110.3695),
  }));
  db.area_kerja = syncedAreas;
  db.areas = syncedAreas;

  const rawOutlets = Array.isArray(db.outlet) && db.outlet.length
    ? db.outlet
    : Array.isArray(db.outlets) ? db.outlets : [];
  const syncedOutlets = rawOutlets.map((o) => {
    const kategori = o.kategori_outlet || o.kategori || o.jenis_outlet || '';
    return {
      ...o,
      kode: o.kode || o.kode_outlet || '',
      kode_outlet: o.kode_outlet || o.kode || '',
      nama: o.nama || o.nama_outlet || '',
      nama_outlet: o.nama_outlet || o.nama || '',
      pemilik: o.pemilik || o.nama_pemilik || '',
      telepon: o.telepon || o.kontak || '',
      kategori_outlet: kategori,
      kategori: kategori,
      area_id: o.area_id ?? o.area_kerja_id ?? null,
      area_kerja_id: o.area_kerja_id ?? o.area_id ?? null,
      latitude: Number(o.latitude ?? o.lat ?? -7.7956),
      longitude: Number(o.longitude ?? o.lng ?? 110.3695),
      lat: Number(o.lat ?? o.latitude ?? -7.7956),
      lng: Number(o.lng ?? o.longitude ?? 110.3695),
      penanggung_jawab_sales_id: o.penanggung_jawab_sales_id ?? o.sales_id ?? null,
      sales_id: o.sales_id ?? o.penanggung_jawab_sales_id ?? null,
    };
  });
  db.outlet = syncedOutlets;
  db.outlets = syncedOutlets;

  const rawSatuan = Array.isArray(db.satuan_produk) && db.satuan_produk.length
    ? db.satuan_produk
    : Array.isArray(db.satuan) ? db.satuan : [];
  db.satuan_produk = rawSatuan.map((s) => ({
    ...s,
    kode: s.kode || s.kode_satuan || '',
    nama: s.nama || s.nama_satuan || '',
  }));
  db.satuan = db.satuan_produk;

  const rawTemplates = Array.isArray(db.audit_form_templates) && db.audit_form_templates.length
    ? db.audit_form_templates
    : Array.isArray(db.audit_templates) ? db.audit_templates : [];
  db.audit_form_templates = rawTemplates;
  db.audit_templates = rawTemplates;

  if (!Array.isArray(db.gudangDetails)) {
    db.gudangDetails = buildGudangDetails(db);
  }

  db._schemaRev = SEED_SCHEMA_REV;
  return db;
}

function loadInitial() {
  let db = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.users && parsed._schemaRev === SEED_SCHEMA_REV) {
        db = parsed;
      }
    }
  } catch { /* fallback ke seed */ }

  if (!db) db = seed();
  normalizeAllTables(db);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  return db;
}

export function DataProvider({ children }) {
  const [data, setData] = useState(loadInitial);
  const [isSynced, setIsSynced] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  const persist = (next) => {
    normalizeAllTables(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    dataRef.current = next;
    setData(next);
  };

  // Tarik data terbaru dari MySQL (Laravel API) saat pertama kali app dibuka
  useEffect(() => {
    let active = true;
    apiRequest('/bootstrap')
      .then((remoteTables) => {
        if (!active || !remoteTables) return;
        const merged = { ...dataRef.current, ...remoteTables };
        persist(merged);
        setIsSynced(true);
      })
      .catch((err) => {
        console.warn('[SFA API] Gagal terhubung ke Laravel, memakai cache lokal:', err);
      });
    return () => { active = false; };
  }, []);

  const mutate = (fn) => {
    const draft = structuredClone(dataRef.current);
    const result = fn(draft);
    persist(draft);
    return result;
  };

  const insert = (table, row) => {
    const targetTable = table === 'tugas_sales' ? 'tugas' : table;

    const created = mutate((db) => {
      if (!db[targetTable]) db[targetTable] = [];
      const tempId = db[targetTable].reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
      const item = { created_at: nowStamp(), ...row, id: tempId };
      db[targetTable].push(item);

      const alias = TABLE_ALIASES[targetTable];
      if (alias) db[alias] = [...db[targetTable]];
      return item;
    });

    // Simpan ke MySQL di latar belakang & perbarui ID asli dari AUTO_INCREMENT
    apiRequest(`/tables/${targetTable}`, {
      method: 'POST',
      body: JSON.stringify(created),
    })
      .then((saved) => {
        if (saved?.id && saved.id !== created.id) {
          mutate((db) => {
            const idx = (db[targetTable] || []).findIndex((r) => r.id === created.id);
            if (idx !== -1) db[targetTable][idx] = { ...db[targetTable][idx], ...saved };
            const alias = TABLE_ALIASES[targetTable];
            if (alias) db[alias] = [...db[targetTable]];
          });
        }
      })
      .catch((err) => console.error(`[SFA API] Gagal INSERT ke ${targetTable}:`, err));

    return created;
  };

  const update = (table, id, patch) => {
    const targetTable = table === 'tugas_sales' ? 'tugas' : table;

    const updated = mutate((db) => {
      const row = (db[targetTable] || []).find((r) => r.id === id);
      if (row) {
        Object.assign(row, patch, { updated_at: nowStamp() });
        const alias = TABLE_ALIASES[targetTable];
        if (alias && Array.isArray(db[alias])) db[alias] = [...db[targetTable]];
      }
      return row ? { ...row } : null;
    });

    apiRequest(`/tables/${targetTable}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }).catch((err) => console.error(`[SFA API] Gagal UPDATE ${table}#${id}:`, err));

    return updated;
  };

  const remove = (table, id) => {
    const targetTable = table === 'tugas_sales' ? 'tugas' : table;

    mutate((db) => {
      db[targetTable] = (db[targetTable] || []).filter((r) => r.id !== id);
      const alias = TABLE_ALIASES[targetTable];
      if (alias) db[alias] = [...db[targetTable]];
      return true;
    });

    apiRequest(`/tables/${targetTable}/${id}`, {
      method: 'DELETE',
    }).catch((err) => console.error(`[SFA API] Gagal DELETE ${table}#${id}:`, err));

    return true;
  };

  const nextNo = (prefix, table, salesId = null) => {
    const t = todayISO();
    const count =
      (dataRef.current[table] || []).filter((r) =>
        String(r.tanggal || r.tanggal_terbit || r.date || '').startsWith(t)
      ).length + 1;
    const salesPart = salesId ? `-SAL-${String(salesId).padStart(3, '0')}` : '';
    return `${prefix}-${t.replace(/-/g, '')}${salesPart}-${String(count).padStart(3, '0')}`;
  };

  const reset = () => persist(normalizeAllTables(seed()));

  return (
    <DbContext.Provider value={{ db: data, isSynced, insert, update, remove, reset, nextNo, mutate, dataRef }}>
      {children}
    </DbContext.Provider>
  );
}

export const useDb = () => useContext(DbContext);
