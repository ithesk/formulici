# Formulici - Plataforma de Autogestión de Licitaciones

![Formulici Logo](./public/logo.png)

## 📋 Descripción

**Formulici** es una plataforma digital diseñada para ayudar a los proveedores dominicanos a participar de forma más fácil, rápida y organizada en las licitaciones públicas del Gobierno de República Dominicana.

Con Formulici, los usuarios pueden autollenar automáticamente los formularios y declaraciones exigidas por las instituciones públicas a partir de un solo perfil de empresa. El sistema utiliza la información registrada del proveedor (RNC, razón social, representante, dirección, etc.) para generar documentos listos en PDF, con firma y sello integrados.

## 🌟 Características Principales

### 🧾 Autollenado Inteligente
- Completa automáticamente formularios oficiales usando el perfil de tu empresa
- Plantillas actualizadas adaptadas a los formatos más usados en licitaciones dominicanas
- Sin errores de transcripción ni campos olvidados

### 🖋️ Firma y Sello Digital
- Firma y sello digital integrados en todos los PDFs generados
- Documentos oficiales listos para presentar
- Cumple con los requisitos de las instituciones públicas

### 📊 Panel de Control por Licitación
Cada licitación cuenta con su propio panel donde puedes:

- **Bitácora de Eventos**: Registra presentación, subsanaciones, adjudicaciones, etc.
- **Gestión de Cotizaciones**: Genera y versiona cotizaciones oficiales
- **Estados del Proceso**: Marca como Borrador, Presentada, Adjudicada o Perdida
- **Adjudicaciones Parciales**: Registra por ítems o partidas
- **Documentos Centralizados**: Todos los requisitos en un solo lugar

### 🔔 Gestión Inteligente
- Recordatorios automáticos de fechas y tareas pendientes
- Seguimiento con estados y métricas de desempeño
- Todo en la nube: accede desde cualquier dispositivo

## 🏢 Arquitectura Multi-Tenant

Formulici está diseñado como una plataforma SaaS multi-tenant:

- **Empresas independientes**: Cada proveedor tiene su propio espacio aislado
- **Múltiples usuarios**: Admin, analistas y usuarios con diferentes permisos
- **Gestión de equipos**: Invita colaboradores y asigna roles
- **Seguridad**: Row Level Security (RLS) con Supabase

## 🎯 Usuarios Objetivo

- **MIPYMES** que participan en licitaciones públicas
- **Consultores** que gestionan procesos para múltiples clientes
- **Empresas establecidas** que buscan optimizar su proceso de licitación
- **Proveedores del Estado** dominicano

## 🛠️ Stack Tecnológico

- **Framework**: Next.js 16, React 19, TypeScript
- **UI**: Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL)
- **Autenticación**: Supabase Auth con RLS
- **Validaciones**: Zod
- **Formularios**: React Hook Form
- **Generación de PDFs**: (Por implementar)

## 📁 Estructura de Base de Datos

### Tablas Principales

#### `empresas`
Información legal del proveedor:
- RNC (formato validado: XXX-XXXXX-X)
- Tipo de empresa (SRL, EIRL, S.A., Persona Física)
- Representante legal y cédula
- Datos de contacto

#### `perfiles`
Usuarios del sistema:
- Nombre completo
- Teléfono (formato E.164)
- Rol (Dueño, Admin, Analista, Usuario)
- Relación con empresa

#### `usuarios_empresa`
Relación muchos a muchos:
- Un usuario puede pertenecer a múltiples empresas
- Cada relación tiene su propio rol

#### `invitaciones`
Sistema de invitaciones:
- Tokens únicos con expiración
- Gestión de roles asignados

## 🚀 Inicio Rápido

### Requisitos Previos

- Node.js 18+
- npm o pnpm
- Cuenta de Supabase

### Instalación

1. **Clona el repositorio**
   ```bash
   git clone [url-del-repo]
   cd formulici
   ```

2. **Instala dependencias**
   ```bash
   npm install
   ```

