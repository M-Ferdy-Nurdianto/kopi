import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'minimal 3 karakter')
  .max(32, 'maksimal 32 karakter')
  .regex(/^[a-zA-Z0-9._-]+$/, 'hanya huruf, angka, titik, garis bawah, dan strip');

export const passwordSchema = z
  .string()
  .min(6, 'minimal 6 karakter')
  .max(128, 'maksimal 128 karakter');

export const nameSchema = z.string().trim().min(2, 'minimal 2 karakter').max(80, 'maksimal 80 karakter');

export const idSchema = z.string().trim().min(1).max(64);

export const isoDateSchema = z.string().refine(
  (value) => !Number.isNaN(Date.parse(value)),
  'format tanggal tidak valid',
);

export const boolSchema = z.boolean().default(false);

export const menuSchema = z.object({
  name: z.string().trim().min(2, 'minimal 2 karakter').max(80, 'maksimal 80 karakter'),
  category: z.string().trim().min(2, 'minimal 2 karakter').max(40, 'maksimal 40 karakter'),
  price: z.number().int('harga harus bilangan bulat').min(0, 'harga tidak boleh negatif').max(10_000_000),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) => value === '' || value.startsWith('/uploads/') || /^https?:\/\//i.test(value),
      'URL gambar harus diawali http(s):// atau berupa upload lokal',
    )
    .nullable()
    .optional(),
  isAvailable: boolSchema.optional().default(true),
  isBestSeller: boolSchema.optional().default(false),
});

export const locationSchema = z.object({
  name: z.string().trim().min(2, 'minimal 2 karakter').max(80),
  address: z.string().trim().max(160).default(''),
  hours: z.string().trim().max(120).default(''),
});

export const storeSettingsSchema = z.object({
  whatsappNumber: z
    .string()
    .trim()
    .min(8, 'nomor WhatsApp terlalu pendek')
    .max(20)
    .regex(/^[0-9+\-\s()]+$/, 'nomor WhatsApp hanya boleh berisi angka dan tanda +'),
  openingHours: z.string().trim().max(160).default(''),
  locations: z.array(locationSchema).max(30, 'maksimal 30 lokasi').default([]),
});

export const orderItemSchema = z.object({
  menuId: idSchema,
  quantity: z.number().int().min(1, 'jumlah minimal 1').max(99, 'jumlah maksimal 99'),
});

export const createOrderSchema = z.object({
  paymentMethod: z.enum(['cash', 'qris']),
  cashReceived: z.number().int().min(0).max(100_000_000).nullable().optional(),
  items: z.array(orderItemSchema).min(1, 'keranjang masih kosong').max(50),
});

export const voidOrderSchema = z.object({
  reason: z.string().trim().min(5, 'alasan void minimal 5 karakter').max(240, 'alasan maksimal 240 karakter'),
});

export function normalizeWhatsapp(value) {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits.startsWith('8') ? `62${digits}` : digits;
}
