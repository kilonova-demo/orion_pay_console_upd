# ORION · Pago a proveedores (consola actualizada)

Maqueta funcional de ORION para el módulo de pago a proveedores, por Kilonova Soft. Versión del 23 de diciembre de 2026.

## Qué hay en el repositorio

| Carpeta | Qué es | Cómo se abre |
|---|---|---|
| `/` (raíz) | Maqueta en HTML, CSS y JavaScript, sin dependencias | GitHub Pages, o abra `index.html` en el navegador |
| `react/` | La misma maqueta en React y Ant Design, ya compilada | GitHub Pages en `/react/` |
| `codigo-react/` | Código fuente de la versión React (Vite, React 18, TypeScript, Ant Design 5, TanStack Query) | `npm install` y luego `npm run dev` o `npm run build` |

## Cómo entrar

Use cualquiera de los usuarios de la demostración, con la contraseña `Orion2026`. La lista aparece en el acceso, en «Usuarios de la demostración».

| Usuario | Perfil |
|---|---|
| patricia.salazar | Gerencia de operaciones |
| edgar.moreno | Jefe de operaciones |
| marcela.castro | Analista de cuentas por pagar |
| laura.gomez | Autorizadora de pagos |
| julian.rios | Tesorero |

Para ver directo una propuesta de entrada, agregue `?intro=corporativa`, `?intro=modular` o `?intro=recorrido` a la dirección. Para abrir la maqueta en inglés, agregue `?lang=en`.

## Novedades de esta versión

- Configuración completa en una sola entrada del menú, agrupada en General, Por proceso y Terceros: 31 pantallas.
- Todas las tablas de configuración tienen Ver, Editar y Eliminar, flechas de orden, filtros, búsqueda con sugerencias y formulario de alta.
- Un buscador encuentra cualquier configuración, parámetro o registro.
- Parámetros con bitácora, editor de mensajes, calendario de festivos, canales con aprobación y asistente para vincular terceros.
- Lo que falta por definir lleva la etiqueta «Pendiente de definición».
- Tres propuestas de animación de entrada y acceso con usuario y contraseña.
- Nueva operación por tipo: el formulario pide solo lo que necesita cada tipo.
- Firmas según el monto. Solo tesorería confirma el pago.
- Comentarios y prórrogas en cualquier momento, y motivo obligatorio cuando la operación está vencida.
- Columna Acciones homologada en las bandejas. El Histórico solo permite consultar.
- Tipos de operación editable.
- Menú del usuario con tema oscuro, pausa de animaciones, inglés, asistente Orión y cierre de sesión.
- Bandeja con filtros (proveedor, negocio, tipo, etapa, alerta), agrupación con totales y cierre en bloque: una a una, por grupo o todas.
- Bandeja en tarjetas (vista inicial) o en tabla, con 10 operaciones por página. Se recuerda la última vista elegida.
- Al ordenar se resalta solo el encabezado de la columna y el degradado de urgencia recorre la fila sin cortes.
- Flechas de orden en los encabezados de las tablas y botones Anterior y Siguiente en el detalle, en el mismo orden de la tabla.
- Configuración con favoritos y recientes. Sus límites se cambian en Parámetros generales.
- Alertas con filtros Nuevas, Leídas y Todas, más filtro por nivel. «Limpiar todas» deja el contador en cero; las leídas siguen consultables.
- Entrada corporativa con una foto de torres de oficinas de fondo y tres puntos breves, y entrada Modular con los conectores detrás de los módulos. En la versión React, los indicadores cuentan al aparecer.

Todos los datos son de ejemplo. Los cambios duran mientras la página esté abierta.
