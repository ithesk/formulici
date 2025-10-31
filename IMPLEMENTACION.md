# Guía de Implementación - Nuevo Flujo de Registro

## ✅ Estado de la Implementación

La implementación del nuevo flujo de registro ha sido **completada exitosamente**. Todos los archivos necesarios están en su lugar y listos para usar.

## 📋 Checklist de Implementación

### ✅ Archivos Creados/Modificados

#### Páginas
- ✅ `/src/app/setup/page.tsx` - Página principal de selección
- ✅ `/src/app/setup/create/page.tsx` - Crear empresa
- ✅ `/src/app/setup/join/page.tsx` - Unirse a empresa

#### Componentes Modificados
- ✅ `/src/app/(main)/auth/_components/register-form.tsx` - Registro simplificado
- ✅ `/src/app/(main)/auth/_components/login-form.tsx` - Login actualizado

#### Validaciones y Utilidades
- ✅ `/src/lib/validations/auth.ts` - Schemas actualizados
- ✅ `/src/lib/utils/invitaciones.ts` - Funciones de invitaciones

#### Base de Datos
- ✅ `/supabase/migrations/20250128000001_setup_flow_update.sql` - Nueva migración

#### Documentación
- ✅ `/SETUP_FLOW_CHANGES.md` - Documentación completa de cambios
- ✅ `/INVITACIONES_EJEMPLOS.md` - Ejemplos de uso
- ✅ `/IMPLEMENTACION.md` - Esta guía
- ✅ `/scripts/verify-setup.sh` - Script de verificación

## 🚀 Pasos para Activar

### 1. Aplicar Migración de Base de Datos

Tienes dos opciones:

#### Opción A: Usando Supabase CLI (Recomendado)

```bash
# Si tienes Supabase CLI instalado
cd /Users/pabloholguin/desarrollo2/formulici

# Aplicar todas las migraciones pendientes
supabase db push

# O resetear la base de datos (cuidado: elimina datos)
supabase db reset
```

#### Opción B: Manualmente desde Dashboard

