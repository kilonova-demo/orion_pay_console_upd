# ORION · Pago a proveedores (consola actualizada)

Maqueta funcional de ORION para el módulo de pago a proveedores, por Kilonova Soft. Versión del 29 de diciembre de 2026.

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

La entrada es la corporativa. Para ver las otras dos propuestas, agregue `?intro=modular` o `?intro=recorrido` a la dirección. Para abrir la maqueta en inglés, agregue `?lang=en`.

## Novedades de esta versión

- Valores de monedas por fecha, con corrección justificada; salario mínimo y festivos.
- Estructuras contables con niveles, máscara y clasificaciones, su catálogo de cuentas y los planes de centro de costo. Cada catálogo se descarga en Excel.
- Horario de acceso por franjas y excepciones por fecha.
- Inactivar, reactivar y eliminar piden confirmación, y dicen qué lo impide cuando no se puede.
- Formularios en cuadrícula: las casillas de un mismo grupo comparten renglón.
- Diseño del flujo: tipos de comprobante, secciones y complemento por tipo, etapas y roles por etapa.
- Tiempos y semáforo: un valor general y otro por tipo.
- Módulos de ORION, permisos por rol, confirmación de otra persona y tipos de negocio con sus subtipos.
- Urgencia de cada tarea: Urgente, Medio o Puede esperar.
- Aviso cuando otra persona tiene abierta la misma tarea.
- Asignación automática al vencer una tarea y listas cautelares.
- Mis tareas reemplaza a la bandeja y muestra solo lo pendiente de cada persona: tipos a la izquierda (Créditos, Pagos, Compras y Contratos), lista al lado, selección a la derecha y detalle en ventana.
- Transacciones y Consultas: todas las opciones a la vista, en cuadrícula y por grupos.
- El tipo de operación se elige en una lista desplegable.
- Entrada corporativa con ocho conceptos; cada uno explica qué significa al pasar el cursor o con Tab.
- Configuración completa en una sola entrada del menú, agrupada en General, Flujos y automatizaciones, y Terceros.
- Todas las tablas de configuración tienen Ver, Editar y Eliminar, flechas de orden, filtros, búsqueda con sugerencias y formulario de alta.
- Un buscador encuentra cualquier configuración, parámetro o registro.
- Parámetros con bitácora, editor de mensajes, calendario de festivos, canales con aprobación y asistente para vincular terceros.
- Lo que falta por definir lleva la etiqueta «Pendiente de definición».
- Acceso con usuario y contraseña.
- Nueva operación por tipo: el formulario pide solo lo que necesita cada tipo.
- Firmas según el monto. Solo tesorería confirma el pago.
- Comentarios y prórrogas en cualquier momento, y motivo obligatorio cuando la operación está vencida.
- Columna Acciones homologada en las listas. El Histórico está en Consultas y solo permite consultar.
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
