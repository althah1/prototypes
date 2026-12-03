import { createContext, useCallback, useContext, useState } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import IconButton from '@mui/material/IconButton';

const ToastContext = createContext({ toast: () => {} });

const SEVERITY_COLORS = {
  success: { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0', icon: CheckCircleRoundedIcon },
  error:   { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', icon: ErrorRoundedIcon },
  warning: { bg: '#fffbeb', color: '#b45309', border: '#fde68a', icon: WarningAmberRoundedIcon },
  info:    { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', icon: InfoRoundedIcon },
};

/* Pemakaian: const { toast } = useToast(); toast('Pesan', 'success'|'error'|'warning'|'info'); */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, severity = 'info', duration = 3400) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, severity, duration }]);
  }, []);

  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {toasts.map((t) => {
        const style = SEVERITY_COLORS[t.severity] || SEVERITY_COLORS.info;
        const Icon = style.icon;
        return (
          <Snackbar
            key={t.id}
            open
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            autoHideDuration={t.duration}
            onClose={() => dismiss(t.id)}
            SnackbarContentProps={{
              sx: {
                px: 0,
                py: 0,
                minWidth: 280,
                maxWidth: 420,
              },
            }}
          >
            <Alert
              severity={t.severity}
              variant="filled"
              onClose={() => dismiss(t.id)}
              icon={<Icon fontSize="small" />}
              action={
                <IconButton
                  size="small"
                  onClick={() => dismiss(t.id)}
                  sx={{
                    color: style.color,
                    '&:hover': { bgcolor: 'transparent' },
                    p: 0.5,
                    ml: -1,
                  }}
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              }
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 0.5,
                px: 0.8,
                py: 0.25,
                borderRadius: 1,
                border: '1px solid',
                borderColor: style.border,
                bgcolor: style.bg,
                boxShadow: 'none',
                minWidth: 280,
                maxWidth: 420,
                '& .MuiAlert-message': {
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  lineHeight: 1.2,
                  letterSpacing: '0.01em',
                  userSelect: 'none',
                  color: style.color,
                  mr: 0.5,
                },
                '& .MuiAlert-icon': {
                  color: style.color,
                  mr: 0.25,
                },
              }}
            >
              {t.message}
            </Alert>
          </Snackbar>
        );
      })}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
