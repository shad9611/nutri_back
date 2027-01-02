# NutriTrack API (`nutri_back`)

API REST del sistema de gestión y seguimiento nutricional **NutriTrack**, construida con **NestJS 11**, **TypeScript**, **TypeORM**, **MySQL**, **Redis**, **SeaweedFS (S3)** y **Puppeteer/Chromium** para la generación de reportes PDF.

---

## Arquitectura y módulos

Todos los endpoints se exponen bajo el prefijo global versionado **`/api/v1`** (por ejemplo, `http://localhost:3001/api/v1`), con validación estricta de DTOs (`whitelist`, `forbidNonWhitelisted`, `transform`), cabeceras de seguridad con `helmet`, rate limiting (`@nestjs/throttler`), transformación uniforme de respuestas y manejo global de excepciones.

```text
src/
├── auth/        # Autenticación JWT, registro, inicio de sesión y recuperación
├── users/       # Perfil de usuario, cambio de contraseña, eliminación lógica y avatares
├── patients/    # Gestión de pacientes
├── clinical/    # Configuración nutricional, dietas, planes y lógica clínica
├── storage/     # Cliente S3 compatible con SeaweedFS (URLs firmadas de corta duración)
├── redis/       # Integración con Redis (ioredis)
├── database/    # DataSource de TypeORM y migraciones
├── config/      # Configuración tipada desde variables de entorno
└── common/      # Filtros, interceptores y servicio HTML→PDF (Puppeteer/Chromium)
```

---

## Requisitos previos

- **Node.js** `22.x`
- **MySQL** `8.4` (o compatible)
- **Redis** `7.x`
- **SeaweedFS** (endpoint S3 en el puerto `8333`) — opcional si usas `STORAGE_ENABLED=false`
- **Chromium** (para generación de PDF en local o dentro del contenedor Docker)

---

## Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores:

```bash
cp .env.example .env
```

| Variable | Requerida | Ejemplo / Default | Descripción |
| --- | :---: | --- | --- |
| `NODE_ENV` | Sí | `development` / `production` | Entorno de ejecución |
| `PORT` | No | `3001` | Puerto HTTP de la API |
| `MYSQL_HOST` | Sí | `localhost` / `mysql` | Host de MySQL (`mysql` dentro de Docker Compose) |
| `MYSQL_PORT` | No | `3306` | Puerto de MySQL |
| `MYSQL_USER` | Sí | `root` | Usuario de base de datos |
| `MYSQL_PASSWORD` | Sí | — | Contraseña de base de datos |
| `MYSQL_DATABASE` | Sí | `nutritrack` | Nombre de la base de datos |
| `MYSQL_SERVER_PUBLIC_KEY_PATH` | No (requerida en Compose) | `/run/secrets/mysql_server_public_key` | Ruta de la clave pública RSA fijada para `caching_sha2_password` |
| `REDIS_HOST` | Sí | `localhost` / `redis` | Host de Redis (`redis` dentro de Docker Compose) |
| `REDIS_PORT` | No | `6379` | Puerto de Redis |
| `REDIS_PASSWORD` | Condicional | — | Contraseña de Redis (requerida si el servidor exige auth) |
| `JWT_SECRET` | Sí | — | Secreto para firmar tokens JWT |
| `SMAE_API_URL` | No | `http://smae-catalog-api:3000` | URL base de SMAE Catalog API; usa el nombre del servicio cuando NutriTrack y SMAE comparten una red Docker. |
| `CORS_ORIGINS` | No | `http://localhost:3000` | Orígenes permitidos separados por comas (si se omite, CORS queda deshabilitado) |
| `THROTTLE_TTL` | No | `60000` | Ventana de rate limiting en ms |
| `THROTTLE_LIMIT` | No | `100` | Máximo de peticiones por ventana |
| `STORAGE_ENABLED` | No | `true` | Habilita o deshabilita el almacenamiento S3/SeaweedFS |
| `STORAGE_ENDPOINT` | Si `STORAGE_ENABLED=true` | `http://localhost:8333` | URL del endpoint S3 (`http://seaweedfs:8333` dentro de Docker) |
| `STORAGE_ACCESS_KEY` | Si `STORAGE_ENABLED=true` | — | Access key de SeaweedFS |
| `STORAGE_SECRET_KEY` | Si `STORAGE_ENABLED=true` | — | Secret key de SeaweedFS |
| `STORAGE_BUCKET` | Si `STORAGE_ENABLED=true` | `nutri-track` | Nombre del bucket (se crea automáticamente al iniciar si no existe) |
| `STORAGE_REGION` | No | `us-east-1` | Región S3 |
| `PUPPETEER_EXECUTABLE_PATH` | En Docker/Linux | `/usr/bin/chromium` | Ruta del binario de Chromium del sistema |

> **Modo sin almacenamiento (`STORAGE_ENABLED=false`):** útil para pruebas o despliegues sin SeaweedFS. En ese modo la API no intenta conectarse al iniciar, no genera URLs firmadas de avatar y la subida de avatares responde `503 Service Unavailable`.

---

## Desarrollo local

1. **Instalar dependencias:**
   ```bash
   npm ci
   ```
   *(El repositorio usa `node:22-bookworm-slim` y `package-lock.json` en `main`.)*

2. **Levantar servicios base** (MySQL, Redis y SeaweedFS si `STORAGE_ENABLED=true`) y configurar `.env` apuntando a `localhost`.

