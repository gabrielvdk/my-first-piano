// "Waarmee speel je?": the first time the app needs you to play (a lesson, a song step, the finger trainer
// or the tutorial's first key), it asks how you play and explains each way. The answer is remembered and can
// be changed in the header or under Instellingen ("Kies opnieuw").

/** The ways to play, with a short explanation for children (9 to 13). */
export const INPUT_OPTIONS = [
  {
    mode: 'midi',
    title: 'Keyboard met een kabel',
    text: 'Je keyboard of digitale piano zit met een <b>USB-kabel</b> aan dit apparaat. De app weet dan precies welke toetsen je indrukt, ook als je er een paar tegelijk speelt. Heeft je keyboard lampjes onder de toetsen, zoals de Casio? Dan wijzen die aan welke toets je moet spelen.',
    tag: 'Werkt het best',
  },
  {
    mode: 'mic',
    title: 'Microfoon',
    text: 'Voor een <b>echte piano</b> of een keyboard zonder kabel. De app luistert mee via de microfoon. Hij hoort één noot tegelijk: speel akkoorden dus noot voor noot. Oefen in een stille kamer en zet het apparaat dicht bij de piano.',
  },
  {
    mode: 'keys',
    title: 'Toetsenbord van de computer',
    text: 'Nog geen piano in de buurt? Speel op de <b>letters</b> van je computertoetsenbord: op elke toets op het scherm staat welke letter je indrukt. Leuk om te proberen, maar zo leer je geen echte vingers op de piano.',
    computerOnly: true,
  },
  {
    mode: 'screen',
    title: 'Tikken op het scherm',
    text: 'Tik met je vinger op de <b>piano op het scherm</b>. Handig om even te proberen op een tablet, maar het is geen echte piano.',
  },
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
    card.appendChild(h('p', '', 'Om te kunnen oefenen moet de app weten welke toetsen je speelt. Kies hoe je dat doet.'));
    const list = h('div', 'inputpick-list');
    const now = again ? ctx.current() : null;
    for (const o of INPUT_OPTIONS) {
      if (o.computerOnly && ctx.touch) continue;
      const b = h('button', `inputpick-option${o.mode === now ? ' on' : ''}`);
      b.dataset.input = o.mode;
      let note = '';
      if (o.mode === 'midi' && ctx.midi.name) note = `<span class="inputpick-found">Gevonden: ${ctx.midi.name}</span>`;
      else if (o.mode === 'midi' && !ctx.midi.supported) note = '<span class="inputpick-warn">Werkt alleen in Chrome of Edge (niet op een iPad of iPhone).</span>';
      const tag = o.tag && ctx.midi.supported ? `<span class="inputpick-tag">${o.tag}</span>` : '';
      b.innerHTML = `<span class="inputpick-title">${o.title}${tag}</span><span class="inputpick-text">${o.text}</span>${note}`;
      b.onclick = () => { close(); ctx.pick(o.mode); };
      list.appendChild(b);
    }
    card.appendChild(list);
    card.appendChild(h('p', 'quiet', 'Je kunt dit later altijd veranderen: bovenaan het scherm, of bij <b>Instellingen</b>.'));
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
