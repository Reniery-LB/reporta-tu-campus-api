import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta la variable de entorno obligatoria: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  get databaseUrl() {
    return requireEnv('DATABASE_URL');
  },
  get jwtSecret() {
    return requireEnv('JWT_SECRET');
  },
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  cloudinary: {
    get cloudName() {
      return requireEnv('CLOUDINARY_CLOUD_NAME');
    },
    get apiKey() {
      return requireEnv('CLOUDINARY_API_KEY');
    },
    get apiSecret() {
      return requireEnv('CLOUDINARY_API_SECRET');
    },
  },
};
