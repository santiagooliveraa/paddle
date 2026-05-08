# Paddle · Brand HQ

Centro de mando de la marca **Paddle** — un sitio personal para guardar y
organizar todo el material del proyecto: inspiración, brand, producto,
contratos, proveedores, marketing, ventas, finanzas, reuniones y roadmap.

> Stack: **Next.js 16** (App Router) + **TypeScript** + **Tailwind v4** + **Supabase** (auth + DB + storage).

---

## Estado actual

Esqueleto funcional listo. Falta conectar Supabase para que la auth, la base
de datos y la subida de archivos sean reales. Por ahora el dashboard muestra
datos mock para validar el diseño.

- ✅ Layout, sidebar, dashboard
- ✅ 10 secciones con placeholder
- ✅ Tipografía, paleta y tokens de diseño
- 🟡 Supabase (cliente listo, falta crear el proyecto)
- ⏳ Auth (login + invitar a tu socio)
- ⏳ Subida de archivos + grid view
- ⏳ Notas, reuniones, tareas
- ⏳ Búsqueda global

---

## Configuración inicial — paso a paso

### 1. Instalar dependencias

```powershell
cd C:\Users\Santi\paddle-app
npm install
```

### 2. Crear el proyecto en Supabase

1. Ve a <https://supabase.com> → **Sign up** (o login).
2. **New project**:
   - Nombre: `paddle`
   - Region: la más cercana (ej. `East US (North Virginia)` si estás en Miami)
   - Database password: genera una fuerte y guárdala en tu gestor de contraseñas.
3. Espera ~2 minutos a que termine de provisionar.
4. En el panel del proyecto, ve a **Project Settings → API**. Copia:
   - `Project URL` → será tu `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → será tu `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` → será tu `SUPABASE_SERVICE_ROLE_KEY`

### 3. Configurar variables de entorno

```powershell
Copy-Item .env.example .env.local
```

Edita `.env.local` y pega los tres valores que copiaste.

### 4. Ejecutar las migraciones SQL

1. En Supabase, abre **SQL Editor → New query**.
2. Copia el contenido de [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. Pégalo y dale a **Run**.

Esto crea las tablas (`profiles`, `files`, `notes`, `meetings`, `tasks`),
las políticas de seguridad (RLS) y el bucket de almacenamiento `paddle`.

### 5. Crear tu cuenta de usuario

1. En Supabase, ve a **Authentication → Users → Add user**.
2. Crea tu cuenta con email + contraseña.
3. (Opcional) Repite el paso para invitar a tu socio.

### 6. Arrancar la app

```powershell
npm run dev
```

Abre <http://localhost:3000>.

---

## Estructura del código

```
paddle-app/
├── app/
│   ├── layout.tsx              # Root layout (fuentes, html)
│   ├── globals.css             # Tokens de diseño + Tailwind v4
│   └── (app)/                  # Route group con sidebar
│       ├── layout.tsx          # Sidebar + Topbar
│       ├── page.tsx            # Dashboard home
│       ├── inspiration/
│       ├── brand/
│       ├── product/
│       ├── contracts/
│       ├── suppliers/
│       ├── marketing/
│       ├── sales/
│       ├── finance/
│       ├── meetings/
│       └── roadmap/
├── components/
│   ├── Sidebar.tsx
│   ├── Topbar.tsx
│   ├── SectionPlaceholder.tsx
│   └── dashboard/
├── lib/
│   ├── sections.ts             # Source of truth de las 10 secciones
│   ├── utils.ts
│   └── supabase/
│       ├── client.ts           # Cliente para componentes 'use client'
│       └── server.ts           # Cliente para Server Components
├── supabase/
│   └── migrations/
│       └── 0001_init.sql       # Esquema inicial
├── types/
└── .env.example
```

---

## Diseño

Paleta dark (quiet luxury, tipo Linear / Vercel / Mr.Notion):

| Token              | Hex       | Uso                              |
|--------------------|-----------|----------------------------------|
| `--color-bg`       | `#0a0a0a` | Fondo principal                  |
| `--color-card`     | `#0d0d0d` | Tarjetas y paneles               |
| `--color-border`   | `#2a2a2a` | Bordes activos                   |
| `--color-fg`       | `#ffffff` | Texto principal                  |
| `--color-fg-muted` | `#6b6b6b` | Texto secundario                 |
| `--color-accent`   | `#f5c518` | Acento (botones, métricas clave) |

Tipografía:
- **Inter** — UI general
- **IBM Plex Mono** — métricas, fechas, etiquetas técnicas

---

## Despliegue en Vercel

1. Sube este repo a GitHub.
2. En Vercel, **Add New Project → Import Git Repository**.
3. En **Environment Variables**, añade las mismas tres variables que tienes
   en `.env.local`.
4. Deploy.

---

## Comandos útiles

```powershell
npm run dev      # Servidor de desarrollo (Turbopack)
npm run build    # Build de producción
npm run start    # Servidor de producción
npm run lint     # ESLint
```
