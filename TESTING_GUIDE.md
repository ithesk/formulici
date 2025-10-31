# 🧪 Guía de Testing - Tender Items Table

## Testing Manual Paso a Paso

### Pre-requisitos
```bash
# Asegurar que las dependencias estén instaladas
npm install

# Verificar que el build funciona
npm run build

# Iniciar servidor de desarrollo
npm run dev
```

---

## Escenarios de Prueba

### 1️⃣ Creación de Nueva Licitación

**Pasos:**
1. Navegar a: `http://localhost:3000/tenders/create`
2. Llenar campos básicos (título, institución, fecha, etc.)
3. Scrollear hasta la sección "Propuesta Económica"

**Verificar:**
- ✅ La tabla MUI DataGrid se renderiza correctamente
- ✅ Hay 1 fila vacía por defecto
- ✅ Botón "Añadir ítem" está visible en la toolbar
- ✅ Panel de totales muestra RD$ 0.00

**Resultado Esperado**: Tabla visible con 1 fila editable

---

### 2️⃣ Agregar Nuevo Ítem

**Pasos:**
1. Click en botón "Añadir ítem" en la toolbar
2. Observar nueva fila agregada

**Verificar:**
- ✅ Nueva fila se agrega al final
- ✅ Nueva fila entra en modo edición automáticamente
- ✅ Focus está en la celda "Producto/Servicio"
- ✅ Contador de filas aumenta

**Resultado Esperado**: Nueva fila en modo edición

---

### 3️⃣ Edición de Celda Simple

**Pasos:**
1. Doble clic en celda "Cantidad"
2. Escribir valor: `10`
3. Presionar Enter

**Verificar:**
- ✅ Celda entra en modo edición
- ✅ Input numérico aparece
- ✅ Valor se guarda al presionar Enter
- ✅ Cálculos se actualizan (subtotal, total)

**Resultado Esperado**: Valor guardado y cálculos actualizados

---

### 4️⃣ Autocompletado de Producto

**Pasos:**
1. Doble clic en celda "Producto / Servicio"
2. Escribir: `lap` (para buscar laptops)
3. Esperar resultados (300ms)
4. Seleccionar un producto de la lista

**Verificar:**
- ✅ Autocomplete se abre con TextField
- ✅ Se muestra loader mientras busca
- ✅ Resultados aparecen con información del producto
- ✅ Al seleccionar, auto-llena todos los campos:
  - Descripción
  - Código UNSPSC
  - Unidad
  - Precio Unitario
  - ITBIS
- ✅ Modo edición se cierra automáticamente

**Resultado Esperado**: Todos los campos auto-llenados

---

### 5️⃣ Crear Nuevo Producto desde Tabla

**Pasos:**
1. Doble clic en celda "Producto / Servicio"
2. Escribir: `Producto Nuevo de Prueba`
3. Esperar resultados
4. Click en "Crear nuevo producto "Producto Nuevo de Prueba""
5. Llenar modal de creación:
   - Nombre: `Producto Nuevo de Prueba`
   - Unidad: `Unidad`
   - Precio: `5000`
   - ITBIS: `18`
6. Click en "Crear producto"

**Verificar:**
- ✅ Opción "Crear nuevo producto" aparece en lista
- ✅ Modal se abre al hacer click
- ✅ Campos del modal se llenan con nombre buscado
- ✅ Al crear, modal se cierra
- ✅ Producto nuevo auto-llena la fila
- ✅ Toast de éxito se muestra

**Resultado Esperado**: Producto creado y fila auto-llenada

---

### 6️⃣ Cálculos Automáticos

**Configuración:**
- Cantidad: `10`
- Precio Unitario: `1000`
- ITBIS: `18`

**Pasos:**
1. Editar campo "Cantidad" → `10`
2. Editar campo "Precio Unitario" → `1000`
3. Editar campo "ITBIS %" → `18`
4. Salir de modo edición (Enter o click fuera)

**Verificar Cálculos:**
- ✅ Subtotal = 10 × 1,000 = **RD$ 10,000.00**
- ✅ Impuestos = 10,000 × 18% = **RD$ 1,800.00**
- ✅ Total = 10,000 + 1,800 = **RD$ 11,800.00**

