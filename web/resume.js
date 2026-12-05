// Stopped halfway? Then you choose: carry on where you were, or start again.
// Used for song steps (step by step, on tempo, listening), lessons and the reading and finger trainers.

const ICON = {
  resume: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 10l22 14-22 14z"/></svg>',
  restart: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 24a14 14 0 1 0 4.1-9.9"/><path d="M10 6v9h9"/></svg>',
};

let open = null;

/**
 * Shows the choice. `where` says how far you got, e.g. "Je was bij noot 12 van 30.".
 * resumeLabel: the text on the carry-on tile (default "Doorgaan").
 */
export function askResume({ title = 'Je bent gestopt', where = '', resumeLabel = 'Doorgaan', resumeText = 'Verder waar je was.', onResume, onRestart }) {
  closeResume();
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const back = h('div', 'modal-back');
  const card = h('div', 'tour-card connect-card inputpick-card resume-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', title);
  card.appendChild(h('h3', '', title));
  if (where) card.appendChild(h('p', 'quiet resume-where', where));
  const list = h('div', 'inputpick-list resume-list');
  const tile = (icon, label, text, fn, main) => {
    const b = h('button', `inputpick-option${main ? ' on' : ''}`);
    b.innerHTML = `<span class="inputpick-icon">${icon}</span><span class="inputpick-title"></span><span class="inputpick-text"></span>`;
    b.querySelector('.inputpick-title').textContent = label;
    b.querySelector('.inputpick-text').textContent = text;
    b.onclick = () => { closeResume(); fn(); };
    list.appendChild(b);
    return b;
  };
  const go = tile(ICON.resume, resumeLabel, resumeText, onResume, true);
  tile(ICON.restart, 'Opnieuw beginnen', 'Helemaal vanaf het begin.', onRestart, false);
  card.appendChild(list);
  document.body.append(back, card);
  open = { back, card };
  go.focus();
}

export function closeResume() {
  open?.back.remove();
  open?.card.remove();
  open = null;
}
export const resumeOpen = () => !!open;
