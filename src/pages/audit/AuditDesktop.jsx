import React, { useState, useMemo, useEffect } from 'react';
import {
  Box,
  Card,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Tooltip,
  Typography,
  Chip,
  TextField,
  MenuItem,
  Alert,
  Stack,
  Button,
} from '@mui/material';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DescriptionRoundedIcon from '@mui/icons-material/DescriptionRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import PageHeader from '../../components/ui/PageHeader';
import FilterToolbar from '../../components/ui/FilterToolbar';
import StatCard from '../../components/ui/StatCard';
import StatusChip from '../../components/ui/StatusChip';
import AuditDetailDialog from '../../components/audit/AuditDetailDialog';
import { useAuth } from '../../store/AuthContext';
import { useDb } from '../../store/DbContext';
import {
  QUESTION_TYPES,
  DEFAULT_AUDIT_TEMPLATE,
  getActiveAuditTemplate,
  getAuditTemplates,
  isTemplateLocked,
  exportAuditsCsv,
  exportAuditsExcel
} from '../../utils/auditUtils';
import { useToast } from '../../components/ui/ToastProvider';
import { nowStamp } from '../../utils/helpers';

function AuditTemplateManager({ open, onClose }) {
  const { db, mutate } = useDb();
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [templates, setTemplates] = useState([]);
  const [viewMode, setViewMode] = useState('list');
  const [currentTpl, setCurrentTpl] = useState(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    if (open) {
      setTemplates(getAuditTemplates(db));
      setViewMode('list');
      setCurrentTpl(null);
    }
  }, [open, db]);

  const activeTpl = templates.find((t) => t.status === 'active');

  const startCreate = () => {
    setFormName('');
    setFormDesc('');
    setQuestions([{ id: 'q_1', label: 'Poin Pemeriksaan 1', type: 'scale_3', weight: 1, required: true }]);
    setCurrentTpl(null);
    setViewMode('create');
  };

  const startEdit = (tpl) => {
    setCurrentTpl(tpl);
    setFormName(tpl.name || '');
    setFormDesc(tpl.description || '');
    setQuestions(Array.isArray(tpl.questions) ? structuredClone(tpl.questions) : []);
    setViewMode('edit');
  };

  const startView = (tpl) => {
    setCurrentTpl(tpl);
    setViewMode('detail');
  };

  const addQuestion = () => {
    const nextNum = questions.length + 1;
    setQuestions([...questions, { id: `q_${Date.now()}`, label: `Poin Pemeriksaan ${nextNum}`, type: 'scale_3', weight: 1, required: true }]);
  };

  const removeQuestion = (idx) => {
    if (questions.length <= 1) {
      toast('Kuesioner minimal harus memiliki 1 pertanyaan.', 'warning');
      return;
    }
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx, patch) => {
    setQuestions(questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const handleSave = () => {
    if (!formName.trim()) {
      toast('Nama template wajib diisi.', 'warning');
      return;
    }
    if (questions.some((q) => !q.label.trim())) {
      toast('Seluruh teks pertanyaan wajib diisi (tidak boleh kosong).', 'warning');
      return;
    }

    const nextVersion = (currentTpl?.version || 0) + 1;
    const now = nowStamp();
    const tplId = currentTpl?.id || Date.now();

    const payload = {
      id: tplId,
      code: `TPL-AUD-${String(tplId).padStart(3, '0')}`,
      name: formName.trim(),
      description: formDesc.trim(),
      version: nextVersion,
      status: viewMode === 'create' ? 'inactive' : (currentTpl?.status || 'inactive'),
      questions: structuredClone(questions),
      createdBy: user?.name || 'Admin',
      createdAt: currentTpl?.createdAt || now,
      updatedAt: now,
    };

    mutate((draft) => {
      if (!Array.isArray(draft.auditTemplates)) draft.auditTemplates = [];
      const existingIdx = draft.auditTemplates.findIndex((t) => t.id === tplId);
      if (existingIdx >= 0) {
        draft.auditTemplates[existingIdx] = payload;
      } else {
        draft.auditTemplates.push(payload);
      }
      if (viewMode === 'create' && !draft.auditTemplates.find((t) => t.status === 'active')) {
        payload.status = 'active';
      }
    });

    toast(`Template ${viewMode === 'create' ? 'dibuat' : 'diperbarui'} berhasil.`, 'success');
    setTemplates(getAuditTemplates(db));
    setViewMode('list');
    setCurrentTpl(null);
  };

  const handleSetActive = (tplId) => {
    mutate((draft) => {
      if (!Array.isArray(draft.auditTemplates)) return;
      draft.auditTemplates.forEach((t) => {
        t.status = t.id === tplId ? 'active' : 'inactive';
      });
    });
    toast('Template diatur sebagai aktif.', 'success');
    setTemplates(getAuditTemplates(db));
  };

  const handleDelete = (tplId) => {
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    const locked = isTemplateLocked(db, tpl);
    if (locked.locked) {
      toast(`Template tidak dapat dihapus karena sudah digunakan pada ${locked.auditCount} laporan audit dan ${locked.taskCount} tugas pending.`, 'error');
      return;
    }
    mutate((draft) => {
      if (!Array.isArray(draft.auditTemplates)) return;
      draft.auditTemplates = draft.auditTemplates.filter((t) => t.id !== tplId);
      if (!draft.auditTemplates.find((t) => t.status === 'active') && draft.auditTemplates.length > 0) {
        draft.auditTemplates[0].status = 'active';
      }
    });
    toast('Template dihapus.', 'success');
    setTemplates(getAuditTemplates(db));
  };

  const typeLabel = (type) => {
    const t = QUESTION_TYPES.find((q) => q.value === type);
    return t ? t.label : type;
  };

  if (viewMode === 'detail') {
    return (
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 1.5 } }}>
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid', borderColor: 'divider', px: { xs: 2, sm: 3 }, py: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Detail Template — {currentTpl?.name}
          <Chip
            size="small"
            variant={currentTpl?.status === 'active' ? 'filled' : 'outlined'}
            color={currentTpl?.status === 'active' ? 'success' : 'default'}
            label={currentTpl?.status === 'active' ? 'AKTIF' : 'NONAKTIF'}
            sx={{ fontWeight: 700 }}
          />
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>Kode Template</Typography>
            <Typography variant="caption" color="text.seconded" sx={{  }}>{currentTpl?.code}</Typography>
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>Deskripsi</Typography>
            <Typography variant="body2" color="text.secondary">{currentTpl?.description || '-'}</Typography>
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>Versi</Typography>
            <Typography variant="body2">v{currentTpl?.version}</Typography>
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>Dibuat Oleh</Typography>
            <Typography variant="body2">{currentTpl?.createdBy || '-'}</Typography>
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>Tanggal Dibuat</Typography>
            <Typography variant="body2">{currentTpl?.createdAt || '-'}</Typography>
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>Terakhir Diubah</Typography>
            <Typography variant="body2">{currentTpl?.updatedAt || '-'}</Typography>
          </Box>

          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, mt: 2 }}>
            Daftar Pertanyaan ({currentTpl?.questions?.length || 0} poin)
          </Typography>
          <Stack spacing={1.5}>
            {(currentTpl?.questions || []).map((q, idx) => (
              <Box key={q.id || idx} sx={{ p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="body2" fontWeight={700}>Poin #{idx + 1}</Typography>
                  <Chip size="small" label={typeLabel(q.type)} sx={{ fontSize: '0.65rem', borderRadius: 1 }} />
                </Stack>
                <Typography fontWeight={600}>{q.label}</Typography>
                {Number(q.weight) > 1 && <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25 }}>Bobot: {q.weight}x</Typography>}
                {q.required !== false && <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25 }}>Wajib diisi</Typography>}
              </Box>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider', justifyContent: 'flex-end', gap: 1.5 }}>
          {isAdmin && (
            <Button variant="outlined" color="inherit" onClick={() => startEdit(currentTpl)} sx={{ borderRadius: 1 }}>
              Ubah Template
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="contained"
              color={currentTpl?.status === 'active' ? 'default' : 'primary'}
              onClick={() => handleSetActive(currentTpl?.id)}
              disabled={currentTpl?.status === 'active'}
              sx={{ borderRadius: 1, fontWeight: 700 }}
            >
              {currentTpl?.status === 'active' ? 'Sudah Aktif' : 'Set Aktif'}
            </Button>
          )}
          {isAdmin && (
            <Button color="error" variant="outlined" onClick={() => handleDelete(currentTpl?.id)} sx={{ borderRadius: 1 }}>
              Hapus Template
            </Button>
          )}
          <Button onClick={() => setViewMode('list')} variant="outlined" color="inherit" sx={{ borderRadius: 1 }}>
            Kembali ke Daftar
          </Button>
          <Button onClick={onClose} variant="outlined" color="inherit" sx={{ borderRadius: 1 }}>
            Tutup
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  if (viewMode === 'edit' || viewMode === 'create') {
    const isEdit = viewMode === 'edit';
    return (
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 1.5 } }}>
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid', borderColor: 'divider', px: { xs: 2, sm: 3 }, py: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {isEdit ? 'Ubah Template Audit' : 'Buat Template Baru'}
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>
          <Alert severity="info" sx={{ mb: 2.5, borderRadius: 1.5 }}>
            Pertanyaan yang disusun akan langsung berlaku untuk seluruh sales saat melakukan audit toko.
          </Alert>
          <Stack spacing={2} sx={{ mb: 3 }}>
            <TextField
              label="Nama Template Audit *"
              size="small"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              fullWidth
              required
            />
            <TextField
              label="Keterangan / Panduan Singkat"
              size="small"
              multiline
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              fullWidth
            />
          </Stack>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>
            Daftar Pertanyaan Pemeriksaan ({questions.length} poin)
          </Typography>
          <Stack spacing={2}>
            {questions.map((q, idx) => (
              <Box key={q.id || idx} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: 'background.paper' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Typography variant="body2" fontWeight={700}>Poin #{idx + 1}</Typography>
                  <IconButton size="small" color="error" onClick={() => removeQuestion(idx)} disabled={questions.length <= 1} title="Hapus pertanyaan">
                    <DeleteRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
                <Stack spacing={1.5}>
                  <TextField
                    label="Teks Pertanyaan / Aspek yang Diperiksa *"
                    size="small"
                    value={q.label}
                    onChange={(e) => updateQuestion(idx, { label: e.target.value })}
                    fullWidth
                    required
                  />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField
                      select
                      label="Pilihan Jawaban *"
                      size="small"
                      value={q.type || 'scale_3'}
                      onChange={(e) => updateQuestion(idx, { type: e.target.value })}
                      sx={{ flex: 1.5 }}
                    >
                      {QUESTION_TYPES.map((t) => (
                        <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      label="Tingkat Kepentingan *"
                      size="small"
                      value={q.weight || 1}
                      onChange={(e) => updateQuestion(idx, { weight: Number(e.target.value) })}
                      sx={{ flex: 0.9 }}
                    >
                      <MenuItem value={1}>Normal (1x)</MenuItem>
                      <MenuItem value={2}>Penting (2x)</MenuItem>
                      <MenuItem value={3}>Kritis (3x)</MenuItem>
                    </TextField>
                    <FormControlLabel
                      control={
                        <Switch size="small" checked={q.required !== false} onChange={(e) => updateQuestion(idx, { required: e.target.checked })} />
                      }
                      label="Wajib Diisi"
                      sx={{ ml: 1 }}
                    />
                  </Stack>
                </Stack>
              </Box>
            ))}
          </Stack>
          <Button startIcon={<AddRoundedIcon />} onClick={addQuestion} variant="outlined" sx={{ mt: 2, borderRadius: 1 }}>
            Tambah Poin Pertanyaan
          </Button>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider', justifyContent: 'flex-end', gap: 1.5 }}>
          <Button onClick={() => setViewMode('list')} variant="outlined" color="inherit" sx={{ borderRadius: 1 }}>
            Batal
          </Button>
          <Button variant="contained" color="primary" onClick={handleSave} sx={{ fontWeight: 700 }}>
            {isEdit ? 'Simpan Perubahan Template' : 'Simpan Template Baru'}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 1.5 } }}>
      <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid', borderColor: 'divider', px: { xs: 2, sm: 3 }, py: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        Manajemen Template Audit
        {isAdmin && (
          <Button variant="outlined" size="small" startIcon={<AddRoundedIcon />} onClick={startCreate} sx={{ borderRadius: 1, fontWeight: 700, textTransform: 'none' }}>
            Buat Template Baru
          </Button>
        )}
      </DialogTitle>
      <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>
        {templates.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="body2">Belum ada template audit. {isAdmin && 'Klik tombol di kanan atas untuk membuat template baru.'}</Typography>
          </Box>
        ) : (
          <Table size="small" sx={{ width: '100%', border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
            <TableHead sx={{ bgcolor: 'action.hover' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Nama Template</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Kode</TableCell>
                <TableCell sx={{ fontWeight: 700, align: 'center' }}>Versi</TableCell>
                <TableCell sx={{ fontWeight: 700, align: 'center' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700, align: 'center' }}>Pertanyaan</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Terakhir Diubah</TableCell>
                <TableCell sx={{ fontWeight: 700, align: 'right' }}>Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {templates.map((tpl) => {
                const locked = isTemplateLocked(db, tpl);
                return (
                  <TableRow key={tpl.id} hover sx={{ cursor: 'pointer', transition: 'background-color 0.15s ease', '&:hover': { bgcolor: 'action.hover' } }} onClick={() => startView(tpl)}>
                    <TableCell sx={{ fontWeight: 600 }}>{tpl.name}</TableCell>
                    <TableCell sx={{ fontSize: 12.5 }}>{tpl.code}</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600 }}>v{tpl.version}</TableCell>
                    <TableCell align="center">
                      <StatusChip kind="active" status={tpl.status} size="small" />
                    </TableCell>
                    <TableCell align="center">{tpl.questions?.length || 0}</TableCell>
                    <TableCell sx={{ fontSize: 12.5 }}>{tpl.updatedAt || '-'}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                        <Tooltip title="Detail">
                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); startView(tpl); }} sx={{ '&:hover': { color: 'primary.main' } }}>
                            <VisibilityRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {isAdmin && (
                          <>
                            <Tooltip title="Ubah">
                              <IconButton size="small" onClick={(e) => { e.stopPropagation(); startEdit(tpl); }} sx={{ '&:hover': { color: 'primary.main' } }}>
                                <EditRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title={tpl.status === 'active' ? 'Sudah Aktif' : 'Set sebagai Aktif'}>
                              <IconButton
                                size="small"
                                onClick={(e) => { e.stopPropagation(); handleSetActive(tpl.id); }}
                                sx={{ color: tpl.status === 'active' ? 'success.main' : 'text.secondary', '&:hover': { color: tpl.status === 'active' ? 'success.dark' : 'primary.main' } }}
                              >
                                {tpl.status === 'active' ? <CheckCircleRoundedIcon fontSize="small" /> : <RadioButtonUncheckedRoundedIcon fontSize="small" />}
                              </IconButton>
                            </Tooltip>
                            {!locked.locked ? (
                              <Tooltip title="Hapus">
                                <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); handleDelete(tpl.id); }}>
                                  <DeleteRoundedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            ) : (
                              <IconButton size="small" color="error" disabled title="Tidak dapat dihapus (sudah digunakan)" sx={{ color: 'text.disabled' }}>
                                <DeleteRoundedIcon fontSize="small" />
                              </IconButton>
                            )}
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider', justifyContent: 'flex-end', gap: 1.5 }}>
        <Button onClick={onClose} variant="outlined" color="inherit" sx={{ borderRadius: 1 }}>
          Tutup
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AuditDesktop() {
  const { db, update } = useDb();
  const { user } = useAuth();
  const { toast } = useToast();

  const isSupervisor = user.role === 'supervisor';
  const canView = isSupervisor || user.role === 'admin';

  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [search, setSearch] = useState('');
  const [filterKategori, setFilterKategori] = useState('all');
  const [filterLead, setFilterLead] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [detailId, setDetailId] = useState(null);

  if (!canView) {
    return (
      <Alert severity="error">
        Akses ditolak — modul <b>Audit &amp; Survey</b> hanya dapat diakses oleh <b>Supervisor &amp; Admin</b>.
      </Alert>
    );
  }

  const audits = (db.audits || []).slice().reverse();
  const categories = (db.prospectCategories || []).map((c) => c.name);

  const auditList = db.audits || [];
  const avgScore = auditList.length
    ? Math.round(auditList.reduce((acc, a) => acc + (Number(a.score) || 0), 0) / auditList.length)
    : 0;
  const primaCount = auditList.filter((a) => (a.score || 0) >= 75).length;
  const cukupCount = auditList.filter((a) => (a.score || 0) >= 50 && (a.score || 0) < 75).length;
  const kurangCount = auditList.filter((a) => (a.score || 0) < 50).length;

  const salesName = (id) => (db.sales || []).find((s) => s.id === id)?.name || '-';
  const outletName = (id) => (db.outlets || []).find((o) => o.id === id)?.name || '-';
  const catOf = (id) => (db.prospectCategories || []).find((c) => c.id === Number(id));

  const handleExportCsv = () => {
    const count = exportAuditsCsv(db, filteredList);
    toast(`${count} data audit berhasil diekspor ke format CSV.`, 'success');
  };

  const handleExportExcel = () => {
    const count = exportAuditsExcel(db, filteredList);
    toast(`${count} data audit berhasil diekspor ke Microsoft Excel (.xls).`, 'success');
  };

  const filteredList = useMemo(() => {
    return audits.filter((a) => {
      const matchSearch =
        !search ||
        (a.no && a.no.toLowerCase().includes(search.toLowerCase())) ||
        (outletName(a.outletId) && outletName(a.outletId).toLowerCase().includes(search.toLowerCase())) ||
        (salesName(a.salesId) && salesName(a.salesId).toLowerCase().includes(search.toLowerCase()));

      const matchKategori = filterKategori === 'all' || !filterKategori || catOf(a.categoryId)?.name === filterKategori;
      const matchLead = filterLead === 'all' || !filterLead || a.prospectStatus === filterLead;

      return matchSearch && matchKategori && matchLead;
    });
  }, [audits, search, filterKategori, filterLead]);

  const paginatedList = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredList.slice(start, start + rowsPerPage);
  }, [filteredList, page, rowsPerPage]);

  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const handleResetFilter = () => {
    setSearch('');
    setFilterKategori('all');
    setFilterLead('all');
    setPage(0);
  };

  const handleSaveClassification = (auditId, newStatus, newCatatan) => {
    if (update) {
      update('audits', auditId, { prospectStatus: newStatus, note: newCatatan });
    }
  };

  const detailAudit = (db.audits || []).find((a) => a.id === detailId);

  return (
    <Box sx={{ width: '100%' }}>
      <PageHeader
        title="Audit & Kualifikasi Toko"
        subtitle="Verifikasi hasil audit toko fisik, kuesioner dinamis, dan kualifikasi prospek sales"
        action={
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<DownloadRoundedIcon />}
              onClick={handleExportCsv}
              sx={{ borderRadius: 1 }}
            >
              Ekspor CSV
            </Button>
            <Button
              variant="outlined"
              startIcon={<DownloadRoundedIcon />}
              onClick={handleExportExcel}
              sx={{ borderRadius: 1 }}
            >
              Ekspor Excel
            </Button>
            {canView && (
              <Button
                variant="contained"
                startIcon={<TuneRoundedIcon />}
                onClick={() => setTemplateDialogOpen(true)}
                sx={{ borderRadius: 1, fontWeight: 700 }}
              >
                Form Builder
              </Button>
            )}
          </Stack>
        }
      />

      {/* Stat Cards Row — 1:1 standar modul Quotation & Entry Order */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 1.5, mb: 2.5 }}>
        <StatCard icon={<DescriptionRoundedIcon />} value={auditList.length} label="Total Laporan Audit" />
        <StatCard icon={<ScheduleRoundedIcon />} value={primaCount} label="Kelayakan Prima" color="success" />
        <StatCard icon={<CheckCircleOutlineRoundedIcon />} value={cukupCount} label="Kelayakan Cukup" color="warning" />
        <StatCard icon={<ErrorOutlineRoundedIcon />} value={kurangCount} label="Perlu Evaluasi" color="error" />
        <StatCard icon={<AttachMoneyRoundedIcon />} value={avgScore} label="Rata-rata Skor" />
      </Box>

      {/* Toolbar Filter Standar (Tanpa Pembungkus Card) */}
      <FilterToolbar
        searchPlaceholder="Cari no. audit, outlet, atau sales…"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        shownCount={filteredList.length}
        totalCount={audits.length}
        unitLabel="audit"
        hasActiveFilter={search !== '' || filterKategori !== 'all' || filterLead !== 'all'}
        onReset={handleResetFilter}
      >
        <TextField
          size="small"
          select
          label="Kategori Toko"
          value={filterKategori}
          onChange={(e) => { setFilterKategori(e.target.value); setPage(0); }}
          sx={{ width: 165 }}
        >
          <MenuItem value="all">Semua Kategori</MenuItem>
          {categories.map((k) => (
            <MenuItem key={k} value={k}>
              {k}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          size="small"
          select
          label="Status Prospek"
          value={filterLead}
          onChange={(e) => { setFilterLead(e.target.value); setPage(0); }}
          sx={{ width: 175 }}
        >
          <MenuItem value="all">Semua Status</MenuItem>
          <MenuItem value="Prospek">Prospek</MenuItem>
          <MenuItem value="Follow Up">Follow Up</MenuItem>
          <MenuItem value="Negosiasi">Negosiasi</MenuItem>
          <MenuItem value="Disetujui">Disetujui</MenuItem>
          <MenuItem value="Ditolak">Ditolak</MenuItem>
        </TextField>
      </FilterToolbar>

      {/* Tabel Data Audit */}
      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, width: 70, textAlign: 'left' }}>No Audit</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Tanggal &amp; Waktu</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Sales</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Outlet</TableCell>
                <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Skor</TableCell>
                <TableCell sx={{ fontWeight: 700, align: 'center' }}>Foto</TableCell>
                <TableCell sx={{ fontWeight: 700, align: 'center' }}>Selisih Stok</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Kategori</TableCell>
                <TableCell sx={{ fontWeight: 700, width: 70, textAlign: 'center' }}>Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                    Tidak ada data audit yang sesuai dengan filter pencarian.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((a) => {
                  const dev = (a.stocks || []).reduce((s, x) => s + Math.abs(x.diff || 0), 0);
                  const cat = catOf(a.categoryId);
                  return (
                    <TableRow
                      hover
                      key={a.id}
                      sx={{
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                      onClick={() => setDetailId(a.id)}>
                      <TableCell sx={{ fontSize: 13, whiteSpace: 'nowrap', textAlign: 'left' }}>{a.no}</TableCell>
                      <TableCell sx={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                        {a.date}{' '}
                        <Typography component="span" variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                          ({a.time || (a.createdAt ? a.createdAt.slice(11, 16) : '09:00')})
                        </Typography>
                      </TableCell>
                      <TableCell>{salesName(a.salesId)}</TableCell>
                      <TableCell>{outletName(a.outletId)}</TableCell>
                      <TableCell sx={{ textAlign: 'center' }}>{a.score || 0}/100</TableCell>
                      <TableCell align="center">{a.photos ? a.photos.length : 0}</TableCell>
                      <TableCell sx={{ textAlign: 'center' }}>{dev}</TableCell>
                      <TableCell>{cat?.name || '-'}</TableCell>
                      <TableCell sx={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="Detail">
                          <IconButton size="small" onClick={() => setDetailId(a.id)}>
                            <VisibilityRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component="div"
          count={filteredList.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Baris per halaman:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} dari ${count}`}
        />
      </Card>

      {/* Modal Detail & Kualifikasi Prospek */}
      <AuditDetailDialog
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        audit={detailAudit}
        canClassify={isSupervisor}
        onSaveClassification={handleSaveClassification}
      />

      {/* Modal Dynamic Form Builder */}
      <AuditTemplateManager
        open={templateDialogOpen}
        onClose={() => setTemplateDialogOpen(false)}
      />
    </Box>
  );
}
