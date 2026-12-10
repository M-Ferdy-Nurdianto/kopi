export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message, details) => new ApiError(400, message, details);
export const unauthorized = (message = 'Sesi berakhir. Silakan masuk kembali.') =>
  new ApiError(401, message);
export const forbidden = (message = 'Kamu tidak punya akses ke halaman ini.') =>
  new ApiError(403, message);
export const notFound = (message = 'Data tidak ditemukan.') => new ApiError(404, message);

/** Await an async route handler and forward rejections to the error middleware. */
export const ah = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function errorHandler(error, req, res, _next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: { message: error.message, details: error.details ?? null },
    });
  }

  if (error?.name === 'ZodError') {
    const issue = error.issues?.[0];
    const field = issue?.path?.join('.');
    return res.status(422).json({
      error: {
        message: field ? `${field}: ${issue.message}` : 'Data yang dikirim tidak valid.',
        details: error.issues ?? null,
      },
    });
  }

  if (error?.name === 'MulterError') {
    const message =
      error.code === 'LIMIT_FILE_SIZE' ? 'Ukuran gambar maksimal 5 MB.' : 'Upload gambar gagal.';
    return res.status(400).json({ error: { message } });
  }

  if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: { message: 'Data dengan nilai unik tersebut sudah ada.' } });
  }

  console.error('[api] unhandled error:', error);
  return res.status(500).json({ error: { message: 'Terjadi kesalahan pada server.' } });
}
