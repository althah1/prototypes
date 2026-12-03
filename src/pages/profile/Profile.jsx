import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';

import DetailGrid, { CardSectionHeader } from '../../components/ui/DetailGrid';
import PageHeader from '../../components/ui/PageHeader';
import StatusChip from '../../components/ui/StatusChip';
import { useAuth } from '../../store/AuthContext';
import { useDb } from '../../store/DbContext';
import { initials } from '../../utils/helpers';

const ROLE_LABELS = {
  admin: 'Administrator',
  supervisor: 'Supervisor',
  sales: 'Sales Lapangan',
  finance: 'Finance',
};

export default function Profile() {
  const { user, logout } = useAuth();
  const { db } = useDb();

  const salesRec = user?.salesId ? (db.sales || []).find((s) => s.id === user.salesId) : null;
  const areaRec = salesRec ? (db.areas || []).find((a) => a.id === salesRec.areaId) : null;

  if (!user) return null;

  const profileItems = [
    { label: 'Nama Lengkap', value: user.name },
    { label: 'Peran Akun', value: ROLE_LABELS[user.role] || user.role },
    { label: 'Status Akun', customNode: <StatusChip kind="active" status={user.status || 'active'} /> },
    { label: 'Email Login', value: user.email },
    { label: 'No. Telepon', value: user.phone || salesRec?.phone || '-' },
    ...(areaRec ? [{ label: 'Area Kerja', value: `${areaRec.code} — ${areaRec.name}` }] : []),
    { label: 'Waktu Login Terakhir', value: user.loginAt || '-' },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: 1040, mx: 0, marginLeft: 0 }}>
      <PageHeader
        title="Profil Pengguna"
        subtitle="Informasi akun aktif dan pengaturan keamanan kata sandi."
      />

      {/* Informasi Akun */}
      <Box sx={{ maxWidth: 560 }}>
        <Card
          elevation={0}
          sx={{
            borderRadius: 1.25,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <CardSectionHeader
            title="Informasi Akun"
            subtitle="Kredensial dan hak akses yang tercatat di sistem"
          />
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2.5 }}>
              <Avatar
                sx={{
                  width: 58,
                  height: 58,
                  bgcolor: 'primary.main',
                  fontWeight: 800,
                  fontSize: 20,
                  borderRadius: 1.25,
                  boxShadow: '0 4px 12px rgba(37,99,235,0.2)',
                }}
              >
                {initials(user.name)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h6" noWrap sx={{ fontWeight: 800, fontSize: '1.1rem' }}>
                  {user.name}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {ROLE_LABELS[user.role] || user.role}
                  </Typography>
                  <StatusChip kind="active" status={user.status || 'active'} />
                </Stack>
              </Box>
            </Stack>

            <DetailGrid items={profileItems} columns={1} />

            {/* Tombol Logout khusus Sales Mobile */}
            {user.role === 'sales' && (
              <Button
                variant="outlined"
                color="error"
                fullWidth
                startIcon={<LogoutRoundedIcon />}
                onClick={() => logout('Anda telah keluar dari sistem.')}
                sx={{ mt: 2.5, py: 1, borderRadius: 1.25, fontWeight: 650 }}
              >
                Keluar dari Akun
              </Button>
            )}
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
