# Quick Start - Interfaz de Cotización

## Pasos de Instalación Rápida

### 1. Ejecutar Migración de Base de Datos

```bash
# Opción A: Usando Supabase CLI (recomendado)
cd /Users/pabloholguin/desarrollo2/formulici
npx supabase db push --file migrations/quotes_tables.sql

# Opción B: Manualmente en Supabase Dashboard
# 1. Ir a: https://supabase.com/dashboard/project/YOUR_PROJECT/sql
# 2. Copiar el contenido de migrations/quotes_tables.sql
# 3. Pegar y ejecutar
```

### 2. Iniciar Servidor de Desarrollo

```bash
cd /Users/pabloholguin/desarrollo2/formulici
npm run dev
```

### 3. Acceder a la Aplicación

Abrir navegador en: `http://localhost:3000/quotes`

### 4. Crear Primera Cotización

1. Hacer clic en "Nueva Cotización"
2. Completar el nombre del cliente
3. En la tabla de productos:
   - Escribir para buscar un producto
   - O hacer clic en "+ Crear nuevo producto"
4. Ajustar cantidad y descuento
5. Ver totales calculados automáticamente
6. Hacer clic en "Guardar Borrador"

## Archivos Creados

### Componentes
- [src/components/quotes/quote-form.tsx](src/components/quotes/quote-form.tsx) - Formulario principal
- [src/components/quotes/quote-lines-table.tsx](src/components/quotes/quote-lines-table.tsx) - Tabla editable
- [src/components/quotes/totals-box.tsx](src/components/quotes/totals-box.tsx) - Caja de totales
- [src/components/quotes/create-product-dialog.tsx](src/components/quotes/create-product-dialog.tsx) - Dialog de creación
- [src/components/quotes/index.ts](src/components/quotes/index.ts) - Exports

### Páginas
- [src/app/(main)/quotes/page.tsx](src/app/(main)/quotes/page.tsx) - Lista de cotizaciones
- [src/app/(main)/quotes/new/page.tsx](src/app/(main)/quotes/new/page.tsx) - Nueva cotización

### API
- [src/app/api/quotes/route.ts](src/app/api/quotes/route.ts) - GET/POST quotes
- [src/app/api/products/route.ts](src/app/api/products/route.ts) - GET/POST products (ya existía)

### Utilidades
- [src/lib/utils/calculations.ts](src/lib/utils/calculations.ts) - Lógica de cálculos
- [src/lib/validations/quote.ts](src/lib/validations/quote.ts) - Schemas de Zod
- [src/lib/utils.ts](src/lib/utils.ts) - Agregada función debounce

### Base de Datos
- [migrations/quotes_tables.sql](migrations/quotes_tables.sql) - Migración completa

### Documentación
- [QUOTE_IMPLEMENTATION.md](QUOTE_IMPLEMENTATION.md) - Documentación completa
- [QUICK_START_QUOTES.md](QUICK_START_QUOTES.md) - Este archivo

## Características Principales

✅ **Autocomplete de Productos**: Búsqueda en tiempo real
✅ **Creación Inline**: Crear productos sin salir de la cotización
✅ **Field Arrays**: Agregar/eliminar/duplicar líneas dinámicamente
✅ **Cálculos Automáticos**: Subtotal, descuentos, ITBIS y total
✅ **Validaciones**: Zod con mensajes de error en tiempo real
✅ **UX tipo Odoo**: Interfaz intuitiva y profesional
✅ **TypeScript**: Completamente tipado
✅ **Responsive**: Funciona en móvil y desktop

## Testing Rápido

### Probar Búsqueda de Productos
```bash
# Crear un producto de prueba primero
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Laptop Dell",
    "descripcion": "Laptop Dell Inspiron 15",
    "precio_base": 45000,
    "impuesto_por_defecto": 18,
    "unidad": "UND",
    "activo": true
  }'

# Buscar productos
curl "http://localhost:3000/api/products?search=Laptop&activo=true"
```

### Probar Creación de Cotización
```bash
curl -X POST http://localhost:3000/api/quotes \
  -H "Content-Type: application/json" \
  -d '{
    "clientName": "Cliente Test",
    "date": "2025-10-30T00:00:00Z",
    "currency": "DOP",
    "lines": [
      {
        "productId": "uuid-del-producto",
        "productName": "Laptop Dell",
        "quantity": 2,
        "unitPrice": 45000,
        "discount": 5,
        "taxRate": 18
      }
    ]
  }'
```

## Troubleshooting Rápido

**Error: "No autenticado"**
- Solución: Hacer login primero en `/auth/login`

**Error: "Organización no encontrada"**
- Solución: Completar setup en `/setup`

**No se ven productos en autocomplete**
- Solución: Crear productos primero o verificar que existan productos activos

**Los totales están en 0**
- Solución: Verificar que los campos de cantidad y precio tengan valores > 0

## Próximos Pasos

Después de la instalación, puedes:

1. **Personalizar estilos**: Editar componentes en `src/components/quotes/`
2. **Agregar validaciones**: Modificar schemas en `src/lib/validations/quote.ts`
3. **Implementar PDF**: Agregar jsPDF para generar cotizaciones en PDF
4. **Agregar email**: Implementar envío de cotizaciones por correo
5. **Dashboard**: Crear estadísticas de cotizaciones

## Soporte

Ver documentación completa en: [QUOTE_IMPLEMENTATION.md](QUOTE_IMPLEMENTATION.md)

---

¡Listo para crear cotizaciones profesionales tipo Odoo! 🚀
