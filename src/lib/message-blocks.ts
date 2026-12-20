/**
 * Message blocks: messages as square blocks that fall, stack and can be
 * thrown around. Drop-in replacement for message-blobs.ts (same handle), which
 * is kept so the floating version can be restored from MessagePage.tsx.
 */
import type Matter from 'matter-js'
import { censor } from './censor'
import { createBlockWorld, STEP_MS } from './block-physics'

export interface MessageBlocksOptions {
  maxBlocks?: number;
  maxLength?: number;
  swatches?: string[];
  /** Height of the floor above the container's bottom edge, in px. */
  floorOffset?: number;
  onDrop?: (msg: { id: number; text: string; name?: string; x: number; y: number; color: string }) => void;
  onEdit?: (dbId: number, update: { text: string; name?: string; color: string }) => void;
}

export interface MessageBlocksHandle {
  add(text: string, x?: number, y?: number, color?: string, name?: string, quiet?: boolean, own?: boolean, dbId?: number): void;
  linkDbId(internalId: number, dbId: number): void;
  dispose(): void;
}

interface Block {
  id: number; text: string; name: string; color: string; size: number;
  own: boolean; dbId?: number; body: Matter.Body;
  el: HTMLDivElement; textEl: HTMLParagraphElement; nameEl: HTMLSpanElement;
}

const DRAG_THRESHOLD = 5; // px of movement before a press counts as a drag

const DEFAULT_SWATCHES = ['#1E1E1E', '#D6F05A', '#FF6B6B', '#5B8DEF', '#FFB347', '#C084FC'];

function textColorFor(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? '#1E1E1E' : '#f8f8f8';
}

