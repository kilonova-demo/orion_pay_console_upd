# ORION · Pago a proveedores (React + Ant Design)

Maqueta funcional del flujo de pagos, lista para que el equipo la adapte. Los datos, los correos, el banco y las respuestas de Orión son simulados y se reinician al recargar.

## Stack
- Vite 5, React 18, TypeScript en modo estricto.
- Ant Design v5: tokens en `src/theme/tokens.ts`, ajustes por componente en `src/theme/antdTheme.ts`.
- Un archivo CSS con clases BEM junto a cada componente. Sin `style` en los componentes.
- react-router-dom v6: todas las rutas están dentro de `MainLayout`, en `src/app/router.tsx`.
- TanStack Query para todas las consultas y cambios de datos.
- Contextos de React en `src/providers/`.

## Cómo correrlo
Requiere Node 18 o superior.

```bash
npm install
npm run dev        # http://localhost:5190
npm run typecheck
npm run build      # genera dist/
```

Acceso directo por perfil: `?perfil=psalazar` (gerencia), `emoreno` (jefe), `mcastro` (analista), `lgomez` (autorizadora) o `jrios` (tesorero).

## Publicar
`npm run build` y suba el contenido de `dist/`. Las rutas usan `#` y los archivos son relativos, así que funciona en GitHub Pages sin configurar nada. Si publica desde una rama, incluya un archivo vacío `.nojekyll`. No suba el código fuente como sitio: el navegador necesita la versión compilada.

## Estructura
| Carpeta | Contenido |
| --- | --- |
| `src/app` | Proveedores raíz y rutas |
| `src/layouts/MainLayout` | Barra superior, menú lateral, navegación móvil y barra de demostración |
| `src/pages` | Acceso, Gerencia, Tablero, Bandeja (Mis tareas), Cuadrícula (Transacciones y Consultas), Consulta, Histórico, Operación y Configuración |
| `src/components` | Piezas compartidas: etiquetas, plazos, detalle, comprobante contable, visor de reportes, alertas, Orión |
| `src/hooks/usePagos.ts` | Todas las consultas y mutaciones |
| `src/services/pagosApi.ts` | Única puerta a los datos |
| `src/services/mock` | Servidor simulado |
| `src/domain` | Reglas sin React: plazos, liquidación, asientos contables, catálogos, validación |
| `src/types` | Contrato de datos |
| `src/theme` | Tokens, tema de Ant Design y CSS global |

## Conectar el backend
1. Cambie las funciones de `src/services/pagosApi.ts` por llamadas a su API, con los mismos tipos. Pantallas y hooks no cambian.
2. Cada cambio devuelve `{ avisos }`, que se muestran como notificaciones.
3. Los errores de validación del servidor se lanzan como `ErrorValidacion`; el formulario los ubica en su campo (`lineas.0.base`).
4. El tiempo real es una consulta cada 20 s en `TiempoRealProvider`. Con WebSocket o SSE, invalide `['pagos']` al recibir cada evento.
5. Reemplace el selector de perfiles por el inicio de sesión real en `SesionProvider` y `pages/Acceso`.
6. Conecte el asistente en `pagosApi.consultarAsistente`.
7. Quite `BarraDemo` de `MainLayout` y la carpeta `services/mock`. La fecha de la demo (`HOY`) está en `src/domain/parametros.ts`; las tarifas y plazos también.

## Dónde ajustar
- Cliente (nombre, NIT, logo): `src/domain/cliente.ts` y `public/img/cliente_simbolo.svg`.
- Pantallas, tablas, campos y reglas de Configuración: `src/domain/configuracion/`. `datos.js` y `logica.js` son copias generadas de la versión HTML; los favoritos iniciales están en `index.ts`.
- Listas cautelares: textos en `src/domain/listas.ts` y coincidencias de ejemplo (`COINCIDENCIAS`) en `src/services/mock/semillas.ts`. El caso es PAG-000145, perfil Marcela Castro.
- Plazos, alertas, festivos y cierre bancario iniciales: `src/domain/parametros.ts`. Jefatura los cambia en Configuración, Tiempos y alertas.
- Cuentas contables: `src/domain/contabilidad.ts`. Son un ejemplo; contabilidad debe confirmarlas.
- Datos de gerencia: `src/services/mock/gerencia.ts`.
- Reportes: `ReporteOperacion` y `ReporteGerencia`. El PDF lo genera el diálogo de impresión del navegador, sin librerías.

## Criterios de diseño
- Rojo y ámbar significan urgencia y nada más. Siempre van con icono y texto.
- La barra superior es translúcida y se aclara al pasar sobre el contenido. Tema y pausa de animaciones están en el menú del usuario.
- Las animaciones se apagan con la preferencia del sistema o desde ese menú.
