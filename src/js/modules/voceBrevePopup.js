/**
 * Popup in sola lettura sulla voce breve (elenco VOCI).
 * HTML: #voce-breve-popup in index.html
 * CSS: styles/voce-breve-popup.css
 */

function popupEl() {
  return document.querySelector("#voce-breve-popup");
}

let pronto = false;

function chiudi() {
  const el = popupEl();
  if (!el) return;
  el.hidden = true;
}

function posiziona(x, y) {
  const el = popupEl();
  if (!el) return;
  el.hidden = false;
  const margine = 8;
  const larghezza = el.offsetWidth;
  const altezza = el.offsetHeight;
  let left = x + 8;
  let top = y + 8;
  if (left + larghezza > window.innerWidth - margine) {
    left = Math.max(margine, x - larghezza - 8);
  }
  if (top + altezza > window.innerHeight - margine) {
    top = Math.max(margine, y - altezza - 8);
  }
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

function prepara() {
  if (pronto) return;
  pronto = true;
  document.querySelector("#voce-breve-popup-chiudi")?.addEventListener("click", chiudi);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") chiudi();
  });
  document.addEventListener("mousedown", (event) => {
    const el = popupEl();
    if (!el || el.hidden) return;
    const target = event.target;
    if (target instanceof Node && el.contains(target)) return;
    chiudi();
  });
  window.addEventListener("resize", chiudi);
}

/**
 * @param {{ titolo: string, testo: string, unita: string, prezzo: string, x: number, y: number }} dati
 */
export function mostraVoceBrevePopup(dati) {
  const el = popupEl();
  if (!el) return;
  prepara();
  const titolo = document.querySelector("#voce-breve-popup-titolo");
  const testo = document.querySelector("#voce-breve-popup-testo");
  const unita = document.querySelector("#voce-breve-popup-unita");
  const prezzo = document.querySelector("#voce-breve-popup-prezzo");
  if (titolo) titolo.textContent = dati.titolo || "Voce";
  if (testo) testo.textContent = dati.testo || "Nessun testo per esteso.";
  if (unita) unita.textContent = dati.unita || "-";
  if (prezzo) prezzo.textContent = dati.prezzo || "-";
  posiziona(Number(dati.x) || 0, Number(dati.y) || 0);
}

export function chiudiVoceBrevePopup() {
  chiudi();
}
