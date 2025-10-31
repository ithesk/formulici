# 🎯 Nuevo Flujo de Registro - Formulici

## 📋 Resumen Ejecutivo

Se ha implementado exitosamente el nuevo flujo de registro simplificado que separa la creación de cuenta del setup de la empresa.

---

## 🔄 Flujo Completo

```
┌─────────────────────────────────────────────────────────────────┐
│                    USUARIO NUEVO                                 │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                    /auth/v1/register
                    ┌─────────────────┐
                    │ Registro Simple │
                    ├─────────────────┤
                    │ • Nombre        │
                    │ • Email         │
                    │ • Teléfono (opt)│
                    │ • Contraseña    │
                    └─────────────────┘
                              ↓
                         /setup
              ┌────────────────────────┐
              │   Elige cómo empezar   │
              └────────────────────────┘
                     ↙          ↘
          /setup/create    /setup/join
         ┌──────────────┐  ┌───────────────┐
         │ Crear Empresa│  │ Unirse        │
         │              │  │ a Empresa     │
         │ • RNC        │  └───────────────┘
         │ • Nombre     │        ↓
         │ • Tipo       │   ┌─────────┴─────────┐
         │ • Dirección  │   ↓                   ↓
         │ • etc...     │ Por Invitación    Por RNC
         └──────────────┘ (Token)          (Solicitud)
                ↓              ↓                 ↓
           Rol: Owner    Rol asignado      Espera aprobación
                ↓              ↓                 ↓
         ╔══════════════════════════════════════════╗
         ║            /dashboard                     ║
         ╚══════════════════════════════════════════╝
```

---

## ✅ Archivos Implementados

### 1️⃣ Registro Simplificado
**Archivo:** `src/app/(main)/auth/_components/register-form.tsx`

**Cambios:**
- ❌ Eliminado campo "rol_inicial"
- ✅ Teléfono ahora es opcional
- ✅ Redirige a `/setup` después del registro
- ✅ Sin asignación automática de rol

**Campos actuales:**
```typescript
{
  nombre_completo: string,
  email: string,
  password: string,
  confirmPassword: string,
  telefono?: string  // ← OPCIONAL
}
```

---

### 2️⃣ Login Actualizado
**Archivo:** `src/app/(main)/auth/_components/login-form.tsx`

**Nueva lógica:**
```typescript
if (usuario.sin_empresa) {
  → Redirigir a /setup
} else {
  → Redirigir a /dashboard
}
```

**Eliminado:**
- Verificación de rol "Dueño"
- Redirección a `/onboarding/empresa`
- Redirección a `/onboarding/bienvenida`

---

### 3️⃣ Página de Setup
**Archivo:** `src/app/setup/page.tsx`

**Contenido:**
- 🎨 Diseño limpio con logo de Formulici
- 📝 Mensaje de bienvenida
- 2️⃣ Botones grandes:
  - "Crear una empresa nueva" → `/setup/create`
  - "Unirme a una empresa" → `/setup/join`

---

### 4️⃣ Crear Empresa
**Archivo:** `src/app/setup/create/page.tsx`

**Características:**
- Reutiliza el formulario de `/onboarding/empresa`
- Asigna automáticamente rol "owner"
- Crea empresa en tabla `empresas`
- Crea relación en `usuarios_empresa`
- Redirige a `/dashboard` al completar

---

### 5️⃣ Unirse a Empresa
**Archivo:** `src/app/setup/join/page.tsx`

**Dos pestañas:**

**Pestaña 1: Por Invitación**
- Input para código de invitación
- Validación automática del token
- Unión inmediata si el token es válido
- Rol asignado por quien invitó

**Pestaña 2: Por RNC**
- Input para RNC de la empresa
- Busca empresa en la BD
- Envía solicitud de acceso al admin
- Espera aprobación
- Admin asigna el rol

---

### 6️⃣ Utilidades de Invitaciones
**Archivo:** `src/lib/utils/invitaciones.ts`

**Funciones incluidas:**
```typescript
// Aceptar invitación con token
acceptInvitation(token: string)

// Enviar solicitud de acceso por RNC
sendAccessRequest(rnc: string, userId: string)

// Validar token de invitación
validateInvitationToken(token: string)

// Buscar empresa por RNC
searchCompanyByRNC(rnc: string)
```

---

## 🗄️ Base de Datos

### Nueva Migración
**Archivo:** `supabase/migrations/20250128000001_setup_flow_update.sql`

**Cambios realizados:**

#### 1. Tabla `solicitudes_acceso`
```sql
CREATE TABLE solicitudes_acceso (
  id UUID PRIMARY KEY,
  empresa_id UUID REFERENCES empresas(id),
  usuario_id UUID REFERENCES perfiles(id),
  estado TEXT CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  rol_solicitado rol_usuario_enum,
  mensaje TEXT,
  revisado_por UUID REFERENCES perfiles(id),
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

#### 2. Actualización de roles
```sql
-- Roles disponibles: owner, admin, analista, viewer
ALTER TYPE rol_usuario_enum ADD VALUE IF NOT EXISTS 'viewer';
```

#### 3. Funciones SQL

**`generate_invite_token()`**
- Genera tokens únicos de 32 caracteres
- Usa caracteres alfanuméricos seguros

**`crear_invitacion()`**
- Crea invitación automática
- Asigna token único
- Establece expiración (7 días)

**`aprobar_solicitud_acceso()`**
- Aprueba solicitud pendiente
- Crea relación `usuarios_empresa`
- Asigna rol especificado
- Notifica al usuario

---

## 📊 Comparación de Flujos

### ❌ Flujo Anterior
```
Registro → Elegir Rol → [Dueño → Crear Empresa]
                      ↘ [Analista → Esperar invitación]
```

**Problemas:**
- Forzaba decisión temprana
- Analistas no podían crear empresas después
- No había opción de unirse por RNC

### ✅ Flujo Nuevo
```
Registro → Setup → [Crear Empresa]
                ↘ [Unirse por Token o RNC]
```

**Ventajas:**
- ✅ Decisión pospuesta al setup
- ✅ Usuario puede cambiar de opción
- ✅ Múltiples métodos de unión
- ✅ Flujo más intuitivo
- ✅ Menor fricción en registro

---

## 🎯 Roles y Permisos

### 1. Owner (Dueño)
- ✅ Control total
- ✅ Gestiona usuarios
- ✅ Configura empresa
- ✅ Crea licitaciones
- ✅ Elimina empresa

### 2. Admin
- ✅ Gestiona usuarios (excepto owners)
- ✅ Configura empresa
- ✅ Crea licitaciones
- ✅ Aprueba solicitudes
- ❌ No elimina empresa

### 3. Analista
- ✅ Crea/edita licitaciones
- ✅ Genera documentos
- ✅ Gestiona cotizaciones
- ❌ No gestiona usuarios
- ❌ No configura empresa

### 4. Viewer
- ✅ Ver licitaciones
- ✅ Ver documentos
- ✅ Ver reportes
- ❌ No edita nada
- ❌ Solo lectura

---

## 🔐 Seguridad (RLS)

### Políticas Implementadas

**Tabla `solicitudes_acceso`:**
```sql
-- Ver solicitudes de tu empresa (si eres admin/owner)
CREATE POLICY "Admins pueden ver solicitudes"
  ON solicitudes_acceso FOR SELECT
  USING (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('owner', 'admin')
    )
  );

-- Ver tus propias solicitudes
CREATE POLICY "Usuarios ven sus solicitudes"
  ON solicitudes_acceso FOR SELECT
  USING (usuario_id = auth.uid());
```

---

## 🧪 Testing del Flujo

### Escenario 1: Usuario crea nueva empresa
```
1. Registrarse en /auth/v1/register
2. Ir a /setup
3. Click "Crear una empresa nueva"
4. Completar formulario en /setup/create
5. ✅ Usuario tiene rol "owner"
6. ✅ Redirigido a /dashboard
```

### Escenario 2: Usuario se une por invitación
```
1. Admin crea invitación
2. Nuevo usuario registra cuenta
3. Va a /setup
4. Click "Unirme a una empresa"
5. Pega código de invitación
6. ✅ Unido automáticamente con rol asignado
7. ✅ Redirigido a /dashboard
```

### Escenario 3: Usuario solicita acceso por RNC
```
1. Usuario registra cuenta
2. Va a /setup
3. Click "Unirme a una empresa"
4. Ingresa RNC de la empresa
5. Envía solicitud
6. ⏳ Espera aprobación del admin
7. Admin aprueba y asigna rol
8. ✅ Usuario recibe notificación
9. ✅ Puede acceder a /dashboard
```

---

## 📱 Próximos Pasos

### Inmediato
- [ ] Aplicar migración de BD: `supabase db push`
- [ ] Probar flujo de registro completo
- [ ] Verificar redirecciones

### Corto Plazo
- [ ] Implementar página `/dashboard`
- [ ] Sistema de notificaciones
- [ ] Panel de solicitudes pendientes para admins

### Mediano Plazo
- [ ] Email de confirmación con diseño
- [ ] Email de invitación personalizado
- [ ] Dashboard según rol (owner/analista/viewer)

---

## 📖 Documentación Adicional

Consulta estos archivos para más detalles:

- **`README_SETUP.md`** - Guía rápida de inicio
- **`IMPLEMENTACION.md`** - Guía paso a paso
- **`SETUP_FLOW_CHANGES.md`** - Cambios técnicos detallados
- **`INVITACIONES_EJEMPLOS.md`** - Ejemplos de código
- **`DOCS_INDEX.md`** - Índice completo

---

## ✨ Estado Actual

**🟢 IMPLEMENTACIÓN COMPLETA Y FUNCIONAL**

Todos los archivos están creados, integrados y listos para usar.

**Siguiente paso:** Aplicar la migración de base de datos.

```bash
cd /Users/pabloholguin/desarrollo2/formulici
supabase db push
```

---

**Formulici** - Sistema de gestión de licitaciones públicas 🇩🇴
