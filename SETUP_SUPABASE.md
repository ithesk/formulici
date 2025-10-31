# Configuración de Supabase para Formulici

Esta guía te ayudará a configurar Supabase para tu aplicación Formulici.

## Paso 1: Crear un Proyecto en Supabase

1. Ve a [https://app.supabase.com](https://app.supabase.com)
2. Crea una cuenta o inicia sesión
3. Haz clic en "New Project"
4. Completa los datos:
   - **Name**: Formulici
   - **Database Password**: Guarda esta contraseña de forma segura
   - **Region**: Selecciona la más cercana a tus usuarios
   - **Pricing Plan**: Free (para desarrollo)

## Paso 2: Obtener las Credenciales

1. En tu proyecto de Supabase, ve a **Settings** > **API**
2. Encontrarás:
   - **Project URL**: Tu URL del proyecto
   - **anon/public key**: Tu clave pública

3. Copia estos valores y actualiza tu archivo `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=tu-project-url-aqui
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

## Paso 3: Ejecutar las Migraciones de Base de Datos

### Opción A: Usando el SQL Editor de Supabase (Recomendado para producción)

1. En tu proyecto de Supabase, ve a **SQL Editor**
2. Haz clic en **New Query**
3. Copia y pega el contenido del archivo `supabase/migrations/20250128000000_initial_schema.sql`
4. Haz clic en **Run** para ejecutar la migración
5. Verifica que se crearon las tablas correctamente en **Table Editor**

### Opción B: Usando Supabase CLI (Recomendado para desarrollo)

1. Instala Supabase CLI:
```bash
npm install -g supabase
```

2. Inicia sesión:
```bash
npx supabase login
```

3. Enlaza tu proyecto:
```bash
npx supabase link --project-ref tu-project-ref
```

4. Ejecuta las migraciones:
```bash
npx supabase db push
```

## Paso 4: Configurar la Autenticación

1. Ve a **Authentication** > **Providers**
2. Asegúrate de que **Email** esté habilitado
3. Configura las siguientes opciones:

### Email Templates (Opcional pero recomendado)

Ve a **Authentication** > **Email Templates** y personaliza:
- **Confirm signup**: Email de confirmación de cuenta
- **Invite user**: Email de invitación
- **Magic Link**: Email de login sin contraseña
- **Change Email Address**: Confirmación de cambio de email
- **Reset Password**: Email de recuperación de contraseña

### URL Configuration

Ve a **Authentication** > **URL Configuration**:

- **Site URL**:
  - Desarrollo: `http://localhost:3000`
  - Producción: `https://tudominio.com`

- **Redirect URLs** (uno por línea):
  ```
  http://localhost:3000/**
  http://localhost:3000/auth/callback
  https://tudominio.com/**
  https://tudominio.com/auth/callback
  ```

## Paso 5: Verificar las Tablas Creadas

En **Table Editor**, deberías ver las siguientes tablas:

- ✅ **empresas**: Datos de las empresas
- ✅ **perfiles**: Perfiles de usuarios
- ✅ **usuarios_empresa**: Relación usuarios-empresas
- ✅ **invitaciones**: Invitaciones pendientes

## Paso 6: Verificar Row Level Security (RLS)

1. Ve a **Authentication** > **Policies**
2. Verifica que cada tabla tenga políticas de seguridad activas
3. Deberías ver políticas como:
   - "Los usuarios pueden ver sus empresas"
   - "Los usuarios pueden ver perfiles de su empresa"
   - etc.

## Paso 7: Probar la Aplicación

1. Inicia tu aplicación:
```bash
npm run dev
```

2. Navega a `http://localhost:3000/auth/v1/register`

3. Crea una cuenta de prueba con rol "Dueño"

4. Completa el formulario de empresa

5. Verifica en Supabase:
   - **Authentication** > **Users**: Debe aparecer tu usuario
   - **Table Editor** > **perfiles**: Debe tener tu perfil
   - **Table Editor** > **empresas**: Debe tener tu empresa
   - **Table Editor** > **usuarios_empresa**: Debe tener la relación

## Estructura de la Base de Datos

### Tabla: empresas
Almacena la información de las empresas registradas.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| nombre_empresa | TEXT | Nombre legal de la empresa |
| rnc | TEXT | RNC (formato: XXX-XXXXX-X) |
| tipo_empresa | ENUM | SRL, EIRL, S.A., Persona Física |
| representante_legal | TEXT | Nombre del representante |
| cedula_representante | TEXT | Cédula (formato: XXX-XXXXXXX-X) |
| direccion_empresa | TEXT | Dirección física |
| correo_empresa | TEXT | Email de contacto |
| telefono_empresa | TEXT | Teléfono (formato E.164) |
| pagina_web | TEXT | URL del sitio web (opcional) |

### Tabla: perfiles
Extiende la tabla auth.users con información adicional.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | FK a auth.users |
| empresa_id | UUID | FK a empresas (opcional) |
| nombre_completo | TEXT | Nombre del usuario |
| telefono | TEXT | Teléfono (formato E.164) |
| rol | ENUM | Dueño, Admin, Analista, Usuario |
| avatar_url | TEXT | URL del avatar (opcional) |
| ultimo_acceso | TIMESTAMP | Última vez que inició sesión |

### Tabla: usuarios_empresa
Relación muchos a muchos entre usuarios y empresas.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| usuario_id | UUID | FK a perfiles |
| empresa_id | UUID | FK a empresas |
| rol | ENUM | Rol del usuario en esta empresa |
| activo | BOOLEAN | Si el usuario está activo |

### Tabla: invitaciones
Gestiona invitaciones a empresas.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| empresa_id | UUID | FK a empresas |
| email | TEXT | Email del invitado |
| rol | ENUM | Rol que tendrá el usuario |
| token | TEXT | Token único de invitación |
| invitado_por | UUID | FK a perfiles (quien invitó) |
| aceptada | BOOLEAN | Si fue aceptada |
| fecha_expiracion | TIMESTAMP | Fecha de expiración |

## Jerarquía de Roles

1. **Dueño** (nivel 4)
   - Acceso completo
   - Puede crear y eliminar la empresa
   - Puede gestionar todos los usuarios
   - Puede asignar cualquier rol

2. **Admin** (nivel 3)
   - Puede gestionar usuarios (excepto Dueños)
   - Puede actualizar datos de la empresa
   - Puede invitar usuarios

3. **Analista** (nivel 2)
   - Puede analizar datos
   - Puede generar reportes
   - Acceso de solo lectura a la mayoría de datos

4. **Usuario** (nivel 1)
   - Acceso básico
   - Puede ver información limitada
   - No puede invitar ni gestionar usuarios

## Seguridad

### Row Level Security (RLS)

Todas las tablas tienen RLS habilitado. Las políticas principales:

- **empresas**: Los usuarios solo pueden ver empresas a las que pertenecen
- **perfiles**: Los usuarios pueden ver perfiles de su misma empresa
- **usuarios_empresa**: Solo visible para usuarios de la misma empresa
- **invitaciones**: Visible para admins de la empresa y el email invitado

### Funciones de Seguridad

- `get_user_role(user_id, empresa_id)`: Obtiene el rol de un usuario
- `is_admin_or_owner(user_id, empresa_id)`: Verifica permisos de administrador

## Troubleshooting

### Error: "No se puede crear la empresa"
- Verifica que las políticas RLS estén activas
- Verifica que el trigger `on_auth_user_created` se ejecutó correctamente

### Error: "Invalid format" al crear empresa
- Verifica que el RNC tenga el formato: `XXX-XXXXX-X` o `XXX-XXXXXX-X`
- Verifica que la cédula tenga el formato: `XXX-XXXXXXX-X`
- Verifica que el teléfono tenga formato E.164: `+1 809 555 1234`

### Error: "User not found"
- Verifica que confirmaste tu email
- Revisa en Authentication > Users que el usuario exista
- Verifica que el trigger creó el perfil automáticamente

## Próximos Pasos

Una vez que todo esté funcionando:

1. Configura los emails de autenticación con tu dominio
2. Activa la verificación de email obligatoria
3. Configura backups automáticos
4. Implementa logging y monitoreo
5. Considera migrar a un plan de pago para producción

## Recursos Adicionales

- [Documentación de Supabase](https://supabase.com/docs)
- [Guía de Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Authentication](https://supabase.com/docs/guides/auth)
