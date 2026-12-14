# Sin Barreras Extension – Log de desarrollo

> **Repositorio:** `sin-barreras-extension` (derivado de `Jack-Escobar/OcuAdapt`, con remoto `upstream` apuntando al original).
> **Integración:** comparte contrato `POST /api/asistente` con el proyecto **NoLimits**.

## Decisiones de arquitectura
- **`src/core/` intacto y 100 % offline:** conserva todo el motor visual local de OcuAdapt sin dependencias de red ni IA.
- **Identidad separada de OcuAdapt:**
  - `storage.ts`: claves `sinbarreras.profile` y `sinbarreras.assistant`.
  - `content.ts`: guardián `window.__sinbarreras_content_injected`, instancia `window.__sinbarreras_adapter` y mensajería `sinbarreras:*`.
  - `manifest.json`: nombre *Sin Barreras – Accesibilidad y Guía de Trámites*, iconos PNG (16/48/128 px), permiso `sidePanel`, `tabs` y `host_permissions` limitado al backend proxy.
- **Privacidad en el asistente (`src/assistant/`):**
  - `domExtractor.ts` solo lee encabezados, botones, enlaces, etiquetas (`<label>`) y alertas visibles; **nunca** lee valores de `<input>`, `<textarea>` o `<select>`.
  - `highlighter.ts` inyecta elementos con `HOST_ATTR` (`data-ocuadapt`) para que `DomAdapter` no modifique sus estilos ni contraste.
  - `apiClient.ts` consulta al backend proxy de NoLimits; cero API Keys en la extensión.

## Estado por fase (✅ hecho · 🟡 parcial · ⬜ pendiente)
| Fase | Tarea | Estado |
|---|---|---|
| Base (Paso 1–2) | Clonado desde OcuAdapt, remotos `origin`/`upstream`, verificación base | ✅ |
| Identidad (Paso 3) | `package.json`, `manifest.json`, iconos PNG, `storage.ts`, `content.ts`, `popup/`, `i18n.ts` | ✅ |
| Limpieza (Paso 4) | Retiro de `src/widget/`, mockups de OcuAdapt y doc Cap. VII; nuevos `README.md` y log | ✅ |
| Esqueleto IA (Paso 5) | `src/assistant/` (`domExtractor`, `highlighter`, `apiClient`), `src/extension/sidepanel/`, `build.mjs`, pruebas unitarias | ✅ |
| Verificación (Paso 6) | `typecheck`, `test` (33/33), `build` y commit/push en `setup/sin-barreras-base` | ✅ |
| Integración real | Conectar `sidepanel` con `POST /api/asistente` de NoLimits (CORS + `domContext` en producción) | ⬜ |

## Bitácora
- 2026-12-14 – Preparación inicial de **Sin Barreras Extension** en rama `setup/sin-barreras-base`:
  - Separación completa de identidad respecto a `OcuAdapt` (`sinbarreras.*` en storage, mensajería y globales).
  - Generación de iconos PNG oficiales (`16`, `48`, `128` px) en `src/extension/icons/`.
  - Retiro de artefactos exclusivos de OcuAdapt (`src/widget/`, mockups EsSalud/UNCP, `documentacion_cap7_OcuAdapt.md`).
  - Creación del esqueleto de `src/assistant/` (`domExtractor.ts`, `highlighter.ts`, `apiClient.ts`) y `src/extension/sidepanel/`.
  - Actualización de `manifest.json` (MV3 + Side Panel) y `build.mjs`.
