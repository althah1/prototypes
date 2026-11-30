import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Stack,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Alert,
  Chip,
  Dialog,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import DomainRoundedIcon from '@mui/icons-material/DomainRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import MapRoundedIcon from '@mui/icons-material/MapRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import MailRoundedIcon from '@mui/icons-material/MailRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import PageHeader from '../../components/ui/PageHeader';
import { ModalHeader } from '../../components/ui/DetailGrid';
import { useDb } from '../../store/DbContext';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../components/ui/ToastProvider';

export default function Perusahaan() {
  const { user } = useAuth();
  const { db, update, insert } = useDb();
  const { toast } = useToast();
  const readOnly = user?.role === 'finance' || user?.role === 'supervisor';

  const companyList = db.companies || [];
  const company = companyList[0] || {
    id: 1,
    name: 'PT Distribusi Nusantara',
    npwp: '01.234.567.8-901.000',
    address: 'Jl. Malioboro No. 52, Yogyakarta 55271',
    phone: '0274-555123',
    email: 'info@distribusinusantara.co.id',
    status: 'active'
  };

  const [openModal, setOpenModal] = useState(false);
  const [formData, setFormData] = useState({ ...company });

  const handleOpenEdit = () => {
    setFormData({ ...company });
    setOpenModal(true);
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast('Nama Perusahaan wajib diisi!', 'warning');
      return;
    }

    if (companyList.length > 0) {
      update('companies', company.id, formData);
    } else {
      insert('companies', formData);
    }

    toast('Profil legal perusahaan berhasil diperbarui.', 'success');
    setOpenModal(false);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <PageHeader
        title="Master Data — Perusahaan"
        subtitle="Identitas legal perusahaan resmi untuk kop dokumen Quotation, Sales Order, dan Invoice"
        icon={DomainRoundedIcon}
        action={
          !readOnly && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<EditRoundedIcon />}
              onClick={handleOpenEdit}
              sx={{ borderRadius: 1, fontWeight: 700, textTransform: 'none' }}
            >
              Ubah Profil Perusahaan
            </Button>
          )
        }
      />

      <Card elevation={0} sx={{ width: '100%', maxWidth: 800, borderRadius: 1.5, border: '1px solid', borderColor: 'divider', mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" spacing={2.5} alignItems="center" sx={{ mb: 3 }}>
            <Avatar variant="rounded" sx={{ width: 68, height: 68, borderRadius: 1.5, bgcolor: 'primary.main', color: '#fff' }}>
              <DomainRoundedIcon sx={{ fontSize: 36 }} />
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>{company.name}</Typography>
              <Chip size="small" variant="outlined" color="primary" label="Identitas Resmi Dokumen SFA" sx={{ borderRadius: '6px', mt: 0.5, fontWeight: 600 }} />
            </Box>
          </Stack>

          <List dense disablePadding>
            {[
              { icon: <BadgeRoundedIcon fontSize="small" />, label: 'Nomor Pokok Wajib Pajak (NPWP)', value: company.npwp || '-' },
              { icon: <MapRoundedIcon fontSize="small" />, label: 'Alamat Kantor Pusat', value: company.address || '-' },
              { icon: <PhoneRoundedIcon fontSize="small" />, label: 'Nomor Telepon / Kontak', value: company.phone || '-' },
              { icon: <MailRoundedIcon fontSize="small" />, label: 'Email Resmi Perusahaan', value: company.email || '-' },
            ].map((r) => (
              <ListItem key={r.label} disableGutters sx={{ py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
                <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}>{r.icon}</ListItemIcon>
                <ListItemText
                  primary={r.label}
                  secondary={r.value}
                  primaryTypographyProps={{ variant: 'caption', color: 'text.secondary', fontWeight: 600 }}
                  secondaryTypographyProps={{ sx: { fontWeight: 700, fontSize: '0.9rem', color: 'text.primary', mt: 0.25 } }}
                />
              </ListItem>
            ))}
          </List>

          <Alert severity="info" sx={{ mt: 3, borderRadius: 1 }} icon={<InfoRoundedIcon fontSize="small" />}>
            Identitas ini otomatis disinkronkan ke seluruh <strong>Kop Dokumen Resmi Quotation &amp; Invoice</strong>. Rekening bank pembayaran dikelola terpisah pada modul <strong>Master Data → Bank</strong>.
          </Alert>
        </CardContent>
      </Card>

      <Dialog
        open={openModal}
        onClose={() => setOpenModal(false)}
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
          title="Ubah Profil Legal Perusahaan"
          subtitle="Perbarui identitas resmi perusahaan yang dipakai pada kop dokumen"
        />
        <DialogContent dividers sx={{ overflowX: 'hidden', p: { xs: 2, sm: 3 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2,
            }}
          >
            <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
              <TextField
                size="small"
                label="Nama Resmi Perusahaan *"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                fullWidth
                required
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
              <TextField
                size="small"
                label="NPWP Perusahaan"
                value={formData.npwp || ''}
                onChange={(e) => setFormData({ ...formData, npwp: e.target.value })}
                placeholder="Contoh: 01.234.567.8-901.000"
                fullWidth
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
              <TextField
                size="small"
                label="Nomor Telepon / Hotline"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
              <TextField
                size="small"
                label="Email Resmi Perusahaan"
                type="email"
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', sm: '1 / -1' } }}>
              <TextField
                size="small"
                label="Alamat Lengkap Kantor Pusat"
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                multiline
                rows={3}
                fullWidth
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, justifyContent: 'flex-end', gap: 1.25 }}>
          <Button onClick={() => setOpenModal(false)} variant="outlined" color="inherit" sx={{ borderRadius: 1, fontWeight: 600 }}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            sx={{ borderRadius: 1, fontWeight: 650, px: 2.5 }}
          >
            Simpan Perubahan
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
