# 🛒 E-Commerce Backend API RESTful

Un backend de alto rendimiento, escalable y robusto desarrollado con **Node.js**, **Express.js** y **Prisma ORM 7**, listo para despliegue en la nube en **Google Cloud Run**, respaldado por **PostgreSQL** y **Google Cloud Storage (GCS)**.

Este proyecto ha sido diseñado siguiendo los estándares más exigentes de desarrollo backend en la industria: **arquitectura modular de 3 capas**, **transacciones ACID**, **control de acceso basado en roles (RBAC)**, **carga en memoria a la nube (Cloud Native Storage)** y **medidas de seguridad de grado de producción**.

---

## 📋 Tabla de Contenidos
1. [🎯 Objetivo del Repositorio](#-objetivo-del-repositorio)
2. [🛠️ Stack Tecnológico](#️-stack-tecnológico)
3. [🏗️ Arquitectura del Sistema](#️-arquitectura-del-sistema)
4. [📂 Estructura Detallada del Proyecto](#-estructura-detallada-del-proyecto)
5. [📑 Análisis Fichero por Fichero e Importancia](#-análisis-fichero-por-fichero-e-importancia)
6. [🗄️ Gestión de Base de Datos con Prisma ORM 7](#️-gestión-de-base-de-datos-con-prisma-orm-7)
7. [⚡ Comandos de Administración y Desarrollo](#-comandos-de-administración-y-desarrollo)
8. [🔒 Seguridad y Resiliencia en Producción](#-seguridad-y-resiliencia-en-producción)
9. [📡 Especificación de la API (Endpoints)](#-especificación-de-la-api-endpoints)

---

## 🎯 Objetivo del Repositorio

El propósito de este repositorio es proporcionar una **plantilla backend de nivel profesional (Production-Ready)** para sistemas de comercio electrónico (E-commerce). Sirve como referente técnico tanto para proyectos de portafolio y evaluación profesional, como para estudiantes y desarrolladores que buscan comprender cómo integrar de forma elegante:
- **Persistencia Relacional Avanzada**: Garantías ACID para compras y manejo estricto de inventario/stock.
- **Servicios Cloud Serverless**: Despliegue en Google Cloud Run y almacenamiento de medios en Google Cloud Storage.
- **Seguridad en la Capa HTTP**: Encriptación de contraseñas con hashing de sal, autenticación JWT, limitación de tasa (Rate Limiting) y cabeceras de protección.

---

## 🛠️ Stack Tecnológico

| Categoría | Tecnología | Uso |
| :--- | :--- | :--- |
| **Entorno de Ejecución** | [Node.js](https://nodejs.org/) (v20+) | Runtime de JavaScript asíncrono orientado a eventos |
| **Framework Web** | [Express.js](https://expressjs.com/) (v5) | Enrutamiento HTTP y capa middleware de la aplicación |
| **ORM / Base de Datos** | [Prisma ORM](https://www.prisma.io/) (v7.9) + PostgreSQL | Modelado de datos, migraciones y adaptador SQL (`@prisma/adapter-pg`) |
| **Almacenamiento Cloud** | [@google-cloud/storage](https://cloud.google.com/storage) | Subida de imágenes de productos desde buffer de memoria a la nube |
| **Seguridad** | `bcrypt`, `jsonwebtoken`, `helmet`, `express-rate-limit` | Hashing, JWT RBAC, sanitización HTTP y prevención de ataques Brute-Force |
| **Manejo de Archivos** | `multer` (memoryStorage) | Procesamiento de formularios `multipart/form-data` sin escribir en disco |

---

## 🏗️ Arquitectura del Sistema

El proyecto implementa una **Arquitectura en Capas Decoplada** (Controladores - Servicios/Negocio - Modelo/Acceso a Datos):

```mermaid
graph TD
    Client["📱 Cliente / Web Frontend"] -->|"Petición HTTP / JSON / Multipart"| Index["🚀 index.js - Servidor Express"]
    
    subgraph "Capa Middleware & Seguridad"
        Index --> Helmet["🛡️ Helmet Security Headers"]
        Index --> RateLimit["⏱️ Express Rate Limiter"]
        Index --> AuthMW["🔐 Auth & Role Middleware"]
        Index --> UploadMW["📁 Multer Memory Storage"]
    end
    
    subgraph "Capa de Rutas & Controladores"
        AuthMW --> AuthCtrl["👤 Auth Controller"]
        UploadMW --> ProdCtrl["📦 Product Controller"]
        AuthMW --> SalesCtrl["🛒 Sales Controller - ACID Transactions"]
    end
    
    subgraph "Capa de Servicios y Persistencia"
        ProdCtrl -->|"Upload Buffers"| GCS["☁️ Google Cloud Storage"]
        ProdCtrl -->|"Prisma Client"| PrismaORM["💎 Prisma ORM 7"]
        AuthCtrl -->|"Prisma Client"| PrismaORM
        SalesCtrl -->|"prisma.$transaction"| PrismaORM
        PrismaORM -->|"@prisma/adapter-pg"| Postgres[("🐘 PostgreSQL Database")]
    end
```

---

## 📂 Estructura Detallada del Proyecto

```text
backendEFSRT/
├── .env                       # Variables de entorno (DATABASE_URL, JWT_SECRET, GCS_BUCKET_NAME, etc.)
├── .gitignore                 # Archivos e carpetas excluidos del control de versiones (node_modules, .env)
├── credenciales-gcp.json      # Credenciales de Service Account de GCP (uso en desarrollo local)
├── index.js                   # Punto de entrada principal de la aplicación Express
├── package.json               # Manifiesto del proyecto, scripts npm y dependencias
├── package-lock.json          # Árbol de dependencias bloqueado para reproducibilidad
├── prisma.config.ts           # Archivo de configuración global de Prisma 7 CLI
├── prisma/
│   └── schema.prisma          # Esquema declarativo de la base de datos (Modelos y Relaciones)
└── src/
    ├── config/
    │   ├── db.js              # Inicialización de PrismaClient con adaptador PostgreSQL (pg.Pool)
    │   └── gcs.js             # Cliente y utilidades para subir archivos a Google Cloud Storage
    ├── controllers/
    │   ├── auth.controller.js # Lógica de negocio para Registro e Inicio de Sesión
    │   ├── product.controller.js # CRUD de productos e integración con subida de imágenes
    │   └── sales.controller.js# Checkout transaccional ACID (Stock), consultas y estados
    ├── middlewares/
    │   ├── auth.middleware.js # Verificación de JWT y Control de Acceso Basado en Roles (RBAC)
    │   └── upload.middleware.js # Configuración de Multer para carga de archivos en memoria
    └── routes/
        ├── auth.routes.js     # Enrutador HTTP para endpoints de Autenticación
        ├── product.routes.js  # Enrutador HTTP para endpoints de Productos
        └── sales.routes.js    # Enrutador HTTP para endpoints de Ventas/Compras
```

---

## 📑 Análisis Fichero por Fichero e Importancia

### 🔵 Raíz y Configuración Principal
- **[`index.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/index.js)**  
  **Importancia: CRÍTICA.** Es el punto de arranque de la aplicación. Configura las cabeceras HTTP globales con `helmet`, activa el limitador de tasa de peticiones con `express-rate-limit` para defender la API contra ataques DoS/Fuerza Bruta, configura `cors`, parsea cuerpos JSON y `url-encoded`, monta las rutas bajo `/api/...`, expone el endpoint de *Health Check* (`/`) y define el middleware global de manejo de errores. Además, lee dinámicamente la variable `PORT` asignada por **Google Cloud Run**.

- **[`package.json`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/package.json)**  
  **Importancia: ALTA.** Define la versión del proyecto, scripts de ejecución (`npm start`, `npm run dev`, `postinstall`), y lista de librerías utilizadas. Destaca la inclusión de `postinstall: prisma generate` para asegurar que el cliente de Prisma se genere automáticamente en entornos CI/CD o despliegues en la nube.

- **[`prisma.config.ts`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/prisma.config.ts)**  
  **Importancia: ALTA.** Introducido en Prisma 7 para separar la configuración de comandos de CLI y migraciones de la definición estricta de esquemas `.prisma`.

- **[`prisma/schema.prisma`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/prisma/schema.prisma)**  
  **Importancia: CRÍTICA.** Define el contrato de datos completo de la aplicación: las entidades `Usuario`, `Producto`, `ImagenProducto`, `Venta` y `DetalleVenta`, junto con sus relaciones y reglas de eliminación en cascada.

---

### 🟢 Capa de Configuración (`/src/config`)
- **[`src/config/db.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/config/db.js)**  
  **Importancia: CRÍTICA.** Implementa el patrón Singleton para la conexión a PostgreSQL. Utiliza `pg.Pool` junto con el adaptador oficial de Prisma 7 (`@prisma/adapter-pg`). Configura SSL dinámico para conexiones seguras en entornos de producción (como Cloud SQL en GCP).

- **[`src/config/gcs.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/config/gcs.js)**  
  **Importancia: ALTA.** Gestiona la conexión con Google Cloud Storage. Permite autenticación local mediante archivo JSON de Service Account (`GOOGLE_APPLICATION_CREDENTIALS`) o transparente en la nube usando **Application Default Credentials (ADC)** de Cloud Run. Exporta la función `uploadToGCS` que recibe buffers binarios y genera URLs públicas accesibles.

---

### 🟡 Capa de Middlewares (`/src/middlewares`)
- **[`src/middlewares/auth.middleware.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/middlewares/auth.middleware.js)**  
  **Importancia: CRÍTICA.** 
  - `authenticate`: Inspecciona la cabecera `Authorization: Bearer <token>`, valida la firma con `jsonwebtoken` y adjunta los datos del usuario (`id`, `email`, `rol`) al objeto `req.user`.
  - `requireRole`: Fábrica de middlewares que verifica si el rol del usuario autenticado coincide con los roles requeridos (`ADMIN` o `CLIENTE`).

- **[`src/middlewares/upload.middleware.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/middlewares/upload.middleware.js)**  
  **Importancia: MEDIA-ALTA.** Utiliza `multer.memoryStorage()` para procesar la subida de archivos manteniendo los datos en memoria RAM (`file.buffer`). Evita escribir en el disco del contenedor (lo cual es óptimo para entornos Serverless e efímeros como Cloud Run). Aplica validación de tipos MIME (solo imágenes) y límites de tamaño (10 MB).

---

### 🔴 Capa de Controladores (`/src/controllers`)
- **[`src/controllers/auth.controller.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/controllers/auth.controller.js)**  
  **Importancia: ALTA.** Gestiona las acciones de autenticación:
  - `register`: Valida emails únicos, aplica hashing seguro a la contraseña mediante `bcrypt` (10 salt rounds) y crea el usuario en la BD excluyendo la contraseña de la respuesta.
  - `login`: Verifica contraseñas contra hashes almacenados y firma tokens JWT con 24 horas de vigencia.

- **[`src/controllers/product.controller.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/controllers/product.controller.js)**  
  **Importancia: ALTA.** Ofrece el ciclo de vida completo (CRUD) de productos:
  - `createProduct`: Sube múltiples imágenes a GCS en paralelo y guarda el producto y las URLs en `ImagenProducto` mediante escrituras anidadas de Prisma (*Nested Writes*).
  - `getProducts` / `getProductById`: Consulta catálogo con imágenes asociadas.
  - `updateProduct` / `deleteProduct`: Modifica o elimina registros (la eliminación de imágenes en la BD se maneja automáticamente por borrado en cascada `onDelete: Cascade`).

- **[`src/controllers/sales.controller.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/controllers/sales.controller.js)**  
  **Importancia: CRÍTICA.** Contiene la lógica financiera y de inventario del negocio:
  - `createSale`: Ejecuta una **transacción interactiva ACID (`prisma.$transaction`)**. Por cada ítem comprado, consulta el stock actual en tiempo real, verifica disponibilidad, disminuye el stock de forma atómica (`stock: { decrement: cantidad }`), calcula el total basándose exclusivamente en el precio original almacenado en la BD (evitando manipulación en el cliente) y crea los registros de `Venta` y `DetalleVenta`. Si el stock es insuficiente o un producto no existe, aborta la transacción completa (*rollback*) y retorna error HTTP 400.
  - `getSales`: Permite a los clientes consultar su historial de compras y a los administradores visualizar todas las ventas registradas.
  - `updateSaleStatus`: Permite a los administradores actualizar el estado de los pedidos (`recibido`, `envio`, `entregado`).

---

### 🟣 Capa de Rutas (`/src/routes`)
- **[`src/routes/auth.routes.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/routes/auth.routes.js)**: Asigna `/register` y `/login`.
- **[`src/routes/product.routes.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/routes/product.routes.js)**: Define GET público y asegura POST, PUT, DELETE bajo autenticación y rol `ADMIN`.
- **[`src/routes/sales.routes.js`](file:///c:/Users/FERNANDO/ISAT_26-1/backendEFSRT/src/routes/sales.routes.js)**: Protege la creación de compras para rol `CLIENTE` y restringe la consulta global y actualización de estados a `ADMIN`.

---

## 🗄️ Gestión de Base de Datos con Prisma ORM 7

### 📐 Modelo de Datos (`schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
}

generator client {
  provider = "prisma-client-js"
}

model Usuario {
  id            Int      @id @default(autoincrement())
  nombre        String
  email         String   @unique
  password_hash String
  rol           String   @default("CLIENTE") // CLIENTE o ADMIN
  ventas        Venta[]
}

model Producto {
  id          Int               @id @default(autoincrement())
  nombre      String
  descripcion String?
  precio      Float
  stock       Int               @default(0)
  imagenes    ImagenProducto[]
  detalles    DetalleVenta[]
}

model ImagenProducto {
  id         Int      @id @default(autoincrement())
  url        String
  productoId Int
  producto   Producto @relation(fields: [productoId], references: [id], onDelete: Cascade)
}

model Venta {
  id               Int            @id @default(autoincrement())
  usuarioId        Int
  usuario          Usuario        @relation(fields: [usuarioId], references: [id])
  total            Float
  estado           String         @default("recibido") // recibido, envio, entregado
  direccionEntrega String
  detalles         DetalleVenta[]
}

model DetalleVenta {
  id           Int      @id @default(autoincrement())
  ventaId      Int
  venta        Venta    @relation(fields: [ventaId], references: [id], onDelete: Cascade)
  productoId   Int
  producto     Producto @relation(fields: [productoId], references: [id])
  cantidad     Int
  precioUnidad Float
}
```

### ⚡ Novedades e Integración con Prisma 7
1. **Driver Adapters (`@prisma/adapter-pg`)**: Prisma 7 utiliza adaptadores de controladores nativos de base de datos (`pg.Pool`), lo que reduce el tamaño del bundle ejecutable y mejora el desempeño en entornos Cloud Serverless.
2. **Operaciones Anidadas (*Nested Writes*)**: Permite la inserción simultánea de entidades principales (`Producto` o `Venta`) y sus listas secundarias (`ImagenProducto` o `DetalleVenta`) en un solo llamado al ORM.
3. **Control de Borrado en Cascadas**: La anotación `onDelete: Cascade` en `ImagenProducto` y `DetalleVenta` garantiza la limpieza de huérfanos cuando se elimina un producto o venta.

---

## ⚡ Comandos de Administración y Desarrollo

### 1. Instalación de Dependencias
```bash
npm install
```

### 2. Configuración del Archivo `.env`
Crea un archivo `.env` en la raíz del proyecto basándote en la siguiente estructura:

```env
PORT=8080
NODE_ENV=development

# Conexión a la base de datos PostgreSQL
DATABASE_URL="postgresql://usuario:password@localhost:5432/ecommerce_db?schema=public"

# Clave secreta para la firma de JSON Web Tokens
JWT_SECRET="TuSecretoSuperSeguroYComplejo123!"

# Configuración de Google Cloud Storage
GCP_PROJECT_ID="tu-gcp-project-id"
GCS_BUCKET_NAME="tu-bucket-imagenes-ecommerce"
GOOGLE_APPLICATION_CREDENTIALS="./credenciales-gcp.json"
```

### 3. Comandos de Prisma ORM

| Comando | Propósito |
| :--- | :--- |
| `npx prisma generate` | Genera el cliente JS estático de Prisma en `node_modules/@prisma/client`. |
| `npx prisma migrate dev --name <nombre>` | Crea y aplica migraciones SQL en entorno de desarrollo. |
| `npx prisma migrate deploy` | Aplica migraciones pendientes en entornos de producción / CI/CD. |
| `npx prisma db push` | Sincroniza el esquema directamente con la BD sin crear archivos de migración. |
| `npx prisma studio` | Abre la interfaz gráfica web oficial de Prisma para administrar datos. |
| `npx prisma validate` | Valida la sintaxis del archivo `schema.prisma`. |

### 4. Ejecución del Servidor

```bash
# Modo Desarrollo (Recarga automática con nodemon)
npm run dev

# Modo Producción
npm start
```

---

## 🔒 Seguridad y Resiliencia en Producción

1. **Protección de Credenciales y Secretos**: Las claves privadas y datos sensibles residen exclusivamente en variables de entorno.
2. **Aislamiento de Carga de Archivos**: Los archivos procesados por `multer` nunca tocan el disco local; se procesan como buffers en memoria e ingresan de inmediato al bucket con políticas de acceso seguro de Google Cloud Storage.
3. **Autenticación Fuerte y Hashing Salteado**: `bcrypt` procesa las contraseñas con un factor de trabajo (*cost factor*) de 10.
4. **Protección de Encabezados con Helmet**: Deshabilita cabeceras vulnerables (como `X-Powered-By`) e inyecta reglas XSS y Clickjacking.
5. **Rate Limiting Defensivo**: Protege la API contra ataques de saturación limitando cada dirección IP a un máximo de 100 peticiones cada 15 minutos.

---

## 📡 Especificación de la API (Endpoints)

### 👤 Autenticación (`/api/auth`)
- `POST /api/auth/register`: Registro de nuevos usuarios.
- `POST /api/auth/login`: Autenticación y obtención de JWT Bearer Token.

### 📦 Productos (`/api/products`)
- `GET /api/products`: Obtiene el catálogo completo de productos con sus imágenes. *(Público)*
- `GET /api/products/:id`: Obtiene el detalle de un producto específico. *(Público)*
- `POST /api/products`: Crea un nuevo producto y sube sus imágenes a GCS (`multipart/form-data`). *(Requiere Auth + Rol ADMIN)*
- `PUT /api/products/:id`: Actualiza datos o agrega imágenes a un producto existente. *(Requiere Auth + Rol ADMIN)*
- `DELETE /api/products/:id`: Elimina un producto y sus registros de imágenes asociados. *(Requiere Auth + Rol ADMIN)*

### 🛒 Ventas y Compras (`/api/sales`)
- `POST /api/sales`: Procesa una compra en una transacción ACID con verificación estricta de stock. *(Requiere Auth + Rol CLIENTE)*
- `GET /api/sales`: Consulta la lista de ventas (filtrado por usuario si es CLIENTE, o global si es ADMIN). *(Requiere Auth + Rol ADMIN)*
- `PUT /api/sales/:id/status`: Actualiza el estado del pedido (`recibido`, `envio`, `entregado`). *(Requiere Auth + Rol ADMIN)*

---

### 👨‍💻 Proyecto desarrollado para Portafolio Técnico e Integración Cloud
*Diseñado con excelencia en arquitectura de software, patrones de diseño y estándares Node.js/Express.*