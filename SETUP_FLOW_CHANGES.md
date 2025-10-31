# Cambios en el Flujo de Registro - Formulici

## Resumen de Cambios

Se ha implementado un nuevo flujo de registro simplificado que elimina la selección de rol inicial y permite a los usuarios elegir entre crear una empresa nueva o unirse a una existente después del registro.

## Estructura del Nuevo Flujo

### 1. Registro Simplificado (`/auth/register`)

**Cambios realizados:**
- Eliminado el campo `rol_inicial` del formulario
- Campo `telefono` ahora es opcional
- Redirige automáticamente a `/setup` después del registro exitoso
- Ya no se asigna un rol por defecto en el registro

**Archivo modificado:**
- `/Users/pabloholguin/desarrollo2/formulici/src/app/(main)/auth/_components/register-form.tsx`

**Campos del formulario:**
- nombre_completo (requerido)
- email (requerido)
- password (requerido)
- confirmPassword (requerido)
- telefono (opcional)

### 2. Página de Setup (`/setup`)

**Nueva página creada:** `/Users/pabloholguin/desarrollo2/formulici/src/app/setup/page.tsx`

**Funcionalidad:**
- Verifica autenticación del usuario
- Verifica si el usuario ya tiene empresa (redirige al dashboard)
- Muestra dos opciones:
  1. **Crear una empresa nueva** → Redirige a `/setup/create`
  2. **Unirme a una empresa existente** → Redirige a `/setup/join`

**Características:**
- Interfaz con cards interactivos
- Diseño responsive (grid 2 columnas en desktop)
- Animaciones al hover
- Logo de Formulici
- Mensaje de bienvenida personalizado

### 3. Crear Empresa (`/setup/create`)

**Nueva página creada:** `/Users/pabloholguin/desarrollo2/formulici/src/app/setup/create/page.tsx`

**Funcionalidad:**
- Reutiliza el formulario completo de empresa del onboarding anterior
- Verifica autenticación antes de mostrar el formulario
- Al crear la empresa, automáticamente:
  - Asigna al usuario como `owner`
  - Crea la relación en `usuarios_empresa`
  - Actualiza el `empresa_id` en el perfil
  - Redirige al dashboard

**Campos del formulario:**
- Información Legal:
  - nombre_empresa
  - rnc
  - tipo_empresa (SRL, EIRL, S.A., Persona Física)
  - representante_legal
  - cedula_representante
- Información de Contacto:
  - direccion_empresa
  - correo_empresa
  - telefono_empresa
  - pagina_web (opcional)

### 4. Unirse a Empresa (`/setup/join`)

**Nueva página creada:** `/Users/pabloholguin/desarrollo2/formulici/src/app/setup/join/page.tsx`

**Funcionalidad:**
Implementa dos métodos para unirse a una empresa:

#### A. Por Invitación (Token)
- URL: `/setup/join?invite=TOKEN`
- Procesa automáticamente el token al cargar la página
- Valida que la invitación esté activa y no haya expirado
- Asocia al usuario automáticamente con la empresa
- Asigna el rol definido en la invitación

#### B. Por RNC (Solicitud)
- Formulario para introducir RNC de la empresa
- Campo opcional para mensaje al administrador
- Crea una solicitud de acceso en `solicitudes_acceso`
- Muestra pantalla de confirmación después del envío
- El administrador debe aprobar y asignar rol

**Estados de la página:**
1. `isCheckingAuth`: Verificando autenticación
2. `isProcessingInvite`: Procesando invitación automática
3. `solicitudEnviada`: Mostrar confirmación de solicitud enviada
4. Estado normal: Mostrar formulario con tabs

## Actualizaciones en Login

**Archivo modificado:** `/Users/pabloholguin/desarrollo2/formulici/src/app/(main)/auth/_components/login-form.tsx`

**Cambios:**
- Simplificada la lógica de redirección
- Si el usuario no tiene `empresa_id` → Redirige a `/setup`
- Si tiene `empresa_id` → Redirige a `/dashboard`
- Eliminada verificación de rol (ya no es necesaria)

## Actualizaciones en el Schema de Validación

**Archivo modificado:** `/Users/pabloholguin/desarrollo2/formulici/src/lib/validations/auth.ts`

**Cambios:**
1. **registroUsuarioSchema:**
   - Eliminado campo `rol_inicial`
   - Campo `telefono` ahora es opcional

2. **Nuevo schema `unirseEmpresaSchema`:**
   - rnc (requerido, validación de formato)
   - mensaje (opcional, 10-500 caracteres)

3. **Nuevos tipos exportados:**
   - `UnirseEmpresaInput`

## Actualizaciones en la Base de Datos

**Nueva migración:** `/Users/pabloholguin/desarrollo2/formulici/supabase/migrations/20250128000001_setup_flow_update.sql`

### Cambios en la Base de Datos:

#### 1. Nuevos Roles en `rol_usuario_enum`
- `owner` - Propietario de la empresa
- `admin` - Administrador
- `analista` - Analista
- `viewer` - Solo lectura

#### 2. Tabla `invitaciones` - Campos Añadidos
- `estado` - Estado de la invitación (pendiente, aceptada, rechazada, expirada)
- `fecha_aceptacion` - Timestamp cuando se aceptó
- `rol_asignado` - Rol que se asignará al aceptar

#### 3. Nueva Tabla `solicitudes_acceso`
```sql
CREATE TABLE solicitudes_acceso (
  id UUID PRIMARY KEY,
  usuario_id UUID REFERENCES perfiles(id),
  empresa_id UUID REFERENCES empresas(id),
  mensaje TEXT,
  estado TEXT (pendiente, aprobada, rechazada),
  rol_asignado rol_usuario_enum,
  aprobado_por UUID REFERENCES perfiles(id),
  fecha_aprobacion TIMESTAMP,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(usuario_id, empresa_id)
);
```

#### 4. Nuevas Funciones SQL

**`generate_invite_token()`**
- Genera tokens únicos de 32 caracteres para invitaciones
- Verifica que el token no exista antes de retornarlo

**`crear_invitacion()`**
- Crea invitaciones programáticamente
- Parámetros: empresa_id, email, rol, días_expiracion (default 7)
- Retorna: token y URL completa
- Verifica permisos (solo admin/owner)
- Maneja conflictos (actualiza invitación existente)

**`aprobar_solicitud_acceso()`**
- Aprueba solicitudes de acceso por RNC
- Parámetros: solicitud_id, rol_asignado
- Actualiza perfil del usuario
- Crea relación en usuarios_empresa
- Marca solicitud como aprobada
- Verifica permisos (solo admin/owner)

#### 5. Políticas de Seguridad (RLS)

**solicitudes_acceso:**
- Usuarios pueden ver sus propias solicitudes
- Admins/Owners pueden ver solicitudes de su empresa
- Usuarios autenticados pueden crear solicitudes
- Solo admins/owners pueden aprobar/rechazar

**empresas:**
- Nueva política: Usuarios autenticados pueden buscar empresas por RNC

#### 6. Función `handle_new_user()` Actualizada
- Ya NO asigna rol por defecto
- Solo crea el perfil con nombre y teléfono
- El rol se asigna cuando el usuario elige crear/unirse a empresa

## Archivos Obsoletos (Mantener por compatibilidad)

Los siguientes archivos del flujo anterior se mantienen pero ya no se usan en el nuevo flujo:

- `/Users/pabloholguin/desarrollo2/formulici/src/app/onboarding/empresa/page.tsx`
- `/Users/pabloholguin/desarrollo2/formulici/src/app/onboarding/bienvenida/page.tsx`

**Recomendación:** Estos archivos pueden ser eliminados en una futura limpieza o migrar usuarios existentes que puedan tener enlaces guardados.

## Flujo Completo del Usuario

### Caso 1: Usuario nuevo que crea empresa

1. Usuario se registra en `/auth/register`
2. Sistema crea perfil sin rol ni empresa
3. Redirige a `/setup`
4. Usuario selecciona "Crear una empresa nueva"
5. Redirige a `/setup/create`
6. Usuario completa formulario de empresa
7. Sistema:
   - Crea empresa
   - Asigna rol `owner` al usuario
   - Crea relación en usuarios_empresa
8. Redirige a `/dashboard`

### Caso 2: Usuario nuevo con invitación

1. Administrador crea invitación usando función `crear_invitacion()`
2. Usuario recibe email con link: `/setup/join?invite=TOKEN`
3. Usuario se registra en `/auth/register` (si no tiene cuenta)
4. Redirige a `/setup`
5. Usuario hace clic en enlace de invitación
6. Sistema detecta token en URL
7. Sistema procesa invitación automáticamente:
   - Valida token
   - Verifica expiración
   - Asigna empresa_id al perfil
   - Asigna rol especificado
   - Crea relación en usuarios_empresa
   - Marca invitación como aceptada
8. Redirige a `/dashboard`

### Caso 3: Usuario nuevo que solicita acceso por RNC

1. Usuario se registra en `/auth/register`
2. Redirige a `/setup`
3. Usuario selecciona "Unirme a una empresa existente"
4. Redirige a `/setup/join`
5. Usuario selecciona tab "Por RNC"
6. Usuario ingresa RNC y mensaje opcional
7. Sistema:
   - Busca empresa por RNC
   - Crea solicitud en solicitudes_acceso
   - Muestra pantalla de confirmación
8. Administrador recibe notificación
9. Administrador aprueba usando función `aprobar_solicitud_acceso()`
10. Sistema:
    - Asigna empresa_id al perfil
    - Asigna rol especificado por admin
    - Crea relación en usuarios_empresa
11. Usuario recibe email de confirmación
12. Usuario inicia sesión y accede a `/dashboard`

## Casos Edge Manejados

1. **Usuario ya tiene empresa:**
   - Redirige automáticamente al dashboard desde `/setup`

2. **Usuario no autenticado:**
   - Todas las páginas de setup verifican autenticación
   - Redirigen a login si no está autenticado

3. **Token de invitación inválido:**
   - Muestra mensaje de error
   - Permite usar método alternativo (por RNC)

4. **Token de invitación expirado:**
   - Muestra mensaje de error
   - Sugiere contactar al administrador

5. **RNC no encontrado:**
   - Muestra mensaje de error claro
   - No revela información de otras empresas

6. **Solicitud duplicada:**
   - Detecta solicitud pendiente existente
   - Muestra mensaje informativo
   - No crea duplicado

7. **Usuario sin permisos:**
   - Las funciones SQL verifican permisos
   - Retornan excepciones claras

## Próximos Pasos Recomendados

### 1. Sistema de Notificaciones
- [ ] Implementar emails para invitaciones
- [ ] Implementar notificaciones de solicitudes pendientes
- [ ] Implementar emails de confirmación de aprobación

### 2. Panel de Administración
- [ ] Crear página para gestionar invitaciones
- [ ] Crear página para ver/aprobar solicitudes
- [ ] Dashboard de usuarios activos por empresa

### 3. Mejoras de Seguridad
- [ ] Implementar rate limiting en solicitudes por RNC
- [ ] Agregar CAPTCHA en formulario de solicitud
- [ ] Logs de auditoría para cambios de roles

### 4. Experiencia de Usuario
- [ ] Agregar tooltips explicativos
- [ ] Implementar tour guiado para nuevos usuarios
- [ ] Agregar FAQs en páginas de setup

### 5. Testing
- [ ] Tests unitarios para validaciones
- [ ] Tests de integración para flujo completo
- [ ] Tests E2E con Playwright/Cypress

## Compatibilidad con Sistema Anterior

El nuevo flujo es compatible con usuarios existentes:

- Usuarios con rol "Dueño" → Funcionan normalmente
- Usuarios con rol "Analista" → Funcionan normalmente
- Nuevos usuarios → Usan el nuevo flujo sin rol inicial

La función `handle_new_user()` fue actualizada para no asignar rol por defecto, pero esto solo afecta a nuevos registros.

## Comandos para Aplicar Cambios

### 1. Aplicar Migración de Base de Datos
```bash
# Si usas Supabase CLI local
supabase db reset

# O aplica la migración específica
supabase db push
```

### 2. Verificar Tipos TypeScript
```bash
# Regenerar tipos desde Supabase
npm run generate-types
# o
supabase gen types typescript --local > src/types/database.types.ts
```

### 3. Reiniciar Servidor de Desarrollo
```bash
npm run dev
```

## Contacto y Soporte

Si tienes preguntas sobre estos cambios:
- Email: soporte@formulici.com
- Documentación: [Agregar link cuando esté disponible]

---

**Fecha de implementación:** 28 de Octubre, 2025
**Versión:** 2.0.0
**Desarrollador:** Claude (Anthropic)