3. **Ejecutar migraciones:**
   ```bash
   npm run migration:run
   ```

4. **Iniciar en modo desarrollo (watch):**
   ```bash
   npm run start:dev
   ```

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run start:dev` | Inicia la API con recarga en caliente |
| `npm run start:debug` | Inicia con inspector de depuración |
| `npm run build` | Compila TypeScript en `dist/` |
| `npm run start:prod` | Ejecuta el build compilado (`node dist/main`) |
| `npm run lint` | Ejecuta ESLint con corrección automática |
| `npm run format` | Formatea `src/` y `test/` con Prettier |
| `npm test` | Ejecuta pruebas unitarias con Jest |
| `npm run test:e2e` | Ejecuta pruebas end-to-end |
| `npm run test:cov` | Ejecuta pruebas con reporte de cobertura |
| `npm run migration:generate` | Genera una nueva migración TypeORM |
| `npm run migration:run` | Aplica migraciones en desarrollo |
| `npm run migration:revert` | Revierte la última migración en desarrollo |
| `npm run migration:run:prod` | Aplica migraciones desde `dist/` |
| `npm run migration:revert:prod` | Revierte la última migración desde `dist/` |

---

## Perfil, contraseña y almacenamiento de avatares

Con `STORAGE_ENABLED=true`, SeaweedFS debe estar disponible antes de iniciar la API. Al arrancar, el servicio verifica el bucket configurado y lo crea si aún no existe.

Endpoints autenticados (`Authorization: Bearer <token>`):

- `POST /api/v1/users/me/avatar` — `multipart/form-data` con campo `avatar` (JPG, PNG o WEBP, máximo 5 MB).
- `PATCH /api/v1/users/me/password` — JSON con `currentPassword` y `newPassword` (mínimo 6 caracteres).
- `DELETE /api/v1/users/me` — JSON con `currentPassword`; realiza eliminación lógica de la cuenta y borra su avatar del almacenamiento.
- `GET /api/v1/users/:id` — devuelve `avatarUrl`, una URL firmada de corta duración.

> Asegúrate de aplicar las migraciones antes de usar estos endpoints (en particular `AddAvatarKeyToUsers`).

---

## Producción con Docker

El proyecto incluye un `Dockerfile` multi-stage basado en `node:22-bookworm-slim` que:

1. Compila la aplicación con `npm run build`.
2. Instala únicamente dependencias de producción (`npm ci --omit=dev`).
3. Instala Chromium del sistema (`PUPPETEER_SKIP_DOWNLOAD=true`, `PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium`) y fuentes básicas.
4. Ejecuta el proceso como usuario no privilegiado **`node`** en el puerto `3001`.

### Build local de la imagen

```bash
docker build -t nutritrack-api:latest .
```

### Clave pública MySQL y migraciones en producción

MySQL 8.4 utiliza `caching_sha2_password`. Para evitar la recuperación dinámica de la clave RSA, el driver `mysql2` recibe la clave pública del servidor mediante `serverPublicKey`. No se habilita `allowPublicKeyRetrieval`.

Antes de levantar la API por primera vez, copia únicamente la clave **pública** generada por la instancia MySQL activa. Desde la raíz del repositorio:

```bash
mkdir -p deploy/secrets
chmod 700 deploy/secrets
docker compose -f deploy/compose.yaml exec -T mysql cat /var/lib/mysql/public_key.pem > deploy/secrets/mysql_server_public_key.pem
chmod 644 deploy/secrets/mysql_server_public_key.pem
```

No copies `private_key.pem` ni incluyas la clave pública de una instancia distinta. El archivo queda excluido de Git y Compose lo monta como secreto de solo lectura en la API y en el servicio de migraciones.

El servicio `migration` espera a que MySQL esté saludable y ejecuta `migration:run`. La API espera a que ese servicio termine correctamente:

```bash
docker compose -f deploy/compose.yaml config --quiet
docker compose -f deploy/compose.yaml up -d mysql redis seaweedfs
docker compose -f deploy/compose.yaml up -d api
```

La segunda orden de `up` ejecuta las migraciones antes de iniciar la API. Para inspeccionar el estado sin modificar el esquema, ejecuta `migration:show` en el servicio `migration`.

### Sandbox de Chromium en Docker

Para ejecutar Puppeteer + Chromium en producción **sin `--no-sandbox`**, **sin `seccomp=unconfined`** y **sin `CAP_SYS_ADMIN`**, la configuración endurecida de despliegue (en la rama `feat/nutritrack-compose-deployment` junto con `deploy/compose.yaml` y `deploy/seccomp/chromium.json`) utiliza el sandbox basado en **User Namespaces** (`--disable-setuid-sandbox`) con:

```yaml
cap_drop:
  - ALL
cap_add:
  - SYS_CHROOT
security_opt:
  - no-new-privileges:true
  - seccomp:./seccomp/chromium.json
```

El perfil `seccomp` parte del perfil predeterminado de Moby y añade únicamente cuatro excepciones exactas con máscara `0x7e020000` (`SCMP_CMP_MASKED_EQ`) para `clone`/`unshare` (`CLONE_NEWUSER`, `CLONE_NEWPID` y `CLONE_NEWUSER | CLONE_NEWPID | CLONE_NEWNET`). `CAP_SYS_CHROOT` es la única capacidad retenida (requerida por el `chroot` interno de Chromium).

---

## Licencia

Uso privado (`UNLICENSED`).
