import { z } from 'zod';

export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const SLUG_REGEX = /^[a-z0-9\-]+$/;

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'item';

export const safeId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`.replace(
    /[^a-zA-Z0-9_\-]/g,
    ''
  );

/**
 * Recursively removes undefined values from plain objects/arrays before writing
 * to Firestore, while preserving Date, Timestamp, and Firestore FieldValue sentinels.
 */
export function stripUndefined<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        clean[key] = stripUndefined(val);
      }
    }
    return clean as T;
  }
  return value;
}

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: z.string().trim().max(32),
  photoURL: z
    .string()
    .trim()
    .max(600)
    .refine(
      (val) => !val || val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/'),
      'Use a valid http(s) URL or local asset path'
    ),
  address: z.string().trim().max(240),
  city: z.string().trim().max(80),
  country: z.string().trim().max(80),
  postalCode: z.string().trim().max(24),
  newsletterOptIn: z.boolean(),
  notificationsOptIn: z.boolean(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  slug: z.string().trim().min(2).max(80).regex(SLUG_REGEX),
  description: z.string().trim().max(300),
  imageUrl: z
    .string()
    .trim()
    .max(600)
    .refine(
      (val) => !val || val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/'),
      'Image URL must start with https://, http://, or /'
    ),
  subcategories: z.array(z.string().trim().min(1).max(60)).max(24).optional(),
  displayOrder: z.number().min(0).max(1000),
  isActive: z.boolean(),
});

export const productSchema = z.object({
  sku: z.string().trim().min(2, 'SKU is required').max(40),
  name: z.string().trim().min(2, 'Product name is required').max(140),
  slug: z.string().trim().min(2).max(160).regex(SLUG_REGEX),
  categoryId: z.string().trim().min(1, 'Select a category').max(80).regex(ID_REGEX),
  subcategory: z.string().trim().max(80).optional(),
  brand: z.string().trim().max(80),
  shortDescription: z.string().trim().max(240),
  description: z.string().trim().max(2400),
  warranty: z.string().trim().max(160).optional(),
  price: z.number().min(0.01, 'Price must be greater than zero').max(1000000),
  compareAtPrice: z.number().min(0).max(1000000),
  stock: z.number().int().min(0).max(1000000),
  lowStockThreshold: z.number().int().min(0).max(10000),
  imageUrl: z.string().trim().max(600),
  isFeatured: z.boolean(),
  isBestSeller: z.boolean(),
  isNewArrival: z.boolean(),
  isActive: z.boolean(),
});

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Enter your full name').max(100),
  customerEmail: z.string().trim().email('Enter a valid email address').max(160),
  customerPhone: z.string().trim().min(6, 'Enter a reachable phone number').max(32),
  shippingAddress: z.string().trim().min(5, 'Enter your delivery street address').max(240),
  shippingCity: z.string().trim().min(2, 'Enter your city').max(80),
  shippingCountry: z.string().trim().min(2, 'Enter your country').max(80),
  shippingPostalCode: z.string().trim().max(24),
  paymentMethod: z.enum(['Cash on Delivery', 'Mobile Money', 'Bank Transfer']),
  paymentReference: z.string().trim().max(100).optional(),
});

export const contactSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(100),
  email: z.string().trim().email('Enter a valid email address').max(160),
  phone: z.string().trim().max(32),
  subject: z.string().trim().min(3, 'Enter a clear subject').max(140),
  message: z.string().trim().min(10, 'Please include at least 10 characters').max(2000),
  orderNumber: z.string().trim().max(40).optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(32).regex(/^[A-Z0-9_\-]+$/, 'Use uppercase letters, numbers, or hyphens'),
  description: z.string().trim().max(160),
  discountType: z.enum(['percent', 'fixed']),
  value: z.number().min(0.01).max(10000),
  minOrderAmount: z.number().min(0).max(100000),
  active: z.boolean(),
});

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(160),
  announcementText: z.string().trim().max(180),
  showAnnouncement: z.boolean(),
  supportEmail: z.string().trim().email().max(160),
  supportPhone: z.string().trim().max(32),
  whatsappNumber: z.string().trim().max(32),
  businessHours: z.string().trim().max(160),
  storeAddress: z.string().trim().max(200),
  currencySymbol: z.string().trim().min(1).max(8),
  freeShippingThreshold: z.number().min(0),
  standardShippingFee: z.number().min(0),
  taxRatePercent: z.number().min(0).max(50),
  codEnabled: z.boolean(),
  mobileMoneyEnabled: z.boolean(),
  bankTransferEnabled: z.boolean(),
  mobileMoneyInstructions: z.string().trim().max(300),
  bankAccountInfo: z.string().trim().max(300),
});

export const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().trim().min(8, 'Share at least a short sentence about the product').max(800),
});

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your email address.')
  .email('Please enter a valid email address.')
  .max(160, 'Email address is too long.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Please enter your password.'),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(100, 'Full name must be 100 characters or fewer.'),
    email: emailSchema,
    phone: z
      .string()
      .trim()
      .min(6, 'Please enter a valid phone number (at least 6 digits).')
      .max(32, 'Phone number must be 32 characters or fewer.')
      .regex(/^[+0-9()\s\-]+$/, 'Phone number can only include digits, spaces, +, -, and parentheses.'),
    password: z.string().min(6, 'Password must be at least 6 characters long.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export function isValidEmail(value: string): boolean {
  return emailSchema.safeParse(value).success;
}

export function formatCurrency(amount: number, symbol = '$'): string {
  return `${symbol}${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getAuthErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code) {
    console.error('[SomMarket Auth]', code, err);
  }
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/missing-email':
      return 'Please enter your email address.';
    case 'auth/missing-password':
      return 'Please enter your password.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact customer support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled for this project (auth/operation-not-allowed).';
    case 'auth/admin-restricted-operation':
      return 'This sign-in operation is restricted by the project configuration (auth/admin-restricted-operation).';
    case 'auth/configuration-not-found':
      return 'Authentication configuration was not found for this project (auth/configuration-not-found).';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Sign-in window was blocked by your browser. Please allow pop-ups and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for sign-in (auth/unauthorized-domain).';
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This password reset link is invalid or expired. Request a new one.';
    case 'auth/requires-recent-login':
      return 'Please sign out and sign back in before changing your password.';
    default: {
      const raw = err instanceof Error ? err.message : '';
      if (code && raw) {
        return `${raw.replace(/^Firebase:\s*/i, '')} (${code})`;
      }
      return raw || 'Authentication failed. Please try again.';
    }
  }
}

export function exportToCsv(filename: string, rows: Record<string, string | number | boolean>[]): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