export function createMessageBlocks(container: HTMLElement, opts: MessageBlocksOptions = {}): MessageBlocksHandle {
  const maxBlocks = opts.maxBlocks ?? 30;
  const maxLen = opts.maxLength ?? 80;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const swatches = opts.swatches ?? DEFAULT_SWATCHES;

  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.style.overflow = 'hidden';

  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;inset:0;cursor:crosshair;';
  container.appendChild(layer);

  // ---- Color picker state ------------------------------------------------
  let currentColor = swatches[0];

  // ---- Input pill --------------------------------------------------------
  const form = document.createElement('form');
  form.setAttribute('aria-label', 'New message');
  // Own cursor zone so the page's "+" blob-drop cursor doesn't apply inside
  // the form — CustomCursor shows its default dot for unrecognized zones.
  form.setAttribute('data-cursor', 'blob-form');
  form.style.cssText = `position:absolute;z-index:50;display:none;flex-direction:column;gap:0;width:340px;max-width:calc(100% - 32px);box-sizing:border-box;background:rgba(255,255,255,0.7);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:2px solid #62626E;border-radius:20px;cursor:default;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,sans-serif;overflow:hidden;`;

  // Color swatch row
  const swatchRow = document.createElement('div');
  swatchRow.style.cssText = 'display:flex;gap:0;padding:8px 12px 6px;border-bottom:1.5px solid #ebebeb;';

  const swatchCursor = (hex: string) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="8" fill="${hex}" stroke="white" stroke-width="1.5"/></svg>`;
    return `url("data:image/svg+xml;base64,${btoa(svg)}") 10 10, pointer`;
  };

  const selectSwatch = (col: string) => {
    currentColor = col;
    swatchBtns.forEach(b => {
      b.style.transform = b.dataset.color === col ? 'scale(1.45)' : 'scale(1)';
    });
  };

  const swatchBtns: HTMLButtonElement[] = [];
  swatches.forEach((col) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.color = col;
    btn.setAttribute('aria-label', `Color ${col}`);
    btn.setAttribute('data-cursor', 'swatch');
    btn.setAttribute('data-cursor-color', col);
    // 30px hit target with a 22px visible dot (4px padding, background clipped
    // to content). Swatches touch, so the old 8px gaps are now clickable too.
    btn.style.cssText = `width:30px;height:30px;padding:4px;border-radius:50%;background:${col};background-clip:content-box;border:none;cursor:pointer;flex-shrink:0;transition:transform 0.15s cubic-bezier(0.22,1,0.36,1);box-sizing:border-box;outline:none;`;
    btn.style.cursor = swatchCursor(col);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectSwatch(col);
      input.focus({ preventScroll: true });
    });
    if (col === currentColor) btn.style.transform = 'scale(1.45)';
    swatchBtns.push(btn);
    swatchRow.appendChild(btn);
  });

  // Input row
  const inputRow = document.createElement('div');
  inputRow.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 6px 6px 16px;';

  const label = document.createElement('label');
  label.textContent = 'Message for the new block';
  label.htmlFor = 'message-block-input';
  label.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
  const input = document.createElement('input');
  input.id = 'message-block-input';
  input.type = 'text';
  input.maxLength = maxLen;
  input.placeholder = 'Your message…';
  input.autocomplete = 'off';
  input.style.cssText = `flex:1;min-width:0;height:40px;border:0;background:transparent;font:inherit;font-size:15px;color:#1E1E1E;outline:none;`;
  const counter = document.createElement('span');
  counter.setAttribute('aria-hidden', 'true');
  counter.style.cssText = `font-size:11px;color:#9b9b9b;font-variant-numeric:tabular-nums;white-space:nowrap;`;
  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'Drop';
  button.style.cssText = `height:40px;padding:0 16px;border:0;border-radius:999px;background:#1E1E1E;color:#f8f8f8;font:inherit;font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap;flex-shrink:0;`;

  // Name row
  const nameRow = document.createElement('div');
  nameRow.style.cssText = 'display:flex;align-items:center;padding:4px 6px 8px 16px;border-top:1.5px solid #ebebeb;';
  const nameLabel = document.createElement('label');
  nameLabel.textContent = 'Name for the block';
  nameLabel.htmlFor = 'message-block-name';
  nameLabel.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
  const nameInput = document.createElement('input');
  nameInput.id = 'message-block-name';
  nameInput.type = 'text';
  nameInput.maxLength = 40;
  nameInput.placeholder = 'Your name (optional)';
  nameInput.autocomplete = 'off';
  nameInput.style.cssText = `flex:1;min-width:0;height:36px;border:0;background:transparent;font:inherit;font-size:14px;color:#6b6b6b;outline:none;`;
  nameRow.append(nameLabel, nameInput);

  inputRow.append(label, input, counter, button);
  form.append(swatchRow, inputRow, nameRow);
  container.appendChild(form);

  let draft: { x: number; y: number } | null = null;
  let editTarget: Block | null = null;
  const updateCounter = () => { counter.textContent = String(maxLen - input.value.length); };

  const openDraft = (x: number, y: number, prefill?: { text: string; name: string; color: string }) => {
    draft = { x, y };
    if (prefill) {
      input.value = prefill.text;
      nameInput.value = prefill.name;
      selectSwatch(swatches.includes(prefill.color) ? prefill.color : swatches[0]);
      button.textContent = 'Save';
    } else {
      button.textContent = 'Drop';
    }
    const W = container.clientWidth, H = container.clientHeight;
    form.style.display = 'flex';
    requestAnimationFrame(() => {
      form.style.left = `${Math.max(16, Math.min(x, W - form.offsetWidth - 16))}px`;
      form.style.top = `${Math.max(16, Math.min(y - 20, H - form.offsetHeight - 16))}px`;
    });
    updateCounter();
    input.focus({ preventScroll: true });
  };

  const closeDraft = () => {
    draft = null;
    editTarget = null;
    form.style.display = 'none';
    input.value = '';
    nameInput.value = '';
    button.textContent = 'Drop';
  };

  const local = (e: MouseEvent) => {
    const rect = container.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onLayerClick = (e: MouseEvent) => {
    if (draft !== null) { closeDraft(); return; }
    const p = local(e); editTarget = null; openDraft(p.x, p.y);
  };
  const onSubmit = (e: Event) => {
    e.preventDefault();
    if (!draft) return;
    const msg = censor(input.value.trim().slice(0, maxLen));
    const name = censor(nameInput.value.trim().slice(0, 40));
    if (!msg) { closeDraft(); return; }

    if (editTarget !== null) {
      const b = editTarget;
      b.text = msg;
      b.name = name;
      b.color = currentColor;
      const before = b.size;
      paint(b);
      world.scale(b.body, b.size / before);
      wake();
      if (b.dbId != null) opts.onEdit?.(b.dbId, { text: msg, name: name || undefined, color: b.color });
    } else {
      add(msg, draft.x, draft.y, currentColor, name || undefined, false, true);
    }
    closeDraft();
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeDraft(); } };

  layer.addEventListener('click', onLayerClick);
  form.addEventListener('submit', onSubmit);
  form.addEventListener('click', (e) => e.stopPropagation());
  input.addEventListener('input', updateCounter);
  input.addEventListener('keydown', onKey);
  nameInput.addEventListener('keydown', onKey);

  // ---- Floor -------------------------------------------------------------
  const floorOffset = opts.floorOffset ?? 72;
  const floorY = () => container.clientHeight - floorOffset;
  const floorLine = document.createElement('div');
  floorLine.style.cssText = `position:absolute;left:0;right:0;bottom:${floorOffset - 1}px;height:1px;background:#d9d9de;pointer-events:none;`;
  layer.appendChild(floorLine);

  // ---- Blocks ------------------------------------------------------------
  const world = createBlockWorld(container.clientWidth, floorY());
  const blocks: Block[] = [];
  let nextId = 1, running = false, raf = 0, last = 0, acc = 0;
  let skipAhead = false; // reduced motion: show the pile already settled

  /** Apply text/colors, and size the square so the text fits. */
  function paint(b: Block) {
    const len = b.text.length;
    const ink = textColorFor(b.color);
    b.el.style.background = b.color;
    b.textEl.textContent = b.text;
    b.textEl.style.color = ink;
    b.textEl.style.fontSize = `${len < 18 ? 16 : len < 44 ? 14 : 12}px`;
    b.nameEl.textContent = b.name ? `— ${b.name}` : '';
    b.nameEl.style.display = b.name ? 'block' : 'none';
    b.nameEl.style.color = ink === '#1E1E1E' ? 'rgba(30,30,30,0.55)' : 'rgba(248,248,248,0.65)';

    const k = container.clientWidth < 600 ? 0.82 : 1;
    let size = Math.round((72 + Math.sqrt(len) * 9) * k);
    for (;;) {
      b.el.style.width = b.el.style.height = `${size}px`;
      const textHeight = b.textEl.offsetHeight + (b.name ? b.nameEl.offsetHeight + 3 : 0);
      if (textHeight <= size - 20 || size >= 220) break;
      size += 8;
    }
    b.size = size;
  }

  function add(text: string, x?: number, y?: number, color?: string, name?: string, quiet = false, own = false, dbId?: number) {
    const el = document.createElement('div');
    el.className = 'msg-block'; // hover/held outlines live in MessagePage.css
    el.setAttribute('data-cursor', 'block'); // not the page's "+" cursor
    el.style.cssText = 'position:absolute;left:0;top:0;box-sizing:border-box;padding:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;will-change:transform;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;';
    const textEl = document.createElement('p');
    textEl.style.cssText = `margin:0;max-width:100%;text-align:center;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,sans-serif;font-weight:500;line-height:1.25;overflow-wrap:anywhere;`;
    const nameEl = document.createElement('span');
    nameEl.style.cssText = `max-width:100%;text-align:center;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,sans-serif;font-size:11px;font-weight:400;overflow-wrap:anywhere;`;
    el.append(textEl, nameEl);
    layer.appendChild(el);

    const partial = { id: nextId++, text, name: name ?? '', color: color ?? currentColor, size: 0, own, dbId, el, textEl, nameEl } as Block;
    paint(partial);
    const W = container.clientWidth;
    const px = x ?? Math.random() * W;
    // Loaded and live messages fall in from above; your own drops where you clicked.
    const b: Block = Object.assign(partial, { body: world.add(partial.size, px, quiet ? -partial.size : y ?? 0) });
    blocks.push(b);
    bindDrag(b);
    draw(b);

    if (blocks.length > maxBlocks) {
      const old = blocks.shift()!;
      if (editTarget === old) closeDraft();
      world.remove(old.body);
      old.el.remove();
    }
    if (!quiet) opts.onDrop?.({ id: b.id, text, name, x: px, y: y ?? 0, color: b.color });
    if (quiet && reduced) skipAhead = true;
    wake();
  }

  function bindDrag(b: Block) {
    const { el } = b;
    let pointer: number | null = null, startX = 0, startY = 0, dragging = false;

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || pointer !== null) return;
      if (blocks.some(o => o.el.dataset.held)) return; // one block at a time
      // No preventDefault here: it would stop the mousemove events that
      // CustomCursor follows, freezing the cursor for the whole drag.
      if (draft) closeDraft();
      pointer = e.pointerId;
      startX = e.clientX; startY = e.clientY; dragging = false;
      el.dataset.held = '1';
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointer) return;
      const p = local(e);
      if (!dragging) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < DRAG_THRESHOLD) return;
        dragging = true;
        el.style.cursor = 'grabbing';
        el.style.zIndex = '40';
        world.grab(b.body, p.x, p.y);
      }
      world.moveGrab(p.x, p.y);
      wake();
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      delete el.dataset.held;
      el.style.cursor = 'grab';
      el.style.zIndex = '';
      if (dragging) {
        world.release();
        wake();
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    // Don't let a press on a block open the "new message" form underneath
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dragging || !b.own) return; // a drag also ends in a click
      editTarget = b;
      openDraft(b.body.position.x, b.body.position.y, { text: b.text, name: b.name, color: b.color });
    });
  }

  function draw(b: Block) {
    const { position, angle } = b.body;
    b.el.style.transform = `translate(${(position.x - b.size / 2).toFixed(2)}px, ${(position.y - b.size / 2).toFixed(2)}px) rotate(${angle.toFixed(4)}rad)`;
  }

  const frame = (now: number) => {
    let moving = true;
    if (skipAhead) {
      skipAhead = false;
      for (let i = 0; i < 900 && moving; i++) moving = world.step();
    } else {
      // Fixed steps, so it falls at the same speed on 60Hz and 144Hz screens
      acc = Math.min(acc + now - last, STEP_MS * 4);
      while (acc >= STEP_MS && moving) { moving = world.step(); acc -= STEP_MS; }
    }
    last = now;
    blocks.forEach(draw);
    running = moving;
    if (running) raf = requestAnimationFrame(frame);
  };

  function wake() {
    if (running || document.hidden) return;
    running = true;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  }

  const onVis = () => {
    if (document.hidden) { cancelAnimationFrame(raf); running = false; }
    else if (blocks.length) wake();
  };
  document.addEventListener('visibilitychange', onVis);

  const resizer = new ResizeObserver(() => {
    world.resize(container.clientWidth, floorY());
    if (blocks.length) wake();
  });
  resizer.observe(container);

  return {
    add,
    linkDbId(internalId: number, dbId: number) {
      const b = blocks.find(b => b.id === internalId);
      if (b) b.dbId = dbId;
    },
    dispose() {
      cancelAnimationFrame(raf);
      running = false;
      resizer.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      world.clear();
      layer.remove();
      form.remove();
    },
  };
}