3. **Configura Supabase**
   - Sigue la guía en [SETUP_SUPABASE.md](./SETUP_SUPABASE.md)
   - Ejecuta la migración de base de datos
   - Configura las variables de entorno

4. **Configura variables de entorno**
   ```bash
   cp .env.local.example .env.local
   ```

   Edita `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=tu-url-de-supabase
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
   ```

5. **Ejecuta el servidor de desarrollo**
   ```bash
   npm run dev
   ```

6. **Abre tu navegador**
   ```
   http://localhost:3000
   ```

## 📖 Flujos de Usuario

### Registro como Dueño de Empresa

1. Visita `/auth/v1/register`
2. Completa datos personales
3. Selecciona rol "Dueño"
4. Confirma tu email
5. Completa datos de la empresa
6. ¡Comienza a usar Formulici!

### Registro como Analista

1. Visita `/auth/v1/register`
2. Completa datos personales
3. Selecciona rol "Analista"
4. Confirma tu email
5. Espera invitación del administrador
6. Acepta la invitación
7. Accede a la empresa

### Invitar Usuarios (Admin/Dueño)

1. Ve a Configuración → Usuarios
2. Haz clic en "Invitar Usuario"
3. Ingresa email y selecciona rol
4. El usuario recibirá un email de invitación
5. Al aceptar, se unirá automáticamente

## 🔐 Roles y Permisos

### Jerarquía de Roles

1. **Dueño** (nivel 4)
   - Acceso completo a todo
   - Puede crear y eliminar la empresa
   - Gestiona todos los usuarios
   - Asigna cualquier rol

2. **Admin** (nivel 3)
   - Gestiona usuarios (excepto Dueños)
   - Actualiza datos de empresa
   - Invita nuevos usuarios
   - Gestiona licitaciones

3. **Analista** (nivel 2)
   - Crea y gestiona licitaciones
   - Genera documentos
   - Registra eventos en bitácora
   - Acceso de lectura amplio

4. **Usuario** (nivel 1)
   - Acceso básico
   - Visualiza información
   - No puede gestionar usuarios

## 📂 Estructura del Proyecto

```
formulici/
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   └── auth/
│   │   │       ├── v1/
│   │   │       │   ├── login/
│   │   │       │   └── register/
│   │   │       └── _components/
│   │   ├── onboarding/
│   │   │   ├── empresa/
│   │   │   └── bienvenida/
│   │   └── auth/
│   │       └── callback/
│   ├── components/
│   │   └── ui/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── auth/
│   │   ├── actions/
│   │   └── validations/
│   └── types/
├── supabase/
│   └── migrations/
├── public/
│   └── logo.png
└── docs/
```

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Tests con cobertura
npm run test:coverage

# Tests en modo watch
npm run test:watch
```

## 📝 Validaciones Específicas

### RNC Dominicano
- Formato: `XXX-XXXXX-X` o `XXX-XXXXXX-X`
- Regex: `^\d{3}-\d{5,8}-\d{1}$`

### Cédula Dominicana
- Formato: `XXX-XXXXXXX-X`
- Regex: `^\d{3}-\d{7}-\d{1}$`

### Teléfono
- Formato: E.164 internacional
- Ejemplo: `+1 809 555 1234`
- Regex: `^\+?[1-9]\d{1,14}$`

## 🔄 Próximas Funcionalidades

- [ ] Gestión de licitaciones
- [ ] Generación de PDFs con plantillas
- [ ] Sistema de firma digital
- [ ] Bitácora de eventos
- [ ] Cotizaciones y versiones
- [ ] Dashboard con métricas
- [ ] Recordatorios automáticos
- [ ] Sistema de notificaciones
- [ ] Integración con portal de compras
- [ ] App móvil

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:

1. Fork del proyecto
2. Crea una rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit de cambios (`git commit -m 'Add: amazing feature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es privado y propietario.

## 📧 Contacto

Para soporte o consultas:
- Email: soporte@formulici.com
- Web: www.formulici.com

---

**Formulici** - Simplificando el acceso a las licitaciones públicas en República Dominicana 🇩🇴
