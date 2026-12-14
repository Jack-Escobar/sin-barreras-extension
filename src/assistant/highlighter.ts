/**
 * Resaltador accesible para guiar al usuario hacia un control o sección sugerida por la IA.
 * Todos los nodos inyectados llevan HOST_ATTR para que DomAdapter (src/core/dom.ts)
 * nunca altere sus estilos ni su contraste.
 */
import { HOST_ATTR } from '../core';

const HIGHLIGHT_ID = 'sinbarreras-assistant-highlight';

export class ElementHighlighter {
  private overlay: HTMLElement | null = null;

  constructor(private doc: Document) {}

  /** Resalta el elemento indicado por un selector CSS y lo centra en pantalla. */
  highlight(selector: string, label?: string): boolean {
    this.clear();
    if (!selector.trim()) return false;

    let target: Element | null = null;
    try {
      target = this.doc.querySelector(selector);
    } catch {
      return false;
    }
    if (!target) return false;

    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }

    const rect = target.getBoundingClientRect();
    const view = this.doc.defaultView;
    const scrollX = view?.scrollX ?? 0;
    const scrollY = view?.scrollY ?? 0;

    const box = this.doc.createElement('div');
    box.id = HIGHLIGHT_ID;
    box.setAttribute(HOST_ATTR, 'assistant-highlight');
    box.setAttribute('aria-hidden', 'true');
    const pad = 6;
    box.style.cssText =
      `position:absolute;z-index:2147483646;pointer-events:none;box-sizing:border-box;` +
      `top:${Math.max(0, rect.top + scrollY - pad)}px;` +
      `left:${Math.max(0, rect.left + scrollX - pad)}px;` +
      `width:${Math.max(24, rect.width + pad * 2)}px;` +
      `height:${Math.max(24, rect.height + pad * 2)}px;` +
      `border:4px solid #ffd400;outline:3px solid #000;border-radius:6px;` +
      `box-shadow:0 0 0 6px rgba(11,79,156,0.35);background:rgba(255,212,0,0.12);`;

    if (label && label.trim().length > 0) {
      const pill = this.doc.createElement('span');
      pill.setAttribute(HOST_ATTR, 'assistant-highlight-label');
      pill.textContent = label.trim().slice(0, 60);
      pill.style.cssText =
        'position:absolute;left:0;bottom:calc(100% + 6px);white-space:nowrap;' +
        'background:#000;color:#ffd400;border:2px solid #ffd400;border-radius:4px;' +
        'padding:2px 8px;font:700 13px/1.3 "Atkinson Hyperlegible",Arial,sans-serif;';
      box.appendChild(pill);
    }

    this.doc.body?.appendChild(box);
    this.overlay = box;
    return true;
  }

  /** Elimina cualquier resaltado activo del documento. */
  clear(): void {
    this.overlay?.remove();
    this.overlay = null;
    this.doc.getElementById(HIGHLIGHT_ID)?.remove();
  }
}