**Verificar Panel de Totales:**
- ✅ Subtotal: **RD$ 10,000.00**
- ✅ ITBIS e Impuestos: **RD$ 1,800.00**
- ✅ Total General: **RD$ 11,800.00**

**Resultado Esperado**: Cálculos correctos en tiempo real

---

### 7️⃣ Duplicar Ítem

**Pasos:**
1. Configurar primer ítem con valores específicos
2. Click en icono de **Copy** (copiar) en columna Acciones
3. Observar nueva fila

**Verificar:**
- ✅ Nueva fila se agrega al final
- ✅ Todos los valores son copiados excepto ID
- ✅ Totales se actualizan correctamente
- ✅ Ambas filas son independientes

**Resultado Esperado**: Fila duplicada con mismos valores

---

### 8️⃣ Eliminar Ítem

**Escenario A: Eliminar con múltiples items**

**Pasos:**
1. Asegurar que hay al menos 2 items
2. Click en icono de **Trash2** (papelera) en una fila
3. Observar resultado

**Verificar:**
- ✅ Fila se elimina inmediatamente
- ✅ Totales se actualizan
- ✅ Otras filas no se afectan

**Escenario B: Intentar eliminar último item**

**Pasos:**
1. Eliminar todos los items excepto 1
2. Intentar eliminar el último

**Verificar:**
- ✅ Botón de eliminar está deshabilitado
- ✅ No se puede eliminar el último item
- ✅ Validación de mínimo 1 item funciona

**Resultado Esperado**: No se puede eliminar último item

---

### 9️⃣ Cancelar Edición

**Pasos:**
1. Doble clic en celda "Precio Unitario"
2. Escribir nuevo valor
3. Presionar **Escape** (sin Enter)

**Verificar:**
- ✅ Modo edición se cancela
- ✅ Valor NO se guarda
- ✅ Valor original se mantiene
- ✅ No hay cambios en cálculos

**Resultado Esperado**: Cambios descartados correctamente

---

### 🔟 Validaciones de Campos

**Cantidad:**
- Intentar valor negativo: `-5`
  - ✅ Se convierte a `0`
- Intentar texto: `abc`
  - ✅ Se convierte a `0`

**Precio Unitario:**
- Intentar valor negativo: `-100`
  - ✅ Se convierte a `0`

**ITBIS %:**
- Intentar valor > 100: `150`
  - ✅ Se limita a `100`
- Intentar valor negativo: `-10`
  - ✅ Se convierte a `0`

**Resultado Esperado**: Validaciones funcionan correctamente

---

### 1️⃣1️⃣ Múltiples Ítems y Totales

**Configuración:**
Crear 3 items:

**Item 1:**
- Cantidad: `5`
- Precio: `2000`
- ITBIS: `18%`
- Subtotal: `10,000`
- Impuestos: `1,800`
- Total: `11,800`

**Item 2:**
- Cantidad: `10`
- Precio: `500`
- ITBIS: `0%`
- Subtotal: `5,000`
- Impuestos: `0`
- Total: `5,000`

**Item 3:**
- Cantidad: `1`
- Precio: `15000`
- ITBIS: `18%`
- Subtotal: `15,000`
- Impuestos: `2,700`
- Total: `17,700`

**Verificar Totales Generales:**
- ✅ Subtotal: **RD$ 30,000.00** (10k + 5k + 15k)
- ✅ ITBIS: **RD$ 4,500.00** (1.8k + 0 + 2.7k)
- ✅ Total: **RD$ 34,500.00** (30k + 4.5k)

**Resultado Esperado**: Totales correctos con múltiples items

---

### 1️⃣2️⃣ Guardar Licitación Completa

**Pasos:**
1. Llenar todos los campos del formulario
2. Configurar al menos 2 items en la tabla
3. Scroll hasta el final
4. Click en "Guardar licitación" o "Crear licitación"

**Verificar:**
- ✅ Validación de formulario pasa
- ✅ Items se incluyen en el payload
- ✅ Request POST se envía correctamente
- ✅ Licitación se crea en la base de datos
- ✅ Redirección a página de detalle
- ✅ Toast de éxito se muestra

**Resultado Esperado**: Licitación guardada exitosamente

---

### 1️⃣3️⃣ Editar Licitación Existente

**Pasos:**
1. Abrir licitación existente en modo edición
2. Modificar items existentes
3. Agregar nuevos items
4. Eliminar algún item
5. Guardar cambios

