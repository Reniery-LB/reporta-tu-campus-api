import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

let configured = false;

function ensureCloudinaryConfigured() {
  if (configured) {
    return;
  }

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });

  configured = true;
}

export interface UploadedImage {
  secureUrl: string;
  publicId: string;
}

export async function uploadReportPhoto(
  buffer: Buffer,
  institutionId: string,
): Promise<UploadedImage> {
  ensureCloudinaryConfigured();

  const safeFolder = institutionId.replace(/[^a-zA-Z0-9_-]/g, '') || 'general';

  return new Promise<UploadedImage>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `reporta-tu-campus/${safeFolder}`,
        resource_type: 'image',
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          reject(
            new Error(
              error?.message || 'No se pudo subir la fotografía al almacenamiento en la nube.',
            ),
          );
          return;
        }

        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function deleteReportPhoto(publicId?: string | null): Promise<void> {
  if (!publicId) {
    return;
  }

  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch {
    // Eliminación best-effort: no bloquea la respuesta si la imagen ya no existía en Cloudinary
  }
}
