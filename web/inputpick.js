// "Waarmee speel je?": the first time the app needs you to play (a lesson, a song step, the finger trainer
// or the tutorial's first key), it asks how you play and explains each way. The answer is remembered and can
// be changed in the header or under Instellingen ("Kies opnieuw").

/** The ways to play: a big picture and one short line each, for children (9 to 13). */
export const INPUT_OPTIONS = [
  { mode: 'midi', title: 'Keyboard met kabel', text: 'Met een USB-kabel. Lampjes wijzen de toetsen aan.', tag: 'Beste keuze', icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="14" width="42" height="22" rx="3"/><path d="M11 14v13M19 14v13M29 14v13M37 14v13"/><path d="M24 14V8c0-2 1-3 3-3h8" stroke-dasharray="0"/></svg>' },
  { mode: 'mic', title: 'Microfoon', text: 'Voor een echte piano. Speel één noot tegelijk.', icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="17" y="5" width="14" height="23" rx="7"/><path d="M10 22a14 14 0 0 0 28 0M24 36v7M17 43h14"/></svg>' },
  { mode: 'keys', title: 'Computertoetsen', text: 'Speel op de letters van je toetsenbord.', computerOnly: true, icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="12" width="42" height="24" rx="3"/><path d="M10 20h.01M17 20h.01M24 20h.01M31 20h.01M38 20h.01M14 28h20"/></svg>' },
  { mode: 'screen', title: 'Scherm', text: 'Tik op de piano op het scherm.', icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="8" width="40" height="30" rx="3"/><path d="M8 26h32M14 26v-8M22 26v-8M30 26v-8"/><path d="M27 44l-2-9 8 4-3 1 2 4" /></svg>' },
];

/** A short name for the way you play, for Instellingen. */
export const inputName = (mode) => INPUT_OPTIONS.find((o) => o.mode === mode)?.title ?? 'Nog niet gekozen';

/**
 * ctx: { touch: boolean, midi, current(): mode, pick(mode) }
 * pick() applies the choice; the caller decides when the choice is complete (e.g. after the keyboard guide).
 * Returns { open(), close(), isOpen() }.
 */
export function createInputPicker(ctx) {
  let back = null, card = null;
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  function open({ again = false } = {}) {
    if (card) return;
    back = h('div', 'modal-back');
    card = h('div', 'tour-card connect-card inputpick-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', 'Waarmee speel je?');
    card.appendChild(h('p', 'tour-step', again ? 'Instellingen' : 'Voordat je begint'));
    card.appendChild(h('h3', '', 'Waarmee speel je?'));
    const list = h('div', 'inputpick-list');
    const now = again ? ctx.current() : null;
    for (const o of INPUT_OPTIONS) {
      if (o.computerOnly && ctx.touch) continue;
      const b = h('button', `inputpick-option${o.mode === now ? ' on' : ''}`);
      b.dataset.input = o.mode;
      let note = '';
      if (o.mode === 'midi' && ctx.midi.name) note = `<span class="inputpick-found">✓ ${ctx.midi.name}</span>`;
      else if (o.mode === 'midi' && !ctx.midi.supported) note = '<span class="inputpick-warn">Alleen in Chrome of Edge</span>';
      const tag = o.tag && ctx.midi.supported ? `<span class="inputpick-tag">${o.tag}</span>` : '';
      b.innerHTML = `${tag}<span class="inputpick-icon">${o.icon}</span><span class="inputpick-title">${o.title}</span><span class="inputpick-text">${o.text}</span>${note}`;
      b.onclick = () => { close(); ctx.pick(o.mode); };
      list.appendChild(b);
    }
    card.appendChild(list);
    card.appendChild(h('p', 'quiet inputpick-later', 'Later veranderen? Dat kan bovenaan of bij Instellingen.'));
    document.body.append(back, card);
    // No option looks picked in advance: focus the dialog, or the current way when choosing again.
    card.tabIndex = -1;
    (card.querySelector('.inputpick-option.on') ?? card).focus();
  }

  function close() {
    back?.remove();
    card?.remove();
    back = card = null;
  }

  return { open, close, isOpen: () => !!card };
}
