# Sin Barreras – Extensión de Accesibilidad y Guía de Trámites

Extensión de navegador (Manifest V3) derivada del núcleo visual de **OcuAdapt** y diseñada para acompañar al ecosistema **Sin Barreras / NoLimits**. Combina dos capas independientes:

1. **Capa de adaptación visual 100 % local (`src/core/`):**
   - Corrección cromática (ChromaVision Engine: protanopia, deuteranopia y tritanopia con intensidad regulable).
   - Contraste WCAG 2.2 AA ($\ge 4.5:1$) y modo alto contraste invertido AAA ($\ge 7:1$).
   - Escalado de texto reversible (100 %–200 %), espaciado WCAG 1.4.12 y tipografías legibles (*Atkinson Hyperlegible* e *Inter*, empaquetadas localmente).
   - Foco visible reforzado (WCAG 2.4.7 y 2.4.11), guía de lectura (*Reading Mask*) y codificación redundante de estados (WCAG 1.4.1).
   - Exclusión de sitios y test orientativo de visión del color.

2. **Guía de trámites asistida por IA bajo demanda (`src/assistant/` + `src/extension/sidepanel/`):**
   - Panel lateral persistente (*Side Panel*) que se abre desde el popup de la extensión.
   - Extrae únicamente la estructura semántica de la página actual (títulos, botones, enlaces, etiquetas de formularios y alertas visibles) cuando el usuario lo solicita.
   - Se conecta al backend proxy de **NoLimits** (`POST /api/asistente`). **Nunca** incluye claves de API de IA dentro de la extensión.

---

## Aviso de privacidad

- **Capa visual:** funciona 100 % en local en tu navegador, sin telemetría ni envío de datos.
- **Asistente IA:** solo actúa **bajo demanda** cuando el usuario presiona el botón de consulta en el panel lateral. El extractor de DOM (`src/assistant/domExtractor.ts`) **nunca lee ni transmite valores de `<input>`, `<textarea>`, `<select>`, contraseñas ni datos personales**.

---

## Instalación en modo desarrollador (Chrome / Edge / Brave)

1. Instala dependencias y compila la extensión:
   ```powershell
   npm install
   npm run build
   ```
2. Abre `chrome://extensions` (o `edge://extensions`).
3. Activa el **Modo de desarrollador**.
4. Haz clic en **Cargar descomprimida** y selecciona la carpeta `dist/`.
5. *(Opcional)* Si vas a probar el banco de pruebas local (`file://`), activa **Permitir acceso a URL de archivo** en los detalles de la extensión.

> **Nota:** Si también tienes instalada la extensión original `OcuAdapt`, desactívala temporalmente mientras pruebas en la misma pestaña para evitar dos capas de filtros visuales superpuestas.

---

## Scripts de desarrollo

- `npm run typecheck` — Verificación estricta de TypeScript (`tsc --noEmit`).
- `npm test` — Ejecución de pruebas unitarias con Vitest + jsdom.
- `npm run build` — Compilación con esbuild hacia `dist/`.
- `npm run zip` — Empaquetado de `dist/` en `sin-barreras-extension.zip`.

---

## Estructura del proyecto

```text
src/
├── core/                  # Motor visual 100 % local (intacto de OcuAdapt)
├── assistant/             # Módulo de guía IA bajo demanda (desacoplado de core/)
│   ├── domExtractor.ts    # Extractor sanitizado de estructura DOM (nunca valores de inputs)
│   ├── highlighter.ts     # Resaltador accesible en página (con HOST_ATTR)
│   ├── apiClient.ts       # Cliente fetch hacia POST /api/asistente (NoLimits)
│   └── index.ts
└── extension/
    ├── manifest.json      # Manifest V3 + Side Panel
    ├── icons/             # Iconos PNG oficiales (16, 48, 128 px)
    ├── background.ts      # Service worker (inicialización de almacenamiento)
    ├── content.ts         # Motor visual + mensajería del asistente
    ├── storage.ts         # Claves sinbarreras.profile y sinbarreras.assistant
    ├── popup/             # Controles rápidos visuales + acceso al Side Panel
    ├── sidepanel/         # Panel lateral persistente de la Guía IA
    └── colortest/         # Test orientativo de visión del color
test-harness/              # Banco de pruebas local de regresión visual
tests/                     # Pruebas unitarias (core, mvp1, assistant)
```

---

## Licencias

- Código fuente: **MIT**.
- Tipografías empaquetadas (*Atkinson Hyperlegible*, *Inter*): **SIL Open Font License (OFL)**.
