# Flujo Visual de Registro - Formulici

## 📊 Diagrama del Flujo Completo

```
┌─────────────────────────────────────────────────────────────────────┐
│                         REGISTRO INICIAL                             │
│                     /auth/register                                   │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  • Nombre completo                                           │   │
│  │  • Email                                                     │   │
│  │  • Teléfono (opcional)                                       │   │
│  │  • Password                                                  │   │
│  │  • Confirmar Password                                        │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                              ↓                                        │
│                     Sin empresa_id                                   │
│                     Sin rol asignado                                 │
└───────────────────────────────────────┬─────────────────────────────┘
                                        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      PÁGINA DE SETUP                                 │
│                        /setup                                         │
│                                                                       │
│  "Elige cómo deseas comenzar"                                        │
│                                                                       │
│  ┌──────────────────────┐         ┌──────────────────────┐          │
│  │   CREAR EMPRESA      │         │   UNIRSE A EMPRESA   │          │
│  │                      │         │                      │          │
│  │  • Crear nueva       │         │  • Por invitación    │          │
│  │  • Serás owner       │         │  • Por RNC           │          │
│  └──────────────────────┘         └──────────────────────┘          │
│           │                                   │                      │
└───────────┼───────────────────────────────────┼──────────────────────┘
            ↓                                   ↓
            │                                   │
┌───────────┴──────────────┐    ┌──────────────┴─────────────────────┐
│    CREAR EMPRESA         │    │      UNIRSE A EMPRESA              │
│    /setup/create         │    │      /setup/join                    │
│                          │    │                                     │
│  Formulario completo     │    │  ┌────────────────────────────┐   │
│  de empresa:             │    │  │  MÉTODO 1: Invitación      │   │
│                          │    │  │                            │   │
│  • Nombre empresa        │    │  │  URL con token:            │   │
│  • RNC                   │    │  │  /setup/join?invite=XXX    │   │
│  • Tipo empresa          │    │  │                            │   │
│  • Representante legal   │    │  │  Procesamiento automático: │   │
│  • Cédula               │    │  │  1. Valida token           │   │
│  • Dirección            │    │  │  2. Verifica expiración    │   │
│  • Email                │    │  │  3. Asigna empresa_id      │   │
│  • Teléfono             │    │  │  4. Asigna rol             │   │
│  • Página web           │    │  │  5. Crea relación          │   │
│                          │    │  └────────────────────────────┘   │
│  Al crear:               │    │                                     │
│  • Usuario → owner       │    │  ┌────────────────────────────┐   │
│  • empresa_id asignado   │    │  │  MÉTODO 2: Por RNC         │   │
│                          │    │  │                            │   │
└──────────┬───────────────┘    │  │  Formulario:               │   │
           │                    │  │  • Ingresar RNC            │   │
           │                    │  │  • Mensaje (opcional)      │   │
           │                    │  │                            │   │
           │                    │  │  Proceso:                  │   │
           │                    │  │  1. Busca empresa por RNC  │   │
           │                    │  │  2. Crea solicitud_acceso  │   │
           │                    │  │  3. Notifica admins        │   │
           │                    │  │  4. Espera aprobación      │   │
           │                    │  └────────────────────────────┘   │
           │                    └───────────────┬─────────────────────┘
           │                                    │
           │                    ┌───────────────┴──────────────────┐
           │                    │  SOLICITUD ENVIADA               │
           │                    │                                  │
           │                    │  Estado: pendiente               │
           │                    │  Espera aprobación de admin      │
           │                    └───────────────┬──────────────────┘
           │                                    │
           │                    ┌───────────────┴──────────────────┐
           │                    │  ADMIN APRUEBA                   │
           │                    │                                  │
           │                    │  Función SQL:                    │
           │                    │  aprobar_solicitud_acceso()      │
           │                    │                                  │
           │                    │  • Asigna empresa_id             │
           │                    │  • Asigna rol especificado       │
           │                    │  • Crea relación                 │
           │                    │  • Marca solicitud aprobada      │
           │                    └───────────────┬──────────────────┘
           │                                    │
           └────────────────────┬───────────────┘
                                ↓
┌─────────────────────────────────────────────────────────────────────┐
│                          DASHBOARD                                   │
│                        /dashboard                                     │
│                                                                       │
│  Usuario con empresa asignada y rol definido                         │
│                                                                       │
│  Acceso según rol:                                                   │
│  • owner → Acceso total + gestión de empresa                        │
│  • admin → Gestión de usuarios y licitaciones                       │
│  • analista → Gestión de licitaciones                               │
│  • viewer → Solo lectura                                             │
└─────────────────────────────────────────────────────────────────────┘
```

## 🔄 Flujo de Login (Usuarios Existentes)

```
┌─────────────────────────────────────────┐
│            LOGIN                         │
│        /auth/v1/login                    │
│                                          │
│  • Email                                 │
│  • Password                              │
└──────────────────┬───────────────────────┘
                   ↓
         ¿Tiene empresa_id?
                   │
        ┌──────────┴──────────┐
        │                     │
       NO                    SÍ
        │                     │
        ↓                     ↓
  Redirige a           Redirige a
    /setup             /dashboard
```

## 📋 Estados del Usuario

### Estado 1: Usuario Recién Registrado
```
┌──────────────────────────────┐
│  PERFIL                      │
├──────────────────────────────┤
│  empresa_id: NULL            │
│  rol: NULL                   │
└──────────────────────────────┘

Acción requerida: Ir a /setup
```

### Estado 2: Usuario con Empresa (Owner)
```
┌──────────────────────────────┐
│  PERFIL                      │
├──────────────────────────────┤
│  empresa_id: UUID            │
│  rol: owner                  │
└──────────────────────────────┘

┌──────────────────────────────┐
│  USUARIOS_EMPRESA            │
├──────────────────────────────┤
│  rol: owner                  │
│  activo: true                │
└──────────────────────────────┘

Acceso: Dashboard completo
```

### Estado 3: Usuario con Solicitud Pendiente
```
┌──────────────────────────────┐
│  PERFIL                      │
├──────────────────────────────┤
│  empresa_id: NULL            │
│  rol: NULL                   │
└──────────────────────────────┘

┌──────────────────────────────┐
│  SOLICITUDES_ACCESO          │
├──────────────────────────────┤
│  estado: pendiente           │
│  empresa_id: UUID            │
└──────────────────────────────┘

Acción requerida: Esperar aprobación
```

### Estado 4: Usuario Invitado Pendiente
```
┌──────────────────────────────┐
│  INVITACIONES                │
├──────────────────────────────┤
│  email: user@example.com     │
│  estado: pendiente           │
│  token: abc123...            │
│  rol_asignado: analista      │
└──────────────────────────────┘

Acción: Clic en enlace de invitación
```

## 🔐 Permisos por Rol

```
┌────────────────────────────────────────────────────────────┐
│                    MATRIZ DE PERMISOS                       │
├────────────┬─────────┬───────┬──────────┬─────────────────┤
│  ACCIÓN    │  OWNER  │ ADMIN │ ANALISTA │     VIEWER      │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Ver datos  │    ✓    │   ✓   │    ✓     │       ✓        │
│ empresa    │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Editar     │    ✓    │   ✓   │    ✗     │       ✗        │
│ empresa    │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Crear      │    ✓    │   ✓   │    ✗     │       ✗        │
│ invitación │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Aprobar    │    ✓    │   ✓   │    ✗     │       ✗        │
│ solicitud  │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Gestionar  │    ✓    │   ✓   │    ✗     │       ✗        │
│ usuarios   │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Crear      │    ✓    │   ✓   │    ✓     │       ✗        │
│ licitación │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Editar     │    ✓    │   ✓   │    ✓     │       ✗        │
│ licitación │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Ver        │    ✓    │   ✓   │    ✓     │       ✓        │
│ licitación │         │       │          │                 │
├────────────┼─────────┼───────┼──────────┼─────────────────┤
│ Eliminar   │    ✓    │   ✗   │    ✗     │       ✗        │
│ empresa    │         │       │          │                 │
└────────────┴─────────┴───────┴──────────┴─────────────────┘
```

## 📊 Ciclo de Vida de una Invitación

