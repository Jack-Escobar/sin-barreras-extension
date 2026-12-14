// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ElementHighlighter, extractDomContext } from '../src/assistant';
import { HOST_ATTR } from '../src/core';

describe('domExtractor (privacidad y estructura)', () => {
  it('extrae encabezados, botones, enlaces, etiquetas y alertas sin leer valores de inputs', () => {
    document.title = 'Portal de Trámites - EsSalud';
    document.body.innerHTML = `
      <main>
        <h1>Solicitud de Cita Médica</h1>
        <div role="alert">Debe completar su DNI para continuar.</div>
        <form>
          <label for="dni">Número de DNI</label>
          <input id="dni" type="text" required value="71234567" />
          <label for="clave">Contraseña</label>
          <input id="clave" type="password" value="MiClaveSecreta123" />
          <label for="obs">Observaciones</label>
          <textarea id="obs">Texto privado del paciente</textarea>
          <input type="hidden" name="csrf" value="token-oculto" />
          <button id="btn-enviar" type="submit">Continuar trámite</button>
        </form>
        <a id="link-ayuda" href="/ayuda">Ver guía de requisitos</a>
        <div ${HOST_ATTR}="reading-mask"><h2>No debe incluirse</h2></div>
      </main>
    `;

    const ctx = extractDomContext(document);
    const serialized = JSON.stringify(ctx);

    // Verifica que NUNCA se filtren valores ingresados por el usuario
    expect(serialized).not.toContain('71234567');
    expect(serialized).not.toContain('MiClaveSecreta123');
    expect(serialized).not.toContain('Texto privado del paciente');
    expect(serialized).not.toContain('token-oculto');
    expect(serialized).not.toContain('No debe incluirse');

    expect(ctx.title).toBe('Portal de Trámites - EsSalud');
    expect(ctx.headings).toEqual([{ level: 1, text: 'Solicitud de Cita Médica' }]);
    expect(ctx.buttons).toHaveLength(1);
    expect(ctx.buttons[0]).toMatchObject({ text: 'Continuar trámite', selector: '#btn-enviar', disabled: false });
    expect(ctx.links).toEqual([{ text: 'Ver guía de requisitos', selector: '#link-ayuda' }]);
    expect(ctx.formFields.map((f) => f.label)).toEqual(['Número de DNI', 'Contraseña', 'Observaciones']);
    expect(ctx.alerts).toEqual(['Debe completar su DNI para continuar.']);
  });
});

describe('ElementHighlighter', () => {
  it('inyecta resaltado con HOST_ATTR y lo elimina limpiamente', () => {
    document.body.innerHTML = '<button id="target-btn">Enviar</button>';
    const hl = new ElementHighlighter(document);

    expect(hl.highlight('#target-btn', 'Haz clic aquí')).toBe(true);
    const overlay = document.getElementById('sinbarreras-assistant-highlight');
    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute(HOST_ATTR)).toBe('assistant-highlight');
    expect(overlay?.textContent).toContain('Haz clic aquí');

    hl.clear();
    expect(document.getElementById('sinbarreras-assistant-highlight')).toBeNull();
  });

  it('devuelve false ante selectores inválidos o inexistentes', () => {
    document.body.innerHTML = '<p>Hola</p>';
    const hl = new ElementHighlighter(document);
    expect(hl.highlight('###invalido')).toBe(false);
    expect(hl.highlight('#no-existe')).toBe(false);
  });
});
