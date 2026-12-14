import { useState, useMemo } from 'react';
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Tooltip, Typography, Alert } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import FilterToolbar from '../../components/ui/FilterToolbar';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import DetailGrid, { ModalHeader } from '../../components/ui/DetailGrid';
import StatusChip from '../../components/ui/StatusChip';
import { useAuth } from '../../store/AuthContext';
import { useDb } from '../../store/DbContext';
import { useToast } from '../../components/ui/ToastProvider';

const STATUS_LIST = ['Prospek', 'Follow Up', 'Negosiasi', 'Disetujui', 'Closing', 'Ditolak'];
const PHONE = /^[0-9]{10,15}$/;

export default function MasterProspekPage() {
  const { user } = useAuth();
  const { db, insert, update, mutate, remove } = useDb();
  const { toast } = useToast();

  const isFinance = user?.role === 'finance';
  const readOnly = isFinance;

  const [activeTab, setActiveTab] = useState('prospek');

  /* ============ SHARED LOOKUP ============ */
  const prospects = db.prospects || [];
  const categories = db.prospectCategories || [];
  const areas = db.areas || [];
  const sales = db.sales || [];

  const areaName = (id) => areas.find((a) => a.id === id)?.name || '-';
  const salesName = (id) => sales.find((s) => s.id === id)?.name || '-';
  const catOf = (id) => categories.find((c) => c.id === id);

  /* ============================================================
     TAB 1 — DATA PROSPEK
     ============================================================ */
  const [searchP, setSearchP] = useState('');
  const [statusFilterP, setStatusFilterP] = useState('all');
  const [catFilterP, setCatFilterP] = useState('all');
  const [pageP, setPageP] = useState(0);
  const [rowsPerPageP, setRowsPerPageP] = useState(10);

  const [prospectFormOpen, setProspectFormOpen] = useState(false);
  const [prospectEditing, setProspectEditing] = useState(null);
  const [prospectValues, setProspectValues] = useState({ name: '', owner: '', phone: '', address: '', areaId: '', salesId: '', categoryId: '', status: 'Prospek', note: '' });
  const [prospectErrors, setProspectErrors] = useState({});
  const [prospectDetail, setProspectDetail] = useState(null);
  const [confirmDelProspect, setConfirmDelProspect] = useState(null);

  const filteredProspects = useMemo(() => {
    return prospects.filter((p) =>
      (catFilterP === 'all' || String(p.categoryId) === catFilterP) &&
      (statusFilterP === 'all' || p.status === statusFilterP) &&
      (!searchP.trim() || p.name.toLowerCase().includes(searchP.trim().toLowerCase()) || (p.address || '').toLowerCase().includes(searchP.trim().toLowerCase()))
    );
  }, [prospects, searchP, catFilterP, statusFilterP]);

  const pageCountP = Math.max(1, Math.ceil(filteredProspects.length / rowsPerPageP));
  const curPageP = Math.min(pageP, pageCountP - 1);
  const paginatedP = filteredProspects.slice(curPageP * rowsPerPageP, curPageP * rowsPerPageP + rowsPerPageP);

  const resetProspectForm = () => {
    setProspectValues({ name: '', owner: '', phone: '', address: '', areaId: '', salesId: '', categoryId: '', status: 'Prospek', note: '' });
    setProspectErrors({});
    setProspectEditing(null);
  };

  const openProspectCreate = () => {
    resetProspectForm();
    setProspectFormOpen(true);
  };

  const openProspectEdit = (rec) => {
    setProspectValues({ name: rec.name, owner: rec.owner, phone: rec.phone, address: rec.address, areaId: String(rec.areaId), salesId: String(rec.salesId || ''), categoryId: String(rec.categoryId || ''), status: rec.status, note: rec.note || '' });
    setProspectEditing(rec);
    setProspectFormOpen(true);
  };

  const validateProspectForm = () => {
    const v = prospectValues;
    const errs = {};

    if (!v.name || !v.name.trim()) errs.name = 'Nama prospek wajib diisi.';
    else if (v.name.trim().length > 100) errs.name = 'Nama prospek maksimal 100 karakter.';

    if (!v.owner || !v.owner.trim()) errs.owner = 'Nama pemilik wajib diisi.';
    else if (v.owner.trim().length > 100) errs.owner = 'Nama pemilik maksimal 100 karakter.';

    if (!v.phone || !v.phone.trim()) errs.phone = 'Nomor telepon wajib diisi.';
    else if (!PHONE.test(v.phone.trim())) errs.phone = 'Nomor telepon harus 10–15 digit angka.';
    else if (v.phone.trim().length > 15) errs.phone = 'Nomor telepon maksimal 15 karakter.';

    if (!v.address || !v.address.trim()) errs.address = 'Alamat wajib diisi.';
    else if (v.address.trim().length > 200) errs.address = 'Alamat maksimal 200 karakter.';

    if (!v.areaId) errs.areaId = 'Area kerja wajib dipilih.';

    if (v.status && !STATUS_LIST.includes(v.status)) errs.status = 'Status prospek tidak valid.';

    return errs;
  };

  const handleProspectSubmit = () => {
    const errs = validateProspectForm();
    setProspectErrors(errs);
    if (Object.keys(errs).length) {
      toast('Periksa isian formulir — perbaiki kesalahan yang tertera.', 'warning');
      return;
    }

    const payload = {
      name: prospectValues.name.trim(),
      owner: prospectValues.owner.trim(),
      phone: prospectValues.phone.trim(),
      address: prospectValues.address.trim(),
      areaId: Number(prospectValues.areaId),
      salesId: prospectValues.salesId ? Number(prospectValues.salesId) : null,
      categoryId: prospectValues.categoryId ? Number(prospectValues.categoryId) : null,
      status: prospectValues.status,
      note: prospectValues.note.trim(),
    };

    if (prospectEditing) {
      update('prospects', prospectEditing.id, payload);
      toast('Data prospek berhasil diperbarui.', 'success');
    } else {
      insert('prospects', payload);
      toast('Prospek baru ditambahkan.', 'success');
    }
    setProspectFormOpen(false);
    resetProspectForm();
  };

  const executeDeleteProspect = () => {
    if (!confirmDelProspect) return;
    remove('prospects', confirmDelProspect.id);
    toast('Prospek berhasil dihapus.', 'success');
    setConfirmDelProspect(null);
  };

  const toggleProspectStatus = (rec) => {
    const next = rec.status === 'active' ? 'inactive' : 'active';
    update('prospects', rec.id, { status: next });
    toast(`"${rec.name}" ${next === 'active' ? 'diaktifkan kembali.' : 'dinonaktifkan.'}`, next === 'active' ? 'success' : 'info');
  };

  /* ============================================================
     TAB 2 — KATEGORI PROSPEK
     ============================================================ */
  const [searchC, setSearchC] = useState('');
  const [statusFilterC, setStatusFilterC] = useState('all');
  const [pageC, setPageC] = useState(0);
  const [rowsPerPageC, setRowsPerPageC] = useState(10);

  const [catFormOpen, setCatFormOpen] = useState(false);
  const [catEditing, setCatEditing] = useState(null);
  const [catValues, setCatValues] = useState({ name: '', priority: 'Sedang', desc: '', status: 'active' });
  const [catErrors, setCatErrors] = useState({});
  const [catDetail, setCatDetail] = useState(null);
  const [confirmDelCat, setConfirmDelCat] = useState(null);

  const filteredCategories = useMemo(() => {
    return categories.filter((c) =>
      (!searchC.trim() || c.name.toLowerCase().includes(searchC.trim().toLowerCase())) &&
      (statusFilterC === 'all' || (c.status || 'active') === statusFilterC)
    );
  }, [categories, searchC, statusFilterC]);

  const pageCountC = Math.max(1, Math.ceil(filteredCategories.length / rowsPerPageC));
  const curPageC = Math.min(pageC, pageCountC - 1);
  const paginatedC = filteredCategories.slice(curPageC * rowsPerPageC, curPageC * rowsPerPageC + rowsPerPageC);

  const resetCatForm = () => {
    setCatValues({ name: '', priority: 'Sedang', desc: '', status: 'active' });
    setCatErrors({});
    setCatEditing(null);
  };

  const openCatCreate = () => {
    resetCatForm();
    setCatFormOpen(true);
  };

  const openCatEdit = (rec) => {
    setCatValues({ name: rec.name, priority: rec.priority, desc: rec.desc || '', status: rec.status });
    setCatEditing(rec);
    setCatFormOpen(true);
  };

  const validateCatForm = () => {
    const v = catValues;
    const errs = {};

    if (!v.name || !v.name.trim()) errs.name = 'Nama kategori wajib diisi.';
    else if (v.name.trim().length > 50) errs.name = 'Nama kategori maksimal 50 karakter.';

    if (!v.priority) errs.priority = 'Prioritas wajib dipilih.';
    else if (!['Tinggi', 'Sedang', 'Rendah'].includes(v.priority)) errs.priority = 'Prioritas tidak valid.';

    if (!v.status) errs.status = 'Status wajib dipilih.';
    else if (!['active', 'inactive'].includes(v.status)) errs.status = 'Status tidak valid.';

    return errs;
  };

  const handleCatSubmit = () => {
    const errs = validateCatForm();
    setCatErrors(errs);
    if (Object.keys(errs).length) {
      toast('Periksa isian formulir — perbaiki kesalahan yang tertera.', 'warning');
      return;
    }

    const payload = { name: catValues.name.trim(), priority: catValues.priority, desc: catValues.desc.trim(), status: catValues.status };

    if (catEditing) {
      update('prospectCategories', catEditing.id, payload);
      toast('Kategori prospek berhasil diperbarui.', 'success');
    } else {
      insert('prospectCategories', payload);
      toast('Kategori prospek baru ditambahkan.', 'success');
    }
    setCatFormOpen(false);
    resetCatForm();
  };

  const executeDeleteCat = () => {
    if (!confirmDelCat) return;
    const used = prospects.filter((p) => p.categoryId === confirmDelCat.id).length;
    if (used > 0) {
      update('prospectCategories', confirmDelCat.id, { status: 'inactive' });
      toast(`Kategori masih dipakai ${used} prospek — status diubah ke Nonaktif.`, 'info', 5000);
    } else {
      remove('prospectCategories', confirmDelCat.id);
      toast('Kategori prospek berhasil dihapus.', 'success');
    }
    setConfirmDelCat(null);
  };

  const toggleCatStatus = (rec) => {
    const next = rec.status === 'active' ? 'inactive' : 'active';
    update('prospectCategories', rec.id, { status: next });
    toast(`"${rec.name}" ${next === 'active' ? 'diaktifkan kembali.' : 'dinonaktifkan.'}`, next === 'active' ? 'success' : 'info');
  };

  /* ============================================================
     UI HELPERS
     ============================================================ */
  const prospectStatusChip = (s) => <StatusChip kind="prospect" status={s} size="small" />;

  const catStatusChip = (s) => <StatusChip kind="active" status={s} size="small" />;

  const tabBtn = (key, label) => (
    <Button
      size="small"
      variant={activeTab === key ? 'contained' : 'outlined'}
      color={activeTab === key ? 'primary' : 'inherit'}
      onClick={() => setActiveTab(key)}
      sx={{ borderRadius: 1, fontWeight: 700, textTransform: 'none', border: '1px solid', borderColor: 'divider' }}
    >
      {label}
    </Button>
  );

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <Box sx={{ width: '100%' }}>
      <PageHeader
        title="Master Prospek dan Kategori Prospek"
        subtitle="Kelola data calon mitra toko (prospek) sebagai master utama, dengan klasifikasi kategori prospek sebagai sub-master."
        action={
          !readOnly && (
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={activeTab === 'prospek' ? openProspectCreate : openCatCreate} sx={{ borderRadius: 1.25 }}>
              Tambah {activeTab === 'prospek' ? 'Prospek' : 'Kategori'}
            </Button>
          )
        }
      />

      <Box sx={{ display: 'flex', gap: 1, mb: 2.5, borderBottom: '1px solid', borderColor: 'divider', pb: 1 }}>
        {tabBtn('prospek', 'Data Prospek')}
        {tabBtn('kategori', 'Kategori Prospek')}
      </Box>

      {/* ============ TAB: DATA PROSPEK ============ */}
      {activeTab === 'prospek' && (
        <>
          <FilterToolbar
            searchValue={searchP}
            onSearchChange={(v) => { setSearchP(v); setPageP(0); }}
            searchPlaceholder="Cari nama prospek atau alamat…"
            shownCount={filteredProspects.length}
            totalCount={prospects.length}
            unitLabel="prospek"
            hasActiveFilter={searchP !== '' || catFilterP !== 'all' || statusFilterP !== 'all'}
            onReset={() => { setSearchP(''); setCatFilterP('all'); setStatusFilterP('all'); setPageP(0); }}
          >
            <TextField
              size="small"
              select
              label="Kategori"
              value={catFilterP}
              onChange={(e) => { setCatFilterP(e.target.value); setPageP(0); }}
              sx={{ width: 165 }}
            >
              <MenuItem value="all">Semua Kategori</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              select
              label="Status Prospek"
              value={statusFilterP}
              onChange={(e) => { setStatusFilterP(e.target.value); setPageP(0); }}
              sx={{ width: 175 }}
            >
              <MenuItem value="all">Semua Status</MenuItem>
              {STATUS_LIST.map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
          </FilterToolbar>

          <TableContainer
            component={Paper}
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.25,
              overflowX: 'auto',
              bgcolor: 'background.paper',
            }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Nama Prospek / Toko</TableCell>
                  <TableCell>Pemilik</TableCell>
                  <TableCell>Kontak</TableCell>
                  <TableCell>Area</TableCell>
                  <TableCell>PIC Sales</TableCell>
                  <TableCell>Kategori</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedP.length ? (
                  paginatedP.map((p) => (
                    <TableRow
                      key={p.id}
                      hover
                      sx={{
                        opacity: (p.status || 'active') === 'inactive' ? 0.6 : 1,
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <TableCell>
                        <Box title={p.name} sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <Typography variant="body2" fontWeight={700}>{p.name}</Typography>
                        </Box>
                        <Box title={p.address || '-'} sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <Typography variant="caption" color="text.secondary">{p.address || '-'}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{p.owner || '-'}</TableCell>
                      <TableCell sx={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>{p.phone || '-'}</TableCell>
                      <TableCell>{areaName(p.areaId)}</TableCell>
                      <TableCell>{p.salesId ? salesName(p.salesId) : <Typography variant="caption" color="text.secondary">belum ada</Typography>}</TableCell>
                      <TableCell>
                        <Box sx={{ px: 0.75, py: 0.2, borderRadius: '4px', bgcolor: '#f8fafc', border: '1px solid', borderColor: '#cbd5e1', color: '#475569', fontSize: '0.725rem', fontWeight: 650, whiteSpace: 'nowrap' }}>
                          {catOf(p.categoryId)?.name || '-'}
                        </Box>
                      </TableCell>
                      <TableCell>{prospectStatusChip(p.status)}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                          <Tooltip title="Detail Data">
                            <IconButton
                              size="small"
                              onClick={() => setProspectDetail(p)}
                              sx={{ '&:hover': { color: 'primary.main' } }}
                            >
                              <VisibilityRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {!readOnly && (
                            <>
                              <Tooltip title="Ubah Data">
                                <IconButton size="small" onClick={() => openProspectEdit(p)} sx={{ '&:hover': { color: 'primary.main' } }}>
                                  <EditRoundedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title={p.status === 'active' ? 'Nonaktifkan' : 'Aktifkan Kembali'}>
                                <IconButton
                                  size="small"
                                  color={p.status === 'active' ? 'warning' : 'success'}
                                  onClick={() => toggleProspectStatus(p)}
                                >
                                  {p.status === 'active' ? <LockRoundedIcon fontSize="small" /> : <LockOpenRoundedIcon fontSize="small" />}
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Hapus">
                                <IconButton size="small" color="error" onClick={() => setConfirmDelProspect(p)}>
                                  <DeleteRoundedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <EmptyState message="Belum ada data prospek." />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={filteredProspects.length}
              page={curPageP}
              onPageChange={(e, v) => setPageP(v)}
              rowsPerPage={rowsPerPageP}
              onRowsPerPageChange={(e) => {
                setRowsPerPageP(parseInt(e.target.value, 10));
                setPageP(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
              labelRowsPerPage="Baris per halaman"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} dari ${count}`}
              sx={{ borderTop: '1px solid', borderColor: 'divider' }}
            />
          </TableContainer>

          {/* Detail Dialog — Data Prospek */}
          {prospectDetail && (
            <Dialog
              open={true}
              onClose={() => setProspectDetail(null)}
              maxWidth="md"
              fullWidth
              PaperProps={{
                sx: {
                  borderRadius: 1.25,
                  border: '1px solid',
                  borderColor: 'divider',
                  boxShadow: '0 16px 48px rgba(15,23,42,0.12)',
                },
              }}
            >
              <ModalHeader
                title={`Detail Prospek — ${prospectDetail.name}`}
                subtitle="Informasi lengkap data calon mitra toko"
                onClose={() => setProspectDetail(null)}
              />
              <DialogContent dividers sx={{ overflowX: 'hidden', p: { xs: 2, sm: 3 } }}>
                <Stack spacing={2.5}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <StatusChip kind="prospect" status={prospectDetail.status} size="small" />
                    <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      ID Data: #{prospectDetail.id}
                    </Typography>
                  </Stack>

                  <DetailGrid
                    items={[
                      { key: 'name', label: 'Nama Toko Prospek', value: prospectDetail.name },
                      { key: 'category', label: 'Kategori Prioritas', value: catOf(prospectDetail.categoryId)?.name || 'Cold Lead (Prospek Awal)' },
                      { key: 'owner', label: 'Nama Pemilik', value: prospectDetail.owner || '-' },
                      { key: 'phone', label: 'No. Telepon / WhatsApp', value: prospectDetail.phone || '-' },
                      { key: 'area', label: 'Wilayah / Area Kerja', value: areaName(prospectDetail.areaId) },
                      { key: 'sales', label: 'PIC Sales Penanggung Jawab', value: prospectDetail.salesId ? salesName(prospectDetail.salesId) : 'Belum Ditugaskan' },
                      { key: 'createdAt', label: 'Tanggal Registrasi', value: prospectDetail.createdAt || '-' },
                      { key: 'address', label: 'Alamat Lengkap', value: prospectDetail.address || '-', isLong: true },
                      { key: 'note', label: 'Catatan Tambahan', value: prospectDetail.note || '-', isLong: true },
                    ]}
                    columns={2}
                  />
                </Stack>
              </DialogContent>
              <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, justifyContent: 'flex-end', gap: 1.25 }}>
                <Button variant="outlined" color="inherit" onClick={() => setProspectDetail(null)} sx={{ borderRadius: 1, fontWeight: 600 }}>
                  Tutup
                </Button>
                {!readOnly && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<EditRoundedIcon fontSize="small" />}
                    onClick={() => { openProspectEdit(prospectDetail); setProspectDetail(null); }}
                    sx={{ borderRadius: 1, fontWeight: 650, px: 2.5 }}
                  >
                    Ubah Data
                  </Button>
                )}
              </DialogActions>
            </Dialog>
          )}

          {/* Form Dialog — Data Prospek */}
          <Dialog
            open={prospectFormOpen}
            onClose={() => setProspectFormOpen(false)}
            maxWidth="md"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 1.25,
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: '0 16px 48px rgba(15,23,42,0.12)',
              },
            }}
          >
            <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight={800}>{prospectEditing ? 'Ubah Data Prospek' : 'Tambah Prospek Baru'}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                Isi data calon mitra toko, kontak, dan klasifikasi awal.
              </Typography>
            </Box>
            <DialogContent dividers sx={{ overflowX: 'hidden', p: { xs: 2, sm: 3 } }}>
              <Stack spacing={2.5}>
                <Box>
                  <Box sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.675rem', textTransform: 'uppercase', mb: 1 }}>Identitas Toko</Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                    <TextField
                      label="Nama Prospek / Toko *"
                      value={prospectValues.name}
                      onChange={(e) => {
                        setProspectValues((f) => ({ ...f, name: e.target.value }));
                        setProspectErrors((p) => ({ ...p, name: undefined }));
                      }}
                      error={Boolean(prospectErrors.name)}
                      helperText={prospectErrors.name || 'Maksimal 100 karakter'}
                      inputProps={{ maxLength: 100 }}
                      fullWidth
                    />
                    <TextField
                      label="Nama Pemilik"
                      value={prospectValues.owner}
                      onChange={(e) => {
                        setProspectValues((f) => ({ ...f, owner: e.target.value }));
                        setProspectErrors((p) => ({ ...p, owner: undefined }));
                      }}
                      error={Boolean(prospectErrors.owner)}
                      helperText={prospectErrors.owner || 'Maksimal 100 karakter'}
                      inputProps={{ maxLength: 100 }}
                      fullWidth
                    />
                  </Box>
                </Box>
                <Box>
                  <Box sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.675rem', textTransform: 'uppercase', mb: 1 }}>Kontak & Lokasi</Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                    <TextField
                      label="No. Telepon"
                      value={prospectValues.phone}
                      onChange={(e) => {
                        setProspectValues((f) => ({ ...f, phone: e.target.value }));
                        setProspectErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      error={Boolean(prospectErrors.phone)}
                      helperText={prospectErrors.phone || '10–15 digit angka, maksimal 15 karakter'}
                      inputProps={{ maxLength: 15 }}
                      fullWidth
                    />
                    <TextField
                      label="Alamat"
                      value={prospectValues.address}
                      onChange={(e) => {
                        setProspectValues((f) => ({ ...f, address: e.target.value }));
                        setProspectErrors((p) => ({ ...p, address: undefined }));
                      }}
                      error={Boolean(prospectErrors.address)}
                      helperText={prospectErrors.address || 'Maksimal 200 karakter'}
                      inputProps={{ maxLength: 200 }}
                      fullWidth
                    />
                  </Box>
                </Box>
                <Box>
                  <Box sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.675rem', textTransform: 'uppercase', mb: 1 }}>Klasifikasi & Penanggung Jawab</Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                    <TextField
                      select
                      label="Area Kerja *"
                      value={prospectValues.areaId}
                      onChange={(e) => {
                        setProspectValues((f) => ({ ...f, areaId: e.target.value }));
                        setProspectErrors((p) => ({ ...p, areaId: undefined }));
                      }}
                      error={Boolean(prospectErrors.areaId)}
                      helperText={prospectErrors.areaId || ''}
                      fullWidth
                    >
                      {areas.filter((a) => a.status === 'active').map((a) => (
                        <MenuItem key={a.id} value={String(a.id)}>{a.name}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      label="Kategori Prospek"
                      value={prospectValues.categoryId}
                      onChange={(e) => setProspectValues((f) => ({ ...f, categoryId: e.target.value }))}
                      fullWidth
                    >
                      {(() => {
                        const active = categories.filter((c) => (c.status || 'active') === 'active');
                        return active.length ? (
                          active.map((c) => (
                            <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
                          ))
                        ) : (
                          <MenuItem value="" disabled>Belum diklasifikasi</MenuItem>
                        );
                      })()}
                    </TextField>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1 }}>
                    <TextField
                      select
                      label="Kategori Prospek"
                      value={prospectValues.categoryId}
                      onChange={(e) => setProspectValues((f) => ({ ...f, categoryId: e.target.value }))}
                      fullWidth
                    >
                      <MenuItem value="">— Belum diklasifikasi —</MenuItem>
                      {categories.map((c) => (
                        <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      label="Status"
                      value={prospectValues.status}
                      onChange={(e) => {
                        setProspectValues((f) => ({ ...f, status: e.target.value }));
                        setProspectErrors((p) => ({ ...p, status: undefined }));
                      }}
                      error={Boolean(prospectErrors.status)}
                      helperText={prospectErrors.status || ''}
                      fullWidth
                    >
                      {STATUS_LIST.map((s) => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </TextField>
                  </Box>
                </Box>
                <Box>
                  <Box sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.675rem', textTransform: 'uppercase', mb: 1 }}>Catatan Tambahan</Box>
                  <TextField
                    label="Catatan"
                    multiline
                    minRows={2}
                    value={prospectValues.note}
                    onChange={(e) => setProspectValues((f) => ({ ...f, note: e.target.value }))}
                    inputProps={{ maxLength: 255 }}
                    fullWidth
                  />
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, justifyContent: 'flex-end', gap: 1.25 }}>
              <Button onClick={() => setProspectFormOpen(false)} variant="outlined" color="inherit" sx={{ borderRadius: 1, fontWeight: 600 }}>
                Batal
              </Button>
              {!prospectEditing && (
                <Button
                  onClick={handleProspectSubmit}
                  disabled={false}
                  variant="outlined"
                  color="primary"
                  sx={{ borderRadius: 1, fontWeight: 600 }}
                >
                  Simpan &amp; Tambah Lagi
                </Button>
              )}
              <Button
                variant="contained"
                onClick={handleProspectSubmit}
                sx={{ borderRadius: 1, fontWeight: 650, px: 2.5 }}
              >
                {prospectEditing ? 'Simpan Perubahan' : 'Simpan Prospek'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Delete Confirm Dialog — Data Prospek */}
          <ConfirmDialog
            open={!!confirmDelProspect}
            onClose={() => setConfirmDelProspect(null)}
            onConfirm={executeDeleteProspect}
            title="Hapus Prospek"
            message={`Data "${confirmDelProspect?.name}" akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.`}
            confirmLabel="Hapus Permanen"
            confirmColor="error"
          />
        </>
      )}

      {/* ============ TAB: KATEGORI PROSPEK ============ */}
      {activeTab === 'kategori' && (
        <>
          <FilterToolbar
            searchValue={searchC}
            onSearchChange={(v) => { setSearchC(v); setPageC(0); }}
            searchPlaceholder="Cari nama kategori…"
            shownCount={filteredCategories.length}
            totalCount={categories.length}
            unitLabel="kategori"
            hasActiveFilter={searchC !== '' || statusFilterC !== 'all'}
            onReset={() => { setSearchC(''); setStatusFilterC('all'); setPageC(0); }}
          >
            <TextField
              size="small"
              select
              label="Status"
              value={statusFilterC}
              onChange={(e) => { setStatusFilterC(e.target.value); setPageC(0); }}
              sx={{ width: 175 }}
            >
              <MenuItem value="all">Semua Status</MenuItem>
              <MenuItem value="active">Aktif</MenuItem>
              <MenuItem value="inactive">Nonaktif</MenuItem>
            </TextField>
          </FilterToolbar>

          <TableContainer
            component={Paper}
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.25,
              overflowX: 'auto',
              bgcolor: 'background.paper',
            }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Nama Kategori</TableCell>
                  <TableCell>Prioritas</TableCell>
                  <TableCell>Deskripsi</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedC.length ? (
                  paginatedC.map((c) => (
                    <TableRow
                      key={c.id}
                      hover
                      sx={{
                        opacity: (c.status || 'active') === 'inactive' ? 0.6 : 1,
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{c.name}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={c.priority} sx={{ fontSize: '0.725rem', fontWeight: 700 }} />
                      </TableCell>
                      <TableCell sx={{ fontSize: 12.5 }}>{c.desc || '-'}</TableCell>
                      <TableCell>{catStatusChip(c.status)}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                          <Tooltip title="Detail Data">
                            <IconButton
                              size="small"
                              onClick={() => setCatDetail(c)}
                              sx={{ '&:hover': { color: 'primary.main' } }}
                            >
                              <VisibilityRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {!readOnly && (
                            <>
                              <Tooltip title="Ubah Data">
                                <IconButton size="small" onClick={() => openCatEdit(c)} sx={{ '&:hover': { color: 'primary.main' } }}>
                                  <EditRoundedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title={c.status === 'active' ? 'Nonaktifkan' : 'Aktifkan Kembali'}>
                                <IconButton
                                  size="small"
                                  color={c.status === 'active' ? 'warning' : 'success'}
                                  onClick={() => toggleCatStatus(c)}
                                >
                                  {c.status === 'active' ? <LockRoundedIcon fontSize="small" /> : <LockOpenRoundedIcon fontSize="small" />}
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Hapus">
                                <IconButton size="small" color="error" onClick={() => setConfirmDelCat(c)}>
                                  <DeleteRoundedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <EmptyState message="Belum ada kategori prospek." />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={filteredCategories.length}
              page={curPageC}
              onPageChange={(e, v) => setPageC(v)}
              rowsPerPage={rowsPerPageC}
              onRowsPerPageChange={(e) => {
                setRowsPerPageC(parseInt(e.target.value, 10));
                setPageC(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
              labelRowsPerPage="Baris per halaman"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} dari ${count}`}
              sx={{ borderTop: '1px solid', borderColor: 'divider' }}
            />
          </TableContainer>

          {/* Detail Dialog — Kategori Prospek */}
          {catDetail && (
            <Dialog
              open={true}
              onClose={() => setCatDetail(null)}
              maxWidth="md"
              fullWidth
              PaperProps={{
                sx: {
                  borderRadius: 1.25,
                  border: '1px solid',
                  borderColor: 'divider',
                  boxShadow: '0 16px 48px rgba(15,23,42,0.12)',
                },
              }}
            >
              <ModalHeader
                title={`Detail Kategori — ${catDetail.name}`}
                subtitle="Informasi lengkap klasifikasi prioritas prospek"
                onClose={() => setCatDetail(null)}
              />
              <DialogContent dividers sx={{ overflowX: 'hidden', p: { xs: 2, sm: 3 } }}>
                <Stack spacing={2.5}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <StatusChip kind="active" status={catDetail.status} size="small" />
                    <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      ID Data: #{catDetail.id}
                    </Typography>
                  </Stack>

                  <DetailGrid
                    items={[
                      { key: 'name', label: 'Nama Kategori', value: catDetail.name },
                      { key: 'priority', label: 'Prioritas', value: catDetail.priority },
                      { key: 'desc', label: 'Deskripsi / Syarat Kelayakan', value: catDetail.desc || '-', isLong: true },
                    ]}
                    columns={2}
                  />

                  <Box sx={{ pt: 1 }}>
                    <Typography variant="caption" fontWeight={750} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', mb: 1 }}>
                      Relasi Data
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                      <Box
                        sx={{
                          px: 1.25,
                          py: 0.4,
                          borderRadius: '6px',
                          bgcolor: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe',
                          fontSize: '0.75rem',
                          fontWeight: 650,
                        }}
                      >
                        {prospects.filter((p) => p.categoryId === catDetail.id).length} prospek terkait
                      </Box>
                      <Box
                        sx={{
                          px: 1.25,
                          py: 0.4,
                          borderRadius: '6px',
                          bgcolor: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe',
                          fontSize: '0.75rem',
                          fontWeight: 650,
                        }}
                      >
                        Kategori dapat digunakan pada audit toko
                      </Box>
                    </Stack>
                  </Box>
                </Stack>
              </DialogContent>
              <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, justifyContent: 'flex-end', gap: 1.25 }}>
                <Button variant="outlined" color="inherit" onClick={() => setCatDetail(null)} sx={{ borderRadius: 1, fontWeight: 600 }}>
                  Tutup
                </Button>
                {!readOnly && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<EditRoundedIcon fontSize="small" />}
                    onClick={() => { openCatEdit(catDetail); setCatDetail(null); }}
                    sx={{ borderRadius: 1, fontWeight: 650, px: 2.5 }}
                  >
                    Ubah Data
                  </Button>
                )}
              </DialogActions>
            </Dialog>
          )}

          {/* Form Dialog — Kategori Prospek */}
          <Dialog
            open={catFormOpen}
            onClose={() => setCatFormOpen(false)}
            maxWidth="md"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 1.25,
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: '0 16px 48px rgba(15,23,42,0.12)',
              },
            }}
          >
            <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight={800}>{catEditing ? 'Ubah Kategori Prospek' : 'Tambah Kategori Prospek'}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                Klasifikasi tingkatan potensi calon pelanggan (Hot/Warm/Cold Lead).
              </Typography>
            </Box>
            <DialogContent dividers sx={{ overflowX: 'hidden', p: { xs: 2, sm: 3 } }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <TextField
                  label="Nama Kategori *"
                  value={catValues.name}
                  onChange={(e) => {
                    setCatValues((f) => ({ ...f, name: e.target.value }));
                    setCatErrors((p) => ({ ...p, name: undefined }));
                  }}
                  fullWidth
                  inputProps={{ maxLength: 50 }}
                  error={Boolean(catErrors.name)}
                  helperText={catErrors.name || 'Maksimal 50 karakter'}
                  sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
                />
                <TextField
                  select
                  label="Prioritas"
                  value={catValues.priority}
                  onChange={(e) => {
                    setCatValues((f) => ({ ...f, priority: e.target.value }));
                    setCatErrors((p) => ({ ...p, priority: undefined }));
                  }}
                  fullWidth
                  error={Boolean(catErrors.priority)}
                  helperText={catErrors.priority || 'Pilih prioritas: Tinggi, Sedang, atau Rendah'}
                >
                  <MenuItem value="Tinggi">Tinggi</MenuItem>
                  <MenuItem value="Sedang">Sedang</MenuItem>
                  <MenuItem value="Rendah">Rendah</MenuItem>
                </TextField>
                <TextField
                  label="Deskripsi / Syarat Kelayakan"
                  multiline
                  minRows={2}
                  value={catValues.desc}
                  onChange={(e) => setCatValues((f) => ({ ...f, desc: e.target.value }))}
                  fullWidth
                  inputProps={{ maxLength: 200 }}
                  sx={{ gridColumn: { xs: '1 / -1', sm: '1 / -1' } }}
                />
                <TextField
                  select
                  label="Status"
                  value={catValues.status}
                  onChange={(e) => {
                    setCatValues((f) => ({ ...f, status: e.target.value }));
                    setCatErrors((p) => ({ ...p, status: undefined }));
                  }}
                  fullWidth
                  error={Boolean(catErrors.status)}
                  helperText={catErrors.status || ''}
                  sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
                >
                  <MenuItem value="active">Aktif</MenuItem>
                  <MenuItem value="inactive">Nonaktif</MenuItem>
                </TextField>
              </Box>
            </DialogContent>
            <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, justifyContent: 'flex-end', gap: 1.25 }}>
              <Button onClick={() => setCatFormOpen(false)} variant="outlined" color="inherit" sx={{ borderRadius: 1, fontWeight: 600 }}>
                Batal
              </Button>
              {!catEditing && (
                <Button
                  onClick={handleCatSubmit}
                  disabled={false}
                  variant="outlined"
                  color="primary"
                  sx={{ borderRadius: 1, fontWeight: 600 }}
                >
                  Simpan &amp; Tambah Lagi
                </Button>
              )}
              <Button
                variant="contained"
                onClick={handleCatSubmit}
                sx={{ borderRadius: 1, fontWeight: 650, px: 2.5 }}
              >
                {catEditing ? 'Simpan Perubahan' : 'Simpan Kategori'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Delete Confirm Dialog — Kategori Prospek */}
          <ConfirmDialog
            open={!!confirmDelCat}
            onClose={() => setConfirmDelCat(null)}
            onConfirm={executeDeleteCat}
            title="Hapus Kategori Prospek"
            message={`Data "${confirmDelCat?.name}" akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.`}
            confirmLabel="Hapus Permanen"
            confirmColor="error"
          />
        </>
      )}
    </Box>
  );
}
