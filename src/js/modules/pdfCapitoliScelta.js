/**
 * Finestra per scegliere quali capitoli stampare nel PDF.
 * HTML: dialog in index.html
 * CSS: styles/pdf-capitoli-scelta.css
 */

import {
  CAPITOLO_SENZA_KEY,
  idCapitoloEDiscendenti,
} from "./archivioCapitoli.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function dialogEl() {
  return document.querySelector("#pdf-capitoli-scelta-dialog");
}

function listaEl() {
  return document.querySelector("#pdf-capitoli-scelta-lista");
}

function msgEl() {
  return document.querySelector("#pdf-capitoli-scelta-msg");
}

function titoloEl() {
  return document.querySelector("#pdf-capitoli-scelta-title");
}

/** @type {((value: Set<string> | null) => void) | null} */
let risolviScelta = null;
let listenersPronti = false;
/** @type {import("./archivioCapitoli.js").Capitolo[]} */
let capitoliCorrenti = [];

function checkboxDi(chiave) {
  return listaEl()?.querySelector(`input[data-capitolo-key="${CSS.escape(chiave)}"]`);
}

function tutteLeCheckbox() {
  return [...(listaEl()?.querySelectorAll('input[type="checkbox"][data-capitolo-key]') || [])];
}

function chiaviSelezionate() {
  return new Set(
    tutteLeCheckbox()
      .filter((el) => el instanceof HTMLInputElement && el.checked)
      .map((el) => String(el.dataset.capitoloKey || "").trim())
      .filter(Boolean),
  );
}

function aggiornaStatoPadri() {
  for (const box of tutteLeCheckbox()) {
    if (!(box instanceof HTMLInputElement)) continue;
    const chiave = String(box.dataset.capitoloKey || "").trim();
    if (!chiave || chiave === CAPITOLO_SENZA_KEY) {
      box.indeterminate = false;
      continue;
    }
    const ramo = idCapitoloEDiscendenti(capitoliCorrenti, chiave);
    const altri = ramo.filter((id) => id !== chiave);
    if (altri.length === 0) {
      box.indeterminate = false;
      continue;
    }
    const nSelezionati = altri.filter((id) => {
      const figlio = checkboxDi(id);
      return figlio instanceof HTMLInputElement && figlio.checked;
    }).length;
    if (nSelezionati === 0 && !box.checked) {
      box.indeterminate = false;
    } else if (nSelezionati === altri.length && box.checked) {
      box.indeterminate = false;
    } else if (nSelezionati === 0 && box.checked) {
      box.indeterminate = false;
    } else {
      box.indeterminate = true;
    }
  }
}

function impostaRamo(chiave, acceso) {
  const ids =
    chiave === CAPITOLO_SENZA_KEY
      ? [CAPITOLO_SENZA_KEY]
      : idCapitoloEDiscendenti(capitoliCorrenti, chiave);
  for (const id of ids) {
    const box = checkboxDi(id);
    if (box instanceof HTMLInputElement) {
      box.checked = acceso;
      box.indeterminate = false;
    }
  }
}

function impostaTutti(acceso) {
  for (const box of tutteLeCheckbox()) {
    if (box instanceof HTMLInputElement) {
      box.checked = acceso;
      box.indeterminate = false;
    }
  }
}

function mostraMessaggio(testo) {
  const el = msgEl();
  if (!el) return;
  if (!testo) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = testo;
}

function chiudiCon(valore) {
  const dialog = dialogEl();
  if (dialog?.open) dialog.close();
  const risolvi = risolviScelta;
  risolviScelta = null;
  if (risolvi) risolvi(valore);
}

function preparaListeners() {
  if (listenersPronti) return;
  listenersPronti = true;

  const dialog = dialogEl();
  const form = document.querySelector("#pdf-capitoli-scelta-form");
  const btnTutti = document.querySelector("#pdf-capitoli-scelta-tutti");
  const btnNessuno = document.querySelector("#pdf-capitoli-scelta-nessuno");
  const btnAnnulla = document.querySelector("#pdf-capitoli-scelta-annulla");

  btnTutti?.addEventListener("click", () => {
    impostaTutti(true);
    mostraMessaggio("");
  });
  btnNessuno?.addEventListener("click", () => {
    impostaTutti(false);
    mostraMessaggio("");
  });
  btnAnnulla?.addEventListener("click", () => chiudiCon(null));

  listaEl()?.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.type !== "checkbox") return;
    const chiave = String(target.dataset.capitoloKey || "").trim();
    if (!chiave) return;
    impostaRamo(chiave, target.checked);
    aggiornaStatoPadri();
    mostraMessaggio("");
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const scelte = chiaviSelezionate();
    if (scelte.size === 0) {
      mostraMessaggio("Seleziona almeno un capitolo da stampare.");
      return;
    }
    chiudiCon(scelte);
  });

  dialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    chiudiCon(null);
  });
}

/**
 * Elenco da mostrare: capitoli con contenuto, più «Senza capitolo» se ha voci.
 * @param {{ key: string, capitolo: { nome: string } | null, sequenzaLabel: string | null, profondita: number, voci: object[] }[]} groups
 */
function htmlLista(groups) {
  return groups
    .map((g) => {
      const prof = Number(g.profondita) || 0;
      const nome =
        g.capitolo != null
          ? `${g.sequenzaLabel}  ${g.capitolo.nome}`
          : "Senza capitolo";
      const nVoci = Array.isArray(g.voci) ? g.voci.length : 0;
      const notaVoci =
        nVoci > 0 ? `${nVoci} ${nVoci === 1 ? "voce" : "voci"}` : "solo intestazione";
      return `
        <label class="pdf-capitoli-scelta-riga livello-${prof}">
          <input type="checkbox" data-capitolo-key="${escapeHtml(g.key)}" checked />
          <span class="pdf-capitoli-scelta-nome">${escapeHtml(nome)}</span>
          <span class="pdf-capitoli-scelta-conta">${escapeHtml(notaVoci)}</span>
        </label>
      `;
    })
    .join("");
}

/**
 * Apre la scelta capitoli. Se non c’è nulla da scegliere, restituisce subito tutte le chiavi.
 *
 * @param {{
 *   groups: { key: string, capitolo: object | null, sequenzaLabel: string | null, profondita: number, voci: object[] }[],
 *   capitoli: import("./archivioCapitoli.js").Capitolo[],
 *   titoloPdf?: string,
 * }} opzioni
 * @returns {Promise<Set<string> | null>} null se l’utente annulla
 */
export function chiediCapitoliPerPdfStampa(opzioni) {
  const groups = Array.isArray(opzioni?.groups) ? opzioni.groups : [];
  capitoliCorrenti = Array.isArray(opzioni?.capitoli) ? opzioni.capitoli : [];
  const chiaviTutte = new Set(groups.map((g) => g.key));

  const haCapitoliVeri = groups.some((g) => g.key !== CAPITOLO_SENZA_KEY);
  if (!haCapitoliVeri) {
    return Promise.resolve(chiaviTutte);
  }

  const dialog = dialogEl();
  const lista = listaEl();
  if (!dialog || !lista) {
    return Promise.resolve(chiaviTutte);
  }

  preparaListeners();
  if (titoloEl()) {
    const extra = String(opzioni?.titoloPdf || "").trim();
    titoloEl().textContent = extra
      ? `SCEGLI I CAPITOLI — ${extra}`
      : "SCEGLI I CAPITOLI DA STAMPARE";
  }
  lista.innerHTML = htmlLista(groups);
  mostraMessaggio("");
  aggiornaStatoPadri();

  return new Promise((resolve) => {
    risolviScelta = resolve;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  });
}
