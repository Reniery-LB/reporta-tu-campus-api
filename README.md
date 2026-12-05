# Reporta tu Campus — API REST (Backend)

API REST para la aplicación móvil **Reporta tu Campus**, desarrollada con **Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, bcrypt, JWT y Cloudinary**.

Cada usuario pertenece a una institución educativa seleccionada en el registro, y todos los listados y consultas de reportes están aislados por institución y protegidos mediante JWT.

## Requisitos previos

- Node.js v20 o superior
- Base de datos PostgreSQL (recomendado plan gratuito en [Neon](https://neon.tech/) o [Supabase](https://supabase.com/))
- Cuenta gratuita en [Cloudinary](https://cloudinary.com/) para almacenamiento externo de fotografías (sin Base64 ni archivos locales)

## Instalación local

1. Instala dependencias:

```bash
npm install
```

2. Crea tu `.env` a partir de `.env.example` (nunca subas `.env` a Git):

```powershell
Copy-Item .env.example .env
```

3. Completa en `.env`:
   - `DATABASE_URL` (cadena de conexión de Neon/Supabase)
   - `JWT_SECRET` (secreto largo y aleatorio)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

4. Genera el cliente de Prisma y crea las tablas en PostgreSQL:

```bash
npx prisma generate
npx prisma db push
```

5. Inicia el servidor en modo desarrollo:

```bash
npm run dev
```

Verifica que responde entrando a `http://localhost:3000/health`.

## Endpoints

| Método | Ruta | Protección | Descripción |
|---|---|---|---|
| `GET` | `/health` | Pública | Verificación de estado del servidor |
| `GET` | `/institutions` | Pública | Catálogo neutral + instituciones registradas |
| `POST` | `/auth/register` *(alias `/register`)* | Pública | Crea usuario con contraseña cifrada (`bcrypt`) y devuelve `{ token, user }` |
| `POST` | `/auth/login` *(alias `/login`)* | Pública | Valida credenciales y devuelve `{ token, user }` |
| `GET` | `/auth/me` | JWT | Devuelve el perfil del usuario autenticado |
| `GET` | `/reports` | JWT | Lista reportes de la institución del usuario (filtros `?category=&status=`) |
| `GET` | `/reports/mine` | JWT | Lista reportes creados por el usuario autenticado |
| `GET` | `/reports/:id` | JWT | Consulta detalle de un reporte de la institución |
| `POST` | `/reports` | JWT | Crea reporte (`multipart/form-data` con campo `photo`), sube foto a Cloudinary y guarda la URL en Prisma |
| `PATCH` | `/reports/:id` | JWT + Autor | Actualiza `status` (`PENDING`, `IN_PROGRESS`, `RESOLVED`) |
| `DELETE` | `/reports/:id` | JWT + Autor | Elimina el reporte y limpia la imagen en Cloudinary |