**Verificar:**
- ✅ Items existentes se cargan correctamente
- ✅ Modificaciones se reflejan
- ✅ Nuevos items se agregan
- ✅ Items eliminados no se guardan
- ✅ Request PUT actualiza correctamente

**Resultado Esperado**: Cambios guardados correctamente

---

### 1️⃣4️⃣ Modo Solo Lectura

**Pasos:**
1. Abrir licitación con `editable={false}`
2. Intentar hacer doble clic en celdas

**Verificar:**
- ✅ Tabla muestra datos correctamente
- ✅ NO se puede editar ninguna celda
- ✅ Botón "Añadir ítem" no está visible
- ✅ Columna de Acciones está vacía
- ✅ Totales se muestran correctamente

**Resultado Esperado**: Tabla en modo solo lectura

---

## Testing de Performance

### Stress Test: Muchos Ítems

**Pasos:**
1. Agregar 50+ items a la tabla
2. Editar valores en diferentes filas
3. Duplicar varias filas
4. Observar performance

**Verificar:**
- ✅ Tabla no se congela
- ✅ Scroll es fluido
- ✅ Edición responde rápidamente
- ✅ Cálculos son instantáneos
- ✅ Memory usage es razonable

---

## Checklist de Verificación Final

### Funcionalidad
- [ ] Agregar ítem funciona
- [ ] Editar celda funciona
- [ ] Guardar con Enter funciona
- [ ] Cancelar con Escape funciona
- [ ] Duplicar ítem funciona
- [ ] Eliminar ítem funciona (excepto último)
- [ ] Autocompletado de producto funciona
- [ ] Crear nuevo producto funciona
- [ ] Cálculos automáticos correctos
- [ ] Totales generales correctos

### Validaciones
- [ ] Cantidad > 0
- [ ] Precio >= 0
- [ ] ITBIS 0-100%
- [ ] Mínimo 1 item
- [ ] Campos requeridos validados

### Integración
- [ ] Sincronización con React Hook Form
- [ ] Validación Zod activa
- [ ] Guardar licitación completa
- [ ] Editar licitación existente
- [ ] Modo solo lectura funciona

### UX/UI
- [ ] Tabla responsive
- [ ] Focus correcto al agregar
- [ ] Iconos descriptivos
- [ ] Formato de moneda correcto
- [ ] Tooltips útiles
- [ ] Mensajes de ayuda claros

### Performance
- [ ] Sin lag al editar
- [ ] Cálculos instantáneos
- [ ] Scroll fluido
- [ ] Memory usage bajo
- [ ] Build sin errores

---

## Errores Comunes y Soluciones

### Error: "Cannot read property 'X' of undefined"
**Causa**: Valor inicial undefined
**Solución**: Verificar valores por defecto (`|| ""` o `?? 0`)

### Error: "Failed to compile"
**Causa**: Error de tipos TypeScript
**Solución**: Revisar tipos en columnas y handlers

### Error: Cálculos incorrectos
**Causa**: Valores NaN o Infinity
**Solución**: Usar `Number.isFinite()` y validaciones

### Error: Autocompletado no busca
**Causa**: API de productos no responde
**Solución**: Verificar endpoint `/api/products` y autenticación

---

## Comandos Útiles

```bash
# Desarrollo
npm run dev

# Build
npm run build

# Linting
npm run lint

# Ver logs en tiempo real
npm run dev | grep -i "tender"

# Verificar dependencias
npm list @mui/material @mui/x-data-grid
```

---

## Reportar Bugs

Si encuentras algún problema durante el testing:

1. Anotar **pasos exactos** para reproducir
2. Incluir **valores** usados en los campos
3. Tomar **screenshot** si aplica
4. Revisar **consola** del browser (F12)
5. Revisar **logs** del servidor

---

## Testing Completado ✅

Una vez completados todos los escenarios:

```
[✓] Todas las funcionalidades probadas
[✓] Validaciones verificadas
[✓] Integración confirmada
[✓] Performance aceptable
[✓] UX satisfactoria
```

**Estado**: ✅ LISTO PARA PRODUCCIÓN

---

**Fecha de Testing**: _________________
**Tester**: _________________
**Resultado**: ☐ Aprobado ☐ Requiere ajustes