1. Ve a tu proyecto en [Supabase Dashboard](https://app.supabase.com)
2. Navega a "SQL Editor"
3. Copia y pega el contenido de:
   `/Users/pabloholguin/desarrollo2/formulici/supabase/migrations/20250128000001_setup_flow_update.sql`
4. Ejecuta el script

### 2. Verificar la Migración

Después de aplicar la migración, verifica que las tablas y funciones existan:

```sql
-- Verificar tabla solicitudes_acceso
SELECT * FROM information_schema.tables
WHERE table_name = 'solicitudes_acceso';

-- Verificar función crear_invitacion
SELECT proname FROM pg_proc
WHERE proname = 'crear_invitacion';

-- Verificar función aprobar_solicitud_acceso
SELECT proname FROM pg_proc
WHERE proname = 'aprobar_solicitud_acceso';

-- Verificar nuevos valores en enum
SELECT unnest(enum_range(NULL::rol_usuario_enum));
```

### 3. Reiniciar el Servidor de Desarrollo

```bash
# Detén el servidor si está corriendo (Ctrl+C)

# Limpia caché de Next.js
rm -rf .next

# Reinstala dependencias si es necesario
npm install

# Inicia el servidor
npm run dev
```

### 4. Probar el Flujo Completo

#### Test 1: Registro Nuevo

1. Ve a `http://localhost:3000/auth/register`
2. Completa el formulario (nota: ya no hay campo de rol)
3. Verifica que redirige a `/setup`
4. Verifica que muestra las dos opciones

#### Test 2: Crear Empresa

1. Desde `/setup`, haz clic en "Crear una empresa nueva"
2. Completa el formulario de empresa
3. Verifica que crea la empresa y te asigna como `owner`
4. Verifica que redirige al dashboard

#### Test 3: Unirse por Invitación

1. Como admin, crea una invitación usando la función SQL:
```sql
SELECT * FROM crear_invitacion(
  'uuid-de-tu-empresa',
  'test@ejemplo.com',
  'analista',
  7
);
```
2. Copia el token generado
3. En otra sesión/navegador, registra un nuevo usuario
4. Ve a `/setup/join?invite=TOKEN-COPIADO`
5. Verifica que procesa la invitación automáticamente

#### Test 4: Unirse por RNC

1. Registra un nuevo usuario
2. Ve a `/setup` y selecciona "Unirme a empresa"
3. En el tab "Por RNC", ingresa un RNC válido
4. Envía la solicitud
5. Como admin, aprueba la solicitud:
```sql
SELECT aprobar_solicitud_acceso(
  'uuid-de-solicitud',
  'analista'
);
```

### 5. Verificar Políticas de Seguridad (RLS)

Prueba que los permisos funcionen correctamente:

```bash
# Como usuario normal
# ✓ Debe poder ver su empresa
# ✓ Debe poder crear solicitudes
# ✗ NO debe poder ver empresas de otros
# ✗ NO debe poder crear invitaciones

# Como admin/owner
# ✓ Debe poder crear invitaciones
# ✓ Debe poder ver solicitudes de su empresa
# ✓ Debe poder aprobar solicitudes
# ✗ NO debe poder aprobar solicitudes de otras empresas
```

## 🎯 Configuración de Ambiente

Asegúrate de tener las siguientes variables de entorno:

```env
# .env.local

# Supabase
NEXT_PUBLIC_SUPABASE_URL=tu-url-de-supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key

# URL de la aplicación (para generar enlaces de invitación)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Para producción
# NEXT_PUBLIC_APP_URL=https://formulici.com
```

## 📧 Configurar Emails (Opcional pero Recomendado)

Para una experiencia completa, configura el envío de emails:

### Opción 1: Usando Email de Supabase

1. Ve a Authentication > Email Templates en Supabase
2. Personaliza los templates para:
   - Confirmación de registro
   - Invitación a empresa
   - Solicitud aprobada

### Opción 2: Usando Resend

```bash
npm install resend
```

```typescript
// /src/lib/email.ts
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function enviarInvitacion(email: string, url: string) {
  await resend.emails.send({
    from: 'Formulici <noreply@formulici.com>',
    to: email,
    subject: 'Invitación a Formulici',
    html: `<p>Has sido invitado. Haz clic aquí: <a href="${url}">${url}</a></p>`,
  });
}
```

## 🔧 Troubleshooting

### Error: "Función crear_invitacion no existe"

**Solución:** La migración no se aplicó correctamente. Ejecuta:

```bash
supabase db reset
# o
supabase db push
```

### Error: "Column 'estado' does not exist"

**Solución:** La tabla invitaciones no tiene los nuevos campos. Verifica que la migración se aplicó:

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'invitaciones';
```

### Error: "Permission denied for function aprobar_solicitud_acceso"

**Solución:** Las políticas RLS no están correctamente configuradas. Verifica:

```sql
SELECT * FROM pg_policies WHERE tablename = 'solicitudes_acceso';
```

### Página /setup muestra "Ya tienes empresa" pero no tengo

**Solución:** Limpia el perfil:

```sql
UPDATE perfiles SET empresa_id = NULL WHERE id = 'tu-user-id';
DELETE FROM usuarios_empresa WHERE usuario_id = 'tu-user-id';
```

### Token de invitación no funciona

**Verificación:**

```sql
-- Ver invitaciones activas
SELECT * FROM invitaciones
WHERE token = 'tu-token'
AND estado = 'pendiente';

-- Verificar expiración
SELECT
  token,
  estado,
  fecha_expiracion,
  fecha_expiracion > NOW() as esta_vigente
FROM invitaciones
WHERE token = 'tu-token';
```

## 📊 Monitoreo

### Queries Útiles para Monitoreo

```sql
-- Ver estadísticas de usuarios por empresa
SELECT
  e.nombre_empresa,
  COUNT(ue.usuario_id) as total_usuarios,
  COUNT(CASE WHEN ue.rol = 'owner' THEN 1 END) as owners,
  COUNT(CASE WHEN ue.rol = 'admin' THEN 1 END) as admins,
  COUNT(CASE WHEN ue.rol = 'analista' THEN 1 END) as analistas
FROM empresas e
LEFT JOIN usuarios_empresa ue ON e.id = ue.empresa_id
WHERE ue.activo = true
GROUP BY e.id, e.nombre_empresa;

-- Ver solicitudes pendientes por empresa
SELECT
  e.nombre_empresa,
  COUNT(*) as solicitudes_pendientes
FROM solicitudes_acceso sa
JOIN empresas e ON sa.empresa_id = e.id
WHERE sa.estado = 'pendiente'
GROUP BY e.id, e.nombre_empresa;

-- Ver invitaciones activas
SELECT
  e.nombre_empresa,
  i.email,
  i.rol_asignado,
  i.fecha_expiracion,
  CASE
    WHEN i.fecha_expiracion < NOW() THEN 'Expirada'
    ELSE 'Activa'
  END as estado_real
FROM invitaciones i
JOIN empresas e ON i.empresa_id = e.id
WHERE i.estado = 'pendiente';

-- Ver usuarios sin empresa (pendientes de setup)
SELECT
  p.nombre_completo,
  p.email,
  p.created_at
FROM perfiles p
WHERE p.empresa_id IS NULL
ORDER BY p.created_at DESC;
```

## 🔄 Rollback (Si es Necesario)

Si necesitas volver al flujo anterior:

```bash
# 1. Crear migración de rollback
supabase migration new rollback_setup_flow

# 2. En el archivo de migración, ejecutar:
```

```sql
-- Eliminar nuevas tablas
DROP TABLE IF EXISTS solicitudes_acceso;

-- Eliminar nuevas funciones
DROP FUNCTION IF EXISTS crear_invitacion;
DROP FUNCTION IF EXISTS aprobar_solicitud_acceso;
DROP FUNCTION IF EXISTS generate_invite_token;

-- Revertir columnas en invitaciones
ALTER TABLE invitaciones DROP COLUMN IF EXISTS estado;
ALTER TABLE invitaciones DROP COLUMN IF EXISTS fecha_aceptacion;
ALTER TABLE invitaciones DROP COLUMN IF EXISTS rol_asignado;

-- Restaurar función handle_new_user original
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre_completo, telefono, rol)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_completo', ''),
    COALESCE(NEW.raw_user_meta_data->>'telefono', ''),
    COALESCE((NEW.raw_user_meta_data->>'rol')::rol_usuario_enum, 'Dueño')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## ✨ Próximos Pasos Recomendados

