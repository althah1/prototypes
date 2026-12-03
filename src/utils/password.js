import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/* Hash plain text password menggunakan bcrypt */
export const hashPassword = async (plain) => {
  return bcrypt.hash(plain, SALT_ROUNDS);
};

/* Verifikasi plain text password terhadap hash yang tersimpan */
export const verifyPassword = async (plain, stored) => {
  if (!stored) return false;
  /* Jika tersimpan sebagai hash bcrypt (diawali $2) */
  if (String(stored).startsWith('$2')) {
    return bcrypt.compare(plain, stored);
  }
  /* Fallback: plain text (data lama) — bandingkan langsung */
  return String(stored) === String(plain);
};

/* Deteksi apakah password tersimpan dalam bentuk hash bcrypt */
export const isHashed = (stored) => {
  return Boolean(stored) && String(stored).startsWith('$2');
};