```
┌──────────────┐
│   CREADA     │  Admin crea invitación
│              │  Estado: pendiente
└──────┬───────┘
       │
       ├─────────────────────────────────┐
       │                                 │
       ↓                                 ↓
┌──────────────┐                  ┌──────────────┐
│  ACEPTADA    │  Usuario acepta  │   EXPIRADA   │  7 días pasan
│              │  Estado: aceptada│              │  Estado: expirada
└──────────────┘                  └──────────────┘
       │
       ↓
┌──────────────┐
│  USUARIO     │
│  UNIDO       │
│              │
│  • empresa_id│
│  • rol       │
│  • activo    │
└──────────────┘
```

## 📊 Ciclo de Vida de una Solicitud

```
┌──────────────┐
│   CREADA     │  Usuario solicita acceso
│              │  Estado: pendiente
└──────┬───────┘
       │
       ├─────────────────────────────────┐
       │                                 │
       ↓                                 ↓
┌──────────────┐                  ┌──────────────┐
│  APROBADA    │  Admin aprueba   │  RECHAZADA   │  Admin rechaza
│              │  Estado: aprobada│              │  Estado: rechazada
└──────┬───────┘                  └──────────────┘
       │
       ↓
┌──────────────┐
│  USUARIO     │
│  UNIDO       │
│              │
│  • empresa_id│
│  • rol       │
│  • activo    │
└──────────────┘
```

## 🔍 Decisiones del Sistema

### Al Registrarse
```
Usuario completa registro
        ↓
¿Ya tiene empresa_id?
        │
  ┌─────┴─────┐
  NO          SÍ
  ↓           ↓
/setup     /dashboard
```

### Al Iniciar Sesión
```
Usuario inicia sesión
        ↓
¿Tiene empresa_id?
        │
  ┌─────┴─────┐
  NO          SÍ
  ↓           ↓
/setup     /dashboard
```

### En /setup
```
Usuario en /setup
        ↓
¿Ya tiene empresa_id?
        │
  ┌─────┴─────┐
  NO          SÍ
  ↓           ↓
Mostrar     /dashboard
opciones    (redirigir)
```

### Al Procesar Invitación
```
Usuario hace clic en enlace
        ↓
¿Token válido?
        │
  ┌─────┴─────┐
  NO          SÍ
  ↓           ↓
Error       ¿Expirado?
mensaje         │
          ┌─────┴─────┐
          NO          SÍ
          ↓           ↓
      Procesar     Error
      unión       mensaje
```

## 📁 Estructura de Archivos

```
formulici/
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   └── auth/
│   │   │       └── _components/
│   │   │           ├── register-form.tsx    ← Modificado
│   │   │           └── login-form.tsx       ← Modificado
│   │   ├── setup/
│   │   │   ├── page.tsx                     ← Nuevo
│   │   │   ├── create/
│   │   │   │   └── page.tsx                 ← Nuevo
│   │   │   └── join/
│   │   │       └── page.tsx                 ← Nuevo
│   │   └── dashboard/
│   │       └── page.tsx
│   └── lib/
│       ├── validations/
│       │   └── auth.ts                      ← Modificado
│       └── utils/
│           └── invitaciones.ts              ← Nuevo
├── supabase/
│   └── migrations/
│       ├── 20250128000000_initial_schema.sql
│       └── 20250128000001_setup_flow_update.sql  ← Nuevo
├── SETUP_FLOW_CHANGES.md                    ← Nuevo
├── INVITACIONES_EJEMPLOS.md                 ← Nuevo
├── IMPLEMENTACION.md                        ← Nuevo
└── FLUJO_VISUAL.md                          ← Este archivo
```

## 🎯 Puntos Clave

1. **Registro Sin Rol**: El usuario se registra sin elegir rol
2. **Setup Flexible**: Puede crear empresa O unirse a una
3. **Doble Método**: Invitación (token) o Solicitud (RNC)
4. **Seguridad RLS**: Permisos estrictos por rol
5. **Auto-Procesamiento**: Invitaciones se procesan automáticamente
6. **Aprobación Manual**: Solicitudes requieren aprobación de admin

---

**Para más detalles técnicos, consulta:**
- `SETUP_FLOW_CHANGES.md` - Cambios completos
- `INVITACIONES_EJEMPLOS.md` - Ejemplos de código
- `IMPLEMENTACION.md` - Guía de implementación