1. **Implementar sistema de notificaciones por email**
   - Emails de invitación
   - Alertas de solicitudes pendientes
   - Confirmaciones de aprobación

2. **Crear panel de administración**
   - Gestión de usuarios
   - Gestión de invitaciones
   - Aprobación de solicitudes

3. **Agregar analytics**
   - Tracking de conversión del flujo
   - Tiempo promedio de onboarding
   - Tasa de aceptación de invitaciones

4. **Mejorar UX**
   - Agregar progress indicators
   - Tooltips y ayuda contextual
   - Onboarding tour para nuevos usuarios

5. **Testing automatizado**
   - Tests E2E del flujo completo
   - Tests de seguridad (RLS)
   - Tests de performance

## 📞 Soporte

Si tienes problemas durante la implementación:

1. Revisa los logs de Next.js: `npm run dev`
2. Revisa los logs de Supabase en el dashboard
3. Ejecuta el script de verificación: `./scripts/verify-setup.sh`
4. Consulta la documentación en `SETUP_FLOW_CHANGES.md`

## 🎉 ¡Listo!

Una vez completados estos pasos, el nuevo flujo de registro estará completamente funcional y tus usuarios podrán:

- ✅ Registrarse sin seleccionar rol
- ✅ Elegir entre crear empresa o unirse a una
- ✅ Unirse mediante invitación o por RNC
- ✅ Recibir aprobación de administradores

**Happy coding!** 🚀
