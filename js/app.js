import * as L from './logic.js';
import * as DB from './db.js';
import { zipBytes, xlsxBytes } from './export.js';

export const VERSION = '1.4.0';

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const hoy = () => L.hoyStr();
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (min) => (min == null ? '' : `${pad(Math.floor((min % 1440) / 60))}:${pad(min % 60)}`);
const euros = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
const numES = (n) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 2 });
const parseNum = (s) => {
  const t = String(s ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return isFinite(n) ? n : NaN;
};
const fechaES = (f) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`;
const fmtN = (n, d) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const numIn = (n) => (n == null ? '' : String(n).replace('.', ',')); // valor para un campo de texto
const fmtP = (n) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); // precios por km o kWh
const kmTxt = (n) => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });

const svg = (p, w = 2) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  reloj: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 1.8),
  recibo: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', 1.8),
  calendario: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', 1.8),
  barras: svg('<path d="M5 20V10M12 20V4M19 20v-7"/>', 1.8),
  ajustes: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 1.8),
  atras: svg('<path d="M15 5l-7 7 7 7"/>'),
  sig: svg('<path d="M9 5l7 7-7 7"/>'),
  abajo: svg('<path d="M6 9l6 6 6-6"/>', 2.4),
  lapiz: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'),
  camara: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 1.8),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  rayo: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 1.8),
  casa: svg('<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>', 1.8),
  viaje: svg('<path d="M5 17H3v-5l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v5h-2"/><path d="M3.5 12h17"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M9.5 17h5"/>', 1.8),
  trabajo: svg('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>', 1.8),
  comida: svg('<path d="M4 3v6a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2V3"/><path d="M7.5 3v18"/><path d="M19 14V3a4.500 4.500 0 0 0-4 4.500V12a2 2 0 0 0 2 2zM19 14v7"/>', 1.8),
  cambiar: svg('<path d="M4 8h15l-4-4M20 16H5l4 4"/>', 1.8),
  fin: svg('<path d="M6 21V4h12l-3 4 3 4H6"/>', 1.8),
  llegar: svg('<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', 1.8),
  sol: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>', 1.8),
  mas: svg('<path d="M12 5v14M5 12h14"/>', 1.8),
};

function toast(msg, accion) {
  document.getElementById('toast')?.remove();
  const el = document.createElement('div');
  el.id = 'toast';
  if (accion?.clase) el.className = accion.clase;
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${accion ? `<button>${esc(accion.label)}</button>` : ''}`;
  document.body.appendChild(el);
  if (accion) el.querySelector('button').onclick = () => { el.remove(); accion.fn(); };
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.remove(), accion ? accion.ms || 12000 : 2800);
}

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
let S = null;
// En el código los casos se siguen llamando «avisos» (avisos, avisoId…) para que los datos
// y las copias de seguridad de antes sigan valiendo. En pantalla siempre pone «caso».
const estadoVacio = () => ({
  v: 1,
  obras: [], avisos: [], tramos: [], dias: {}, festivos: [], dietas: {}, gastos: [],
  cargas: [], // coche eléctrico (v1.3)
  inicial: null,
  ajustes: {
    compDefecto: 'cobro', ultimaCopia: null, usoAvisos: {},
    recordatorios: L.recordatoriosDefecto(), recCerrados: [],
    coche: { activo: false, precioCasa: null, pagoKm: null },
  },
});
/** Rellena lo que falte con los valores por defecto (datos y copias de versiones anteriores). */
function completarEstado() {
  const base = estadoVacio();
  for (const k of Object.keys(base)) if (S[k] == null) S[k] = base[k];
  S.ajustes = { ...base.ajustes, ...S.ajustes };
  S.ajustes.recordatorios = { ...base.ajustes.recordatorios, ...S.ajustes.recordatorios };
  S.ajustes.coche = { ...base.ajustes.coche, ...S.ajustes.coche };
}

async function cargar() {
  S = (await DB.leer('estado')) || estadoVacio();
  completarEstado();
}

let cola = Promise.resolve();
function guardar() {
  const copia = JSON.parse(JSON.stringify(S));
  cola = cola.then(() => DB.escribir('estado', copia)).catch((e) => toast('No se pudo guardar: ' + e.message));
  return cola;
}
/** «Deshacer» solo vale para el último cambio: si haces otra cosa, desaparece. */
const quitarDeshacer = () => document.querySelector('#toast.deshacer')?.remove();
function commit() {
  quitarDeshacer();
  guardar();
  render();
}
const copiaTramos = () => JSON.parse(JSON.stringify(S.tramos));
/** Guarda, pinta y enseña un mensaje con «Deshacer», que deja los tramos como estaban en `antes`. */
function commitDeshacer(msg, antes) {
  commit();
  toast(msg, { label: 'Deshacer', ms: 8000, clase: 'deshacer', fn: () => { S.tramos = antes; commit(); toast('Deshecho'); } });
}

const cache = new Map();
const fset = () => {
  if (!cache.has('fs')) cache.set('fs', new Set(S.festivos));
  return cache.get('fs');
};
const tramosDe = (f) => S.tramos.filter((t) => t.fecha === f);
const dia = (f) => (S.dias[f] ||= {});
function objetivoDia(f) {
  const d = S.dias[f];
  return d && d.jornada != null ? d.jornada : L.jornadaBase(f, fset());
}
function calcDia(f) {
  const k = 'd' + f;
  if (cache.has(k)) return cache.get(k);
  const fs = fset();
  const ts = tramosDe(f);
  const laborable = L.esLaborable(f, fs);
  const objetivo = objetivoDia(f);
  const segs = L.clasificarDia(ts, { objetivo, laborable, ahora: f === hoy() ? L.ahoraMin() : null, compDefecto: S.ajustes.compDefecto });
  const r = {
    f, ts, segs, tot: L.totales(segs), objetivo, base: L.jornadaBase(f, fs),
    laborable, verano: L.esVerano(f), festivo: fs.has(f),
  };
  cache.set(k, r);
  return r;
}
function resumen(fechas) {
  const r = { objetivo: 0, jornada: 0, prol: 0, extra: 0, comida: 0, porTipo: Object.fromEntries(L.TIPOS.map((t) => [t.id, 0])), festivos: 0 };
  for (const f of fechas) {
    const d = calcDia(f);
    r.objetivo += d.base;
    r.jornada += d.tot.jornada;
    r.prol += d.tot.prol;
    r.extra += d.tot.extra;
    r.comida += d.tot.comida;
    if (d.festivo && L.diaSemana(f) <= 5) r.festivos++;
    for (const t of L.TIPOS) r.porTipo[t.id] += d.tot.porTipo[t.id];
  }
  return r;
}
function libros() {
  if (cache.has('libros')) return cache.get('libros');
  const ini = S.inicial;
  const desde = ini?.fecha || '';
  const fechas = [...new Set(S.tramos.map((t) => t.fecha))].filter((f) => f > desde).sort();
  const movs = [], extras = [], libExtra = [], porDia = [];
  for (const f of fechas) {
    const d = calcDia(f);
    let gen = 0, lib = 0;
    for (const s of d.segs) {
      const m = s.fin - s.ini;
      if (s.tipo === 'prolongacion') gen += m;
      else if (s.tipo === 'libranza_prol') lib += m;
      else if (s.tipo === 'extra') extras.push({ fecha: f, min: m, comp: s.comp });
      else if (s.tipo === 'libranza_extra') libExtra.push({ fecha: f, min: m });
    }
    if (gen) { movs.push({ fecha: f, min: gen }); porDia.push({ fecha: f, concepto: 'Prolongación', min: gen }); }
    if (lib) { movs.push({ fecha: f, min: -lib }); porDia.push({ fecha: f, concepto: 'Libranza prolongación', min: -lib }); }
  }
  const prol = L.libroProlongacion(ini ? { fecha: ini.fecha, lotes: ini.prolLotes || [], netoAnual: ini.prolNetoAnual || 0 } : null, movs, hoy());
  const ext = L.libroExtras(ini ? { fecha: ini.fecha, cobro: ini.extrasCobro || 0, parcial: ini.extrasParcial || 0, total: ini.extrasTotal || 0, bolsa: ini.bolsaExtra || 0 } : null, extras, libExtra, hoy());
  const r = { prol, ext, movimientos: porDia.reverse().slice(0, 8) };
  cache.set('libros', r);
  return r;
}

const avisoPorId = (id) => S.avisos.find((a) => a.id === id);
const obraPorId = (id) => S.obras.find((o) => o.id === id);
function infoAviso(id) {
  const a = avisoPorId(id);
  if (!a) return null;
  const obra = obraPorId(a.obraId)?.nombre || '';
  const desc = a.descripcion || '';
  return { num: a.numero || '', desc, obra, texto: [desc, obra].filter(Boolean).join(' · ') };
}
const SIN_NUM = '<span class="sinnum">Sin nº</span>';
function avisoHTML(id, vacio = 'Sin caso') {
  const i = infoAviso(id);
  if (!i) return `<span class="muted">${vacio}</span>`;
  return `${i.num ? `<span class="mono">${esc(i.num)}</span>` : SIN_NUM}${i.texto ? ' · ' + esc(i.texto) : ''}`;
}
function unirAvisos(desde, hacia) {
  for (const t of S.tramos) if (t.avisoId === desde) t.avisoId = hacia;
  for (const g of S.gastos) if (g.avisoId === desde) g.avisoId = hacia;
  for (const k of Object.keys(S.dietas)) {
    if (k.slice(11) !== desde) continue;
    const k2 = `${k.slice(0, 10)}|${hacia}`;
    const a = S.dietas[k], b = S.dietas[k2] || {};
    S.dietas[k2] = Object.fromEntries(L.DIETAS.map((d) => [d.id, !!(a[d.id] || b[d.id])]));
    delete S.dietas[k];
  }
  for (const d of Object.values(S.dias)) {
    if (d.avisosGasto) d.avisosGasto = [...new Set(d.avisosGasto.map((x) => (x === desde ? hacia : x)))];
  }
  delete S.ajustes.usoAvisos[desde];
  S.avisos = S.avisos.filter((a) => a.id !== desde);
  S.tramos = L.fusionar(S.tramos);
}

// Campos comunes para crear o modificar un aviso
const normTxt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const normNum = (s) => String(s || '').trim().replace(/[\s.,/_]+/g, '-');
const resumenAviso = (a) => [a.descripcion, obraPorId(a.obraId)?.nombre].filter(Boolean).join(' · ') || 'sin descripción';
function camposAviso({ num = '', desc = '', obraId = '' } = {}) {
  const obra = obraPorId(obraId)?.nombre || '';
  return `<label class="field">Número de caso<input class="mono" data-s="num" value="${esc(num)}" placeholder="Ej.: 460945671-1" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"><span class="help" data-s="numInfo"></span></label>
    <label class="field">Descripción<input data-s="desc" value="${esc(desc)}" placeholder="Ej.: avería compresor línea 2" autocomplete="off" enterkeyhint="next"></label>
    <label class="field"><span>Obra <span class="opc">(opcional)</span></span><input data-s="obra" value="${esc(obra)}" placeholder="Escribe código o nombre" autocomplete="off" enterkeyhint="done"></label>
    <div class="sugs" data-s="sugs"></div>`;
}
/** Obras sin archivar, las usadas más recientemente primero. */
function obrasRecientes() {
  const uso = {};
  for (const a of S.avisos) {
    const t = S.ajustes.usoAvisos[a.id] || 0;
    if (a.obraId && t > (uso[a.obraId] || 0)) uso[a.obraId] = t;
  }
  return S.obras.filter((o) => !o.archivada).sort((x, y) => (uso[y.id] || 0) - (uso[x.id] || 0) || x.nombre.localeCompare(y.nombre, 'es'));
}
/** Da vida a los campos: comprobación del número y sugerencias de obra mientras se escribe. */
function enlazarCamposAviso(panel, { avisoId = null, onNum = null } = {}) {
  const q = (s) => panel.querySelector(`[data-s="${s}"]`);
  const editando = !!avisoId;
  const infoNum = () => {
    const n = normNum(q('num').value);
    let txt, cls = '';
    if (!n) txt = 'Si aún no lo tienes, déjalo vacío y pon una descripción. Lo completas cuando lo tengas.';
    else {
      const otro = S.avisos.find((a) => a.numero === n && a.id !== avisoId);
      if (otro) {
        txt = editando ? `Ya tienes otro caso con este número (${resumenAviso(otro)}). Al guardar te preguntaré si quieres unirlos.` : `Ya tienes este caso (${resumenAviso(otro)}). Al aceptar se usará ese.`;
        cls = 'info';
      } else if (L.avisoValido(n)) { txt = '✓ Formato correcto'; cls = 'ok'; }
      else { txt = 'El formato no es el habitual (9 dígitos, guion y 1 o 2 dígitos). Puedes usarlo igualmente.'; cls = 'aviso'; }
    }
    q('numInfo').textContent = txt;
    q('numInfo').className = `help ${cls}`;
  };
  let verSugs = !!q('obra').value.trim();
  const sugerir = () => {
    const texto = q('obra').value;
    const t = normTxt(texto);
    const exacta = t && S.obras.find((o) => normTxt(o.nombre) === t);
    let html = '';
    if (verSugs && !exacta) {
      const trozos = t.split(' ').filter(Boolean);
      const lista = obrasRecientes().filter((o) => trozos.every((x) => normTxt(o.nombre).includes(x))).slice(0, t ? 6 : 4);
      if (lista.length) html += `<div class="label-up">${t ? 'Toca la obra si es una de estas' : 'Tus obras recientes'}</div>${lista.map((o) => `<button type="button" class="sug" data-s="sug" data-id="${o.id}">${esc(o.nombre)}</button>`).join('')}`;
    }
    if (!t) html += '<span class="help">Si la dejas vacía, la pones luego.</span>';
    else if (exacta) html += '<span class="help ok">✓ Obra que ya tienes</span>';
    else html += `<span class="help info">Si no es ninguna de tus obras, al aceptar se crea la obra nueva «${esc(texto.trim())}».</span>`;
    q('sugs').innerHTML = html;
  };
  q('num').addEventListener('input', () => { infoNum(); onNum?.(); });
  q('obra').addEventListener('input', () => { verSugs = true; sugerir(); });
  q('obra').addEventListener('focus', () => { if (!verSugs) { verSugs = true; sugerir(); } });
  q('sugs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-s="sug"]');
    if (!b) return;
    e.stopPropagation();
    q('obra').value = obraPorId(b.dataset.id)?.nombre || '';
    q('obra').blur();
    sugerir();
  });
  // «Siguiente» en el teclado pasa al campo siguiente; en la obra, cierra el teclado.
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    const sig = { num: 'desc', desc: 'obra' }[e.target.dataset.s];
    if (!sig && e.target.dataset.s !== 'obra') return;
    e.preventDefault();
    if (sig) q(sig).focus();
    else e.target.blur();
  });
  infoNum();
  sugerir();
}
/** Lee los campos. Devuelve {num, desc, obraTxt} o {error}. No crea nada todavía. */
function leerCamposAviso(panel) {
  const q = (s) => panel.querySelector(`[data-s="${s}"]`);
  const num = normNum(q('num').value);
  const desc = q('desc').value.trim();
  const obraTxt = q('obra').value.trim().replace(/\s+/g, ' ');
  if (!num && !desc) return { error: 'Pon el número de caso o, si aún no lo tienes, una descripción.' };
  return { num, desc, obraTxt };
}
/** Id de la obra escrita: la existente si coincide (sin mirar mayúsculas ni tildes) o una nueva. */
function obraDesdeTexto(txt) {
  if (!txt) return null;
  const ya = S.obras.find((o) => normTxt(o.nombre) === normTxt(txt));
  if (ya) { ya.archivada = false; return ya.id; }
  const id = uid();
  S.obras.push({ id, nombre: txt, archivada: false });
  return id;
}
const usar = (id) => { if (id) S.ajustes.usoAvisos[id] = Date.now(); };
function ultimoAviso() {
  let mejor = null, t = 0;
  for (const [id, ts] of Object.entries(S.ajustes.usoAvisos)) {
    const a = avisoPorId(id);
    if (a && !a.archivado && ts > t) { t = ts; mejor = id; }
  }
  return mejor;
}
const tramoAbierto = () => S.tramos.find((t) => t.fin == null);

// ---------------------------------------------------------------------------
// Navegación y botón «atrás» del móvil
// ---------------------------------------------------------------------------
// El historial es una pila: abajo, la pestaña (Hoy, Casos, Gastos, Resumen o Bolsas); encima, los
// submenús abiertos desde ella. Cambiar de pestaña o pasar de un día a otro no apila nada.
// Así «atrás» sube un nivel hasta la pestaña y, desde la pestaña, sale de la app.
const PESTANAS = ['hoy', 'casos', 'gastos', 'resumen', 'bolsas'];
const tipoRuta = (hash) => String(hash || '').replace(/^#\/?/, '').split('/')[0] || 'hoy';
const estadoNav = () => (history.state && history.state.ch ? history.state : null);
let navPendiente = null; // destino que se aplica cuando termina un history.go()
let pintado = null; // ruta que se ve ahora en pantalla

function pintarRuta(y = 0) {
  if (document.getElementById('sheet')) return;
  quitarDeshacer();
  const { p, arg } = ruta();
  const seccion = p === 'ajustes' && arg; // p. ej. #/ajustes/copia: abre solo ese apartado
  if (seccion) { AJ.clear(); AJ.add(arg); }
  render();
  window.scrollTo(0, y || 0);
  if (seccion && !y) [...document.querySelectorAll('[data-aj]')].find((x) => x.dataset.aj === arg)?.scrollIntoView({ block: 'start' });
}
function ir(hash, { pestana = false } = {}) {
  if (navPendiente) return;
  const st = estadoNav();
  const pila = st ? st.pila : [location.hash || '#/hoy'];
  const volverA = (pasos, nuevaPila) => { navPendiente = { hash, pila: nuevaPila }; history.go(-pasos); };
  if (pestana) {
    if (pila.length > 1) return volverA(pila.length - 1, [hash]);
    history.replaceState({ ch: 1, pila: [hash] }, '', hash);
  } else if (tipoRuta(pila[pila.length - 1]) === tipoRuta(hash)) {
    // Otro día del mismo submenú: sustituye, no apila
    history.replaceState({ ch: 1, pila: [...pila.slice(0, -1), hash] }, '', hash);
  } else {
    const i = pila.findIndex((h) => tipoRuta(h) === tipoRuta(hash));
    if (i >= 0) return volverA(pila.length - 1 - i, [...pila.slice(0, i), hash]);
    history.replaceState({ ch: 1, pila, y: window.scrollY }, ''); // para volver al mismo sitio
    history.pushState({ ch: 1, pila: [...pila, hash] }, '', hash);
  }
  pintarRuta();
}
function volver() {
  const st = estadoNav();
  if (st && st.pila.length > 1) history.back();
  else ir('#/hoy', { pestana: true });
}

// ---------------------------------------------------------------------------
// Hojas inferiores (diálogos)
// ---------------------------------------------------------------------------
let sheetCancel = null;
let sheetAtras = null; // si la hoja tiene un segundo paso, «atrás» vuelve al primero
let esperandoPop = null;

/** Con el teclado abierto, sube la hoja para que quede entera encima de él. */
function ajustarTeclado() {
  const el = document.getElementById('sheet');
  const vv = window.visualViewport;
  if (!el || !vv) return;
  const tapado = Math.abs(vv.scale - 1) > 0.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  el.style.setProperty('--teclado', `${tapado}px`);
  el.style.setProperty('--alto-visible', `${Math.round(tapado ? vv.height : window.innerHeight)}px`);
  el.classList.toggle('teclado', tapado > 80);
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', () => {
    ajustarTeclado();
    const a = document.activeElement;
    if (a?.closest?.('#sheet') && a.matches('input, textarea')) setTimeout(() => a.scrollIntoView({ block: 'nearest' }), 60);
  });
  visualViewport.addEventListener('scroll', ajustarTeclado);
}

/**
 * Abre una hoja. Si se pasa `pie`, esos botones quedan fijos abajo, siempre a la vista, con el
 * mensaje de error (data-s="err") justo encima.
 */
function mostrarSheet(html, cancel, pie = '') {
  quitarDeshacer();
  document.getElementById('sheet')?.remove();
  const el = document.createElement('div');
  el.id = 'sheet';
  el.innerHTML = pie
    ? `<div class="panel con-pie" role="dialog" aria-modal="true"><div class="sheet-body"><div class="grab"></div>${html}</div><div class="sheet-foot"><p class="err" data-s="err" role="alert"></p>${pie}</div></div>`
    : `<div class="panel" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  el.addEventListener('click', (e) => { if (e.target === el) cancelarSheet(); });
  document.body.appendChild(el);
  if (!(history.state && history.state.sheet)) history.pushState({ ...(history.state || {}), sheet: true, paso: 1 }, '');
  sheetCancel = cancel || null;
  ajustarTeclado();
  return el.querySelector('.panel');
}
/** Segundo paso dentro de la misma hoja: «atrás» llama a `alVolver` en vez de cerrarla. */
function pasoSheet(alVolver) {
  const st = history.state || {};
  if (st.sheet && (st.paso || 1) < 2) history.pushState({ ...st, paso: 2 }, '');
  sheetAtras = alVolver;
}
function cerrarSheet() {
  return new Promise((res) => {
    document.getElementById('sheet')?.remove();
    sheetCancel = null;
    sheetAtras = null;
    const st = history.state;
    if (st && st.sheet) { esperandoPop = res; history.go(-(st.paso || 1)); } else res();
  });
}
async function cancelarSheet() {
  const c = sheetCancel;
  await cerrarSheet();
  if (c) c();
}
window.addEventListener('popstate', () => {
  if (esperandoPop) { const r = esperandoPop; esperandoPop = null; r(); return; }
  const el = document.getElementById('sheet');
  if (el) {
    if (sheetAtras && history.state && history.state.sheet) { const f = sheetAtras; sheetAtras = null; f(); return; }
    el.remove();
    const c = sheetCancel;
    sheetCancel = null;
    sheetAtras = null;
    if (c) c();
    if (location.hash !== pintado) pintarRuta();
    return;
  }
  if (navPendiente) {
    const p = navPendiente;
    navPendiente = null;
    history.replaceState({ ch: 1, pila: p.pila }, '', p.hash);
    pintarRuta();
    return;
  }
  if (history.state && history.state.sheet) { history.back(); return; } // hoja que ya no está abierta
  if (!estadoNav()) {
    // Paso guardado por una versión anterior de la app: se salta
    pintarRuta();
    history.back();
    return;
  }
  pintarRuta(history.state.y);
});
window.addEventListener('hashchange', () => {
  if (location.hash === pintado || document.getElementById('sheet')) return;
  if (!estadoNav()) history.replaceState({ ch: 1, pila: [location.hash] }, '');
  pintarRuta();
});
const cabeceraSheet = (titulo) => `<div class="sheet-head"><h3>${esc(titulo)}</h3><button class="iconbtn plain" data-s="x" aria-label="Cerrar">${IC.x}</button></div>`;

function elegirOpcion(titulo, opciones, actual) {
  return new Promise((resolve) => {
    const panel = mostrarSheet(`${cabeceraSheet(titulo)}
      <div style="display:flex;flex-direction:column;gap:6px">${opciones.map((o) => `<button class="choice" data-s="op" data-v="${esc(o.v)}" aria-pressed="${o.v === actual}">${esc(o.l)}${o.d ? `<div class="small muted" style="font-weight:400">${esc(o.d)}</div>` : ''}</button>`).join('')}</div>`, () => resolve(undefined));
    panel.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      if (b.dataset.s === 'x') return cancelarSheet();
      if (b.dataset.s === 'op') { await cerrarSheet(); resolve(b.dataset.v); }
    });
  });
}

function pedirValor(titulo, { valor = '', ayuda = '', mono = false, extra = null, tipo = 'text' } = {}) {
  return new Promise((resolve) => {
    const panel = mostrarSheet(`${cabeceraSheet(titulo)}
      <label class="field"><input data-s="v" type="${tipo}" class="${mono ? 'mono' : ''}" value="${esc(valor)}" autocomplete="off">${ayuda ? `<span class="help">${esc(ayuda)}</span>` : ''}</label>
      <div class="grid2">${extra ? `<button class="btn" data-s="extra">${esc(extra)}</button>` : '<span></span>'}<button class="btn primary" data-s="ok">Aceptar</button></div>`, () => resolve(undefined));
    const inp = panel.querySelector('[data-s="v"]');
    setTimeout(() => inp.focus(), 50);
    panel.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      if (b.dataset.s === 'x') return cancelarSheet();
      if (b.dataset.s === 'extra') { await cerrarSheet(); resolve({ extra: true }); }
      if (b.dataset.s === 'ok') { const v = inp.value; await cerrarSheet(); resolve(v); }
    });
  });
}

function filaAviso(a, actual) {
  const o = obraPorId(a.obraId);
  return `<button data-s="pick" data-id="${a.id}"${a.id === actual ? ' class="actual"' : ''}><span class="de"><span class="num">${a.numero ? esc(a.numero) : SIN_NUM}</span>${a.descripcion ? ` ${esc(a.descripcion)}` : ''}${a.id === actual ? ' ✓' : ''}</span><span class="ob">${esc(o?.nombre || 'Sin obra')}</span></button>`;
}
const pareceNumero = (q) => /^\d[\d\s.,/_-]*$/.test((q || '').trim());

/**
 * Elegir un aviso de la lista o crear uno nuevo.
 * Paso 1: buscador y lista. Paso 2 («+ Nuevo»): hoja propia con Cancelar / Aceptar fijos abajo.
 */
function elegirAviso({ titulo = 'Elige el caso', permitirNinguno = false, actual = null, soloNuevo = false } = {}) {
  return new Promise((resolve) => {
    const cancelar = () => resolve(undefined);
    let busqueda = '';
    const lista = (q) => {
      q = (q || '').trim();
      const nq = normTxt(q);
      const avs = S.avisos.filter((a) => !a.archivado)
        .filter((a) => !nq || [a.numero, a.descripcion, obraPorId(a.obraId)?.nombre].some((x) => normTxt(x).includes(nq)))
        .sort((x, y) => (S.ajustes.usoAvisos[y.id] || 0) - (S.ajustes.usoAvisos[x.id] || 0));
      const num = normNum(q);
      const crear = pareceNumero(q) && L.avisoValido(num) && !S.avisos.some((a) => a.numero === num)
        ? `<button data-s="nuevo" class="crear">+ Crear el caso <span class="mono">${esc(num)}</span></button>` : '';
      if (!avs.length) {
        return crear || '<div class="empty">Ningún caso coincide. Si es nuevo, pulsa «+ Nuevo».</div>';
      }
      return crear + avs.map((a) => filaAviso(a, actual)).join('');
    };

    const pintarLista = () => {
      const panel = mostrarSheet(`${cabeceraSheet(titulo)}
        <div class="buscar-nuevo"><input class="input" type="search" placeholder="Buscar caso u obra" data-s="q" aria-label="Buscar caso" autocomplete="off" value="${esc(busqueda)}"><button class="btn primary" data-s="nuevo">+ Nuevo</button></div>
        <div class="picklist" data-s="lista">${lista(busqueda)}</div>
        ${permitirNinguno ? '<button class="btn" data-s="ninguno">Sin caso</button>' : ''}`, cancelar);
      // El título y el buscador se quedan quietos y la lista se desplaza con el dedo. La hoja conserva
      // su alto mientras se filtra, para que el buscador no se mueva.
      panel.classList.add('con-lista');
      panel.style.height = `min(${panel.offsetHeight}px, calc(var(--alto-visible, 100vh) * .92))`;
      const $ = (s) => panel.querySelector(`[data-s="${s}"]`);
      $('q').addEventListener('input', (e) => { busqueda = e.target.value; $('lista').innerHTML = lista(busqueda); $('lista').scrollTop = 0; });
      panel.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-s]');
        if (!b || b.tagName === 'INPUT') return;
        const s = b.dataset.s;
        if (s === 'x') return cancelarSheet();
        if (s === 'pick') { await cerrarSheet(); resolve(b.dataset.id); }
        if (s === 'ninguno') { await cerrarSheet(); resolve(null); }
        if (s === 'nuevo') {
          pintarNuevo({ num: pareceNumero(busqueda) ? normNum(busqueda) : '' }, true);
          pasoSheet(() => pintarLista());
        }
      });
    };

    const pintarNuevo = (pre = {}, desdeLista = false) => {
      let confirmarFormato = false;
      const panel = mostrarSheet(`${cabeceraSheet('Nuevo caso')}
        ${camposAviso(pre)}`, cancelar,
      '<button class="btn" data-s="cancelar">Cancelar</button><button class="btn primary" data-s="aceptar">Aceptar</button>');
      const $ = (s) => panel.querySelector(`[data-s="${s}"]`);
      const err = (m) => { $('err').textContent = m; };
      enlazarCamposAviso(panel, { onNum: () => { confirmarFormato = false; err(''); } });
      setTimeout(() => (pre.num ? $('desc') : $('num')).focus(), 60);
      panel.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-s]');
        if (!b || b.tagName === 'INPUT') return;
        const s = b.dataset.s;
        if (s === 'x') return cancelarSheet();
        if (s === 'cancelar') {
          if (desdeLista) history.back(); // vuelve a la lista
          else cancelarSheet();
          return;
        }
        if (s !== 'aceptar') return;
        const r = leerCamposAviso(panel);
        if (r.error) return err(r.error);
        const existe = r.num && S.avisos.find((a) => a.numero === r.num);
        if (existe) {
          existe.archivado = false;
          if (!existe.descripcion && r.desc) existe.descripcion = r.desc;
          if (!existe.obraId && r.obraTxt) existe.obraId = obraDesdeTexto(r.obraTxt);
          usar(existe.id);
          guardar();
          await cerrarSheet();
          resolve(existe.id);
          return;
        }
        if (r.num && !L.avisoValido(r.num) && !confirmarFormato) {
          confirmarFormato = true;
          return err('El número no tiene el formato habitual. Pulsa Aceptar otra vez para usarlo igualmente.');
        }
        const id = uid();
        S.avisos.push({ id, numero: r.num, descripcion: r.desc, obraId: obraDesdeTexto(r.obraTxt), archivado: false });
        usar(id);
        guardar();
        await cerrarSheet();
        resolve(id);
      });
    };

    if (soloNuevo || !S.avisos.some((a) => !a.archivado)) pintarNuevo();
    else pintarLista();
  });
}

// ---------------------------------------------------------------------------
// Casos: uso, días y pantalla de gestión
// ---------------------------------------------------------------------------
/** Por cada caso: días en que tiene horas, gastos o dietas, y el último. */
function usoCasos() {
  const m = new Map();
  const add = (id, f) => {
    if (!id) return;
    let x = m.get(id);
    if (!x) m.set(id, (x = { dias: new Set(), ultimo: '' }));
    x.dias.add(f);
    if (f > x.ultimo) x.ultimo = f;
  };
  for (const t of S.tramos) add(t.avisoId, t.fecha);
  for (const g of S.gastos) add(g.avisoId, g.fecha);
  for (const k of Object.keys(S.dietas)) add(k.slice(11), k.slice(0, 10));
  return m;
}
function cuandoTxt(f) {
  if (!f) return 'sin usar todavía';
  const d = L.diasEntre(f, hoy());
  if (d === 0) return 'usado hoy';
  if (d === 1) return 'usado ayer';
  return `usado el ${L.fechaCorta(f).split(' ').slice(1).join(' ')}${f.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + f.slice(0, 4) : ''}`;
}
/** Lista de días de un caso (para la ficha): horas, gastos y dietas de cada día. */
function diasDeCasoHTML(id) {
  const x = usoCasos().get(id);
  if (!x) return '<div class="label-up">Días en que lo usaste</div><p class="small muted" style="margin:0">Aún no lo has usado en ningún día.</p>';
  const dias = [...x.dias].sort().reverse();
  const MAX = 60;
  const filas = dias.slice(0, MAX).map((f) => {
    const min = calcDia(f).segs.filter((sg) => sg.avisoId === id && L.llevaAviso(sg.tipo)).reduce((sum, sg) => sum + sg.fin - sg.ini, 0);
    const ng = S.gastos.filter((g) => g.fecha === f && g.avisoId === id).length;
    const dt = S.dietas[`${f}|${id}`];
    const nd = dt ? L.DIETAS.filter((d) => dt[d.id]).length : 0;
    const partes = [min ? `${L.fmtHM(min)} h` : '', ng ? `${ng} gasto${ng > 1 ? 's' : ''}` : '', nd ? `${nd} dieta${nd > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
    return `<button data-s="dia" data-f="${f}"><span class="num" style="font-family:var(--sans)">${L.fechaLarga(f, true)}</span><span class="ob">${partes || 'Sin horas'}</span></button>`;
  }).join('');
  return `<div class="label-up">Días en que lo usaste (${dias.length})</div><div class="picklist">${filas}</div>${dias.length > MAX ? `<p class="small muted" style="margin:0">Y ${dias.length - MAX} días más antiguos.</p>` : ''}`;
}

const CS = { filtro: 'activos', q: '' };
function listaCasos() {
  const uso = usoCasos();
  const nq = normTxt(CS.q);
  const trozos = nq.split(' ').filter(Boolean);
  const coincide = (...txts) => trozos.every((t) => txts.some((x) => normTxt(x).includes(t)));
  if (CS.filtro === 'obras') {
    const obras = S.obras.filter((o) => coincide(o.nombre))
      .sort((x, y) => (x.archivada - y.archivada) || x.nombre.localeCompare(y.nombre, 'es'));
    if (!obras.length) return `<div class="empty">${S.obras.length ? 'Ninguna obra coincide.' : 'Aún no tienes obras. Se crean al escribirlas en un caso.'}</div>`;
    return obras.map((o) => {
      const n = S.avisos.filter((a) => a.obraId === o.id && !a.archivado).length;
      return `<button class="row btnrow" data-a="renombrarObra" data-id="${o.id}"><div class="grow"><div class="t1">${esc(o.nombre)}${o.archivada ? ' <span class="small muted">(archivada)</span>' : ''}</div><div class="t2">${n} caso${n === 1 ? '' : 's'} activo${n === 1 ? '' : 's'}</div></div>${CHEV}</button>`;
    }).join('');
  }
  const base = S.avisos.filter((a) => (CS.filtro === 'archivados' ? a.archivado : !a.archivado && (CS.filtro !== 'sinnum' || !a.numero)));
  const avs = base.filter((a) => coincide(a.numero, a.descripcion, obraPorId(a.obraId)?.nombre))
    .sort((x, y) => (S.ajustes.usoAvisos[y.id] || 0) - (S.ajustes.usoAvisos[x.id] || 0) || ((uso.get(y.id)?.ultimo || '') > (uso.get(x.id)?.ultimo || '') ? 1 : -1));
  if (!avs.length) {
    const vacio = { activos: 'Aún no tienes casos. Pulsa «+ Nuevo» o elige uno al fichar.', sinnum: 'Todos tus casos tienen número.', archivados: 'No tienes casos archivados.' }[CS.filtro];
    return `<div class="empty">${trozos.length && base.length ? 'Ningún caso coincide.' : vacio}</div>`;
  }
  return avs.map((a) => {
    const u = uso.get(a.id);
    const nd = u ? u.dias.size : 0;
    const obra = obraPorId(a.obraId)?.nombre;
    return `<button class="row btnrow" data-a="editarAviso" data-id="${a.id}"><div class="grow">
      <div class="t1">${a.numero ? `<span class="mono">${esc(a.numero)}</span>` : SIN_NUM}${a.descripcion ? ` ${esc(a.descripcion)}` : ''}</div>
      <div class="t2">${obra ? esc(obra) : 'Sin obra'} · <span class="nw">${cuandoTxt(u?.ultimo)}${nd ? ` · ${nd} día${nd > 1 ? 's' : ''}` : ''}</span></div></div>${CHEV}</button>`;
  }).join('');
}
function vCasos() {
  const activos = S.avisos.filter((a) => !a.archivado);
  const n = { activos: activos.length, sinnum: activos.filter((a) => !a.numero).length, archivados: S.avisos.length - activos.length, obras: S.obras.length };
  const filtros = [['activos', 'Activos'], ['sinnum', 'Sin número'], ['archivados', 'Archivados'], ['obras', 'Obras']];
  const ayuda = CS.filtro === 'obras'
    ? 'Toca una obra para cambiarle el nombre o archivarla (al archivarla se archivan también sus casos).'
    : 'Toca un caso para completar el número, cambiar la descripción o la obra, archivarlo o ver los días en que lo usaste.';
  return `${top({ titulo: 'Casos', derecha: '<button class="btn small primary" data-a="nuevoAviso">+ Nuevo</button>' })}
  <main class="content">
    <input class="input" type="search" id="casosQ" placeholder="Buscar número, descripción u obra" aria-label="Buscar caso u obra" autocomplete="off" value="${esc(CS.q)}">
    <div class="filtros">${filtros.map(([v, l]) => `<button class="pill" data-a="casosFiltro" data-v="${v}" aria-pressed="${CS.filtro === v}">${l} <span class="cnt">${n[v]}</span></button>`).join('')}</div>
    <div class="card flush" id="casosLista">${listaCasos()}</div>
    <p class="small muted" style="padding:0 4px">${ayuda}</p>
  </main>`;
}

/** Modificar un aviso: completar el número, cambiar descripción u obra, archivarlo. */
function editarAviso(id) {
  const a = avisoPorId(id);
  if (!a) return;
  let confirmarFormato = false;
  const panel = mostrarSheet(`${cabeceraSheet(a.numero ? 'Caso ' + a.numero : 'Caso sin número')}
    ${camposAviso({ num: a.numero, desc: a.descripcion, obraId: a.obraId || '' })}
    <p class="small muted" style="margin:0">Los casos archivados no salen al elegir caso, pero sus horas y gastos se conservan.</p>
    ${diasDeCasoHTML(a.id)}`, null,
  `<button class="btn" data-s="arch">${a.archivado ? 'Recuperar caso' : 'Archivar caso'}</button><button class="btn primary" data-s="ok">Guardar</button>`);
  const $ = (s) => panel.querySelector(`[data-s="${s}"]`);
  enlazarCamposAviso(panel, { avisoId: a.id, onNum: () => { confirmarFormato = false; $('err').textContent = ''; } });
  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    const s = b.dataset.s;
    if (s === 'x') return cancelarSheet();
    if (s === 'dia') {
      await cerrarSheet();
      ir(`#/dia/${b.dataset.f}`);
      return;
    }
    if (s === 'arch') {
      a.archivado = !a.archivado;
      await cerrarSheet();
      commit();
      return;
    }
    if (s === 'ok') {
      const r = leerCamposAviso(panel);
      if (r.error) { $('err').textContent = r.error; return; }
      if (r.num && !L.avisoValido(r.num) && !confirmarFormato) {
        confirmarFormato = true;
        $('err').textContent = 'El número no tiene el formato habitual. Pulsa Guardar otra vez para guardarlo igualmente.';
        return;
      }
      const otro = r.num && S.avisos.find((x) => x.id !== a.id && x.numero === r.num);
      if (otro) {
        if (!confirm(`Ya tienes el caso ${r.num}. ¿Unir los dos? Las horas, dietas y gastos de este pasarán a ese.`)) return;
        if (!otro.descripcion && r.desc) otro.descripcion = r.desc;
        if (!otro.obraId && r.obraTxt) otro.obraId = obraDesdeTexto(r.obraTxt);
        otro.archivado = false;
        unirAvisos(a.id, otro.id);
      } else {
        a.numero = r.num;
        a.descripcion = r.desc;
        a.obraId = obraDesdeTexto(r.obraTxt);
      }
      await cerrarSheet();
      commit();
      toast('Caso guardado');
    }
  });
}

// ---------------------------------------------------------------------------
// Fichaje
// ---------------------------------------------------------------------------
function abrirTramo(clase, avisoId, ahora) {
  S.tramos.push({ id: uid(), fecha: hoy(), ini: ahora, fin: null, clase, tipo: null, avisoId: avisoId || null, comp: S.ajustes.compDefecto, comentario: '' });
  usar(avisoId);
}
function cerrarAbierto(ahora) {
  const t = tramoAbierto();
  if (!t) return null;
  if (ahora <= t.ini) S.tramos = S.tramos.filter((x) => x !== t);
  else t.fin = ahora;
  return t;
}
function abiertoAntiguo() {
  const t = tramoAbierto();
  if (t && t.fecha !== hoy()) {
    toast('Primero cierra el tramo que quedó abierto');
    editarTramo(t.id);
    return true;
  }
  return false;
}
function avisoTrabajoReciente() {
  const ts = tramosDe(hoy()).filter((t) => t.clase === 'trabajo' && t.avisoId).sort((a, b) => b.ini - a.ini);
  return ts[0]?.avisoId || null;
}

const ACC = {
  async salirCasa() {
    if (abiertoAntiguo()) return;
    const ahora = L.ahoraMin();
    const a = await elegirAviso({ titulo: '¿A qué caso vas?' });
    if (a === undefined) return;
    const antes = copiaTramos();
    abrirTramo('desplazamiento', a, ahora);
    commitDeshacer(`De viaje desde las ${L.fmtHora(ahora)}`, antes);
  },
  async empezar() {
    if (abiertoAntiguo()) return;
    const ahora = L.ahoraMin();
    const a = await elegirAviso({ titulo: '¿En qué caso trabajas?' });
    if (a === undefined) return;
    const antes = copiaTramos();
    abrirTramo('trabajo', a, ahora);
    commitDeshacer(`Trabajando desde las ${L.fmtHora(ahora)}`, antes);
  },
  llegoCliente() {
    const ahora = L.ahoraMin();
    const antes = copiaTramos();
    const t = cerrarAbierto(ahora);
    abrirTramo('trabajo', t?.avisoId, ahora);
    commitDeshacer(`Trabajando desde las ${L.fmtHora(ahora)}`, antes);
  },
  terminar() {
    const antes = copiaTramos();
    cerrarAbierto(L.ahoraMin());
    commitDeshacer('Terminado. Revisa el día cuando quieras.', antes);
  },
  comer() {
    const ahora = L.ahoraMin();
    const antes = copiaTramos();
    cerrarAbierto(ahora);
    abrirTramo('comida', null, ahora);
    commitDeshacer(`Comiendo desde las ${L.fmtHora(ahora)}`, antes);
  },
  volver() {
    const ahora = L.ahoraMin();
    const antes = copiaTramos();
    cerrarAbierto(ahora);
    abrirTramo('trabajo', avisoTrabajoReciente(), ahora);
    commitDeshacer(`Trabajando desde las ${L.fmtHora(ahora)}`, antes);
  },
  async cambioAviso() {
    const ahora = L.ahoraMin();
    const a = await elegirAviso({ titulo: '¿A qué caso cambias?', actual: tramoAbierto()?.avisoId });
    if (a === undefined) return;
    const antes = copiaTramos();
    cerrarAbierto(ahora);
    abrirTramo('trabajo', a, ahora);
    commitDeshacer(`Cambio de caso a las ${L.fmtHora(ahora)}`, antes);
  },
  async salgoCliente() {
    const ahora = L.ahoraMin();
    const op = await elegirOpcion('¿A dónde vas?', [
      { v: 'casa', l: 'Vuelvo a casa o al hotel' },
      { v: 'otro', l: 'Voy a otro caso' },
    ]);
    if (op === undefined) return;
    let aviso = tramoAbierto()?.avisoId;
    if (op === 'otro') {
      const a = await elegirAviso({ titulo: '¿A qué caso vas?' });
      if (a === undefined) return;
      aviso = a;
    }
    const antes = copiaTramos();
    cerrarAbierto(ahora);
    abrirTramo('desplazamiento', aviso, ahora);
    commitDeshacer(`De viaje desde las ${L.fmtHora(ahora)}`, antes);
  },
  nuevoTramo(d) {
    const pre = d.ini != null ? { ini: +d.ini, fin: +d.fin, avisoId: d.aviso || null } : null;
    editarTramo(null, d.fecha, pre);
  },
  editTramo(d) { editarTramo(d.id); },
  async tipoSeg(d) { await cambiarTipoSegmento(d.id, +d.ini, +d.fin); },
  comp(d) {
    const t = S.tramos.find((x) => x.id === d.id);
    if (t) { t.comp = d.v; commit(); }
  },
  async objetivo(d) {
    const f = d.f;
    const base = L.jornadaBase(f, fset());
    const r = await pedirValor('Jornada ordinaria de este día', {
      valor: L.fmtHM(objetivoDia(f)), mono: true,
      ayuda: `Lo normal es ${L.fmtHM(base)}. Puedes hacer más un día y menos otro de la misma semana (máximo 12:00). Formato h:mm.`,
      extra: `Volver a ${L.fmtHM(base)}`,
    });
    if (r === undefined) return;
    if (r.extra) delete dia(f).jornada;
    else {
      const m = L.parseDuracion(r);
      if (m == null || m < 0 || m > L.ORD_MAX_DIA) { toast('Valor no válido (entre 0:00 y 12:00)'); return; }
      dia(f).jornada = m;
    }
    commit();
  },
  festivo(d) {
    const i = S.festivos.indexOf(d.f);
    if (i >= 0) S.festivos.splice(i, 1);
    else S.festivos.push(d.f);
    S.festivos.sort();
    commit();
  },
  atras() { volver(); },
  vacaciones(d) { ponerVacaciones(d.f || hoy()); },
  quitarVacaciones(d) {
    const antes = copiaTramos();
    S.tramos = S.tramos.filter((t) => !(t.fecha === d.f && t.tipo === 'vacaciones'));
    commitDeshacer('Vacaciones quitadas', antes);
  },
  // Gastos
  dieta(d) {
    const k = `${d.f}|${d.aviso}`;
    const v = { ...(S.dietas[k] || {}) };
    v[d.d] = !v[d.d];
    if (Object.values(v).some(Boolean)) S.dietas[k] = v;
    else delete S.dietas[k];
    commit();
  },
  nuevoGasto(d) { editarGasto(null, d.f, d.aviso || null); },
  editGasto(d) { editarGasto(d.id); },
  async avisoGastos(d) {
    const a = await elegirAviso({ titulo: 'Añadir caso a este día' });
    if (!a) return;
    const x = dia(d.f);
    x.avisosGasto = [...new Set([...(x.avisosGasto || []), a])];
    usar(a);
    commit();
  },
  // Resumen
  resModo(d) { R.modo = d.v; render(); },
  resVista(d) { R.vista = d.v; render(); },
  resMover(d) {
    const ref = R.ref || hoy();
    if (R.modo === 'semana') R.ref = L.addDias(ref, 7 * +d.v);
    else {
      const [y, m] = ref.split('-').map(Number);
      const nd = new Date(y, m - 1 + +d.v, 1);
      R.ref = L.fmtFecha(nd);
    }
    render();
  },
  resHoy() { R.ref = null; render(); },
  exportExcel() { exportarExcel(); },
  exportPDF() { imprimir(); },
  async exportTickets() { await exportarTickets(); },
  // Ajustes
  addFestivo() {
    const v = document.getElementById('nuevoFestivo').value;
    if (!v) { toast('Elige una fecha'); return; }
    if (!S.festivos.includes(v)) { S.festivos.push(v); S.festivos.sort(); }
    commit();
    toast(`${L.fechaLarga(v, true)} marcado como festivo`);
  },
  delFestivo(d) { S.festivos = S.festivos.filter((f) => f !== d.f); commit(); },
  guardarSaldos() { guardarSaldos(); },
  compDef(d) { S.ajustes.compDefecto = d.v; commit(); },
  async renombrarObra(d) {
    const o = obraPorId(d.id);
    if (!o) return;
    const r = await pedirValor('Obra (código y descripción)', { valor: o.nombre, extra: o.archivada ? 'Recuperar obra' : 'Archivar obra' });
    if (r === undefined) return;
    if (r.extra) { o.archivada = !o.archivada; S.avisos.filter((a) => a.obraId === o.id).forEach((a) => { a.archivado = o.archivada; }); }
    else if (r.trim()) o.nombre = r.trim();
    commit();
  },
  editarAviso(d) { editarAviso(d.id); },
  async nuevoAviso() {
    const a = await elegirAviso({ titulo: 'Nuevo caso', soloNuevo: true });
    if (a) { commit(); toast('Caso creado'); }
  },
  casosFiltro(d) { CS.filtro = d.v; render(); },
  // Coche eléctrico
  cocheActivar() {
    const c = S.ajustes.coche;
    c.activo = !c.activo;
    commit();
    toast(c.activo ? 'Activado: lo tienes en el botón del rayo, arriba en Hoy' : 'Apagado. Las cargas siguen guardadas.');
  },
  nuevaCarga() { editarCarga(null); },
  editCarga(d) { editarCarga(d.id); },
  cocheModo(d) { CO.modo = d.v; render(); },
  cocheMover(d) {
    const [y, m] = (CO.ref || hoy()).split('-').map(Number);
    CO.ref = L.fmtFecha(new Date(y, m - 1 + +d.v, 1));
    render();
  },
  cocheHoy() { CO.ref = null; render(); },
  cerrarRec(d) {
    // Solo se recuerdan los tramos que siguen abiertos
    S.ajustes.recCerrados = S.ajustes.recCerrados.filter((id) => S.tramos.some((t) => t.id === id && t.fin == null));
    S.ajustes.recCerrados.push(d.id);
    commit();
  },
  recOn(d) {
    const c = S.ajustes.recordatorios[d.k];
    c.on = !c.on;
    commit();
  },
  async copiaDescargar() { await hacerCopia(); },
  async deCero() { await empezarDeCero(); },
};

// ---------------------------------------------------------------------------
// Editor de tramo
// ---------------------------------------------------------------------------
function editarTramo(id, fechaNueva, pre = null) {
  const t0 = id ? S.tramos.find((t) => t.id === id) : null;
  if (id && !t0) return;
  const tmp = t0 ? { ...t0 } : {
    id: uid(), fecha: fechaNueva || hoy(), ini: pre?.ini ?? null, fin: pre?.fin ?? null, clase: 'trabajo', tipo: null,
    avisoId: pre ? pre.avisoId : ultimoAviso(), comp: S.ajustes.compDefecto, comentario: '',
  };
  let enCurso = !!t0 && t0.fin == null;
  let confirmarSolape = false;
  let panel;
  let masAbierto = !!(t0 && (t0.tipo || (t0.comp && t0.comp !== S.ajustes.compDefecto))); // apartado «Más opciones»
  let altura = 0;

  const leer = () => {
    altura = panel.querySelector('.sheet-body').scrollTop;
    masAbierto = panel.querySelector('[data-s="mas"]').open;
    const q = (s) => panel.querySelector(`[data-s="${s}"]`);
    tmp.fecha = q('fecha').value || tmp.fecha;
    tmp.ini = L.parseHora(q('ini').value);
    const fin = L.parseHora(q('fin').value);
    tmp.fin = fin;
    enCurso = q('curso') ? q('curso').checked : false;
    tmp.comentario = q('com').value;
    if (sinCaso()) tmp.avisoId = null;
  };
  const sinCaso = () => (tmp.tipo ? !L.llevaAviso(tmp.tipo) : tmp.clase === 'comida');
  const modo = () => (tmp.tipo ? tmp.tipo : 'auto:' + tmp.clase);
  const btnModo = (v, l) => `<button class="choice" data-s="modo" data-v="${v}" aria-pressed="${modo() === v}">${esc(l)}</button>`;

  const pintar = () => {
    const esHoy = tmp.fecha === hoy();
    const finMostrado = tmp.fin == null ? '' : hhmm(tmp.fin);
    panel = mostrarSheet(`${cabeceraSheet(t0 ? 'Modificar tramo' : 'Nuevo tramo')}
      <label class="field">Fecha<input type="date" data-s="fecha" value="${tmp.fecha}"></label>
      <div class="grid2">
        <label class="field">Inicio<input type="time" data-s="ini" value="${hhmm(tmp.ini)}"></label>
        <label class="field">Fin<input type="time" data-s="fin" value="${finMostrado}" ${enCurso ? 'disabled' : ''}></label>
      </div>
      ${esHoy || enCurso ? `<label style="display:flex;gap:10px;align-items:center;font-size:14px;min-height:40px"><input type="checkbox" data-s="curso" ${enCurso ? 'checked' : ''} style="width:22px;height:22px"> Todavía en curso (sin hora de fin)</label>` : ''}
      <button class="linkbtn" data-s="completa" style="align-self:flex-start">Poner jornada completa (08:00 + ${L.fmtHM(objetivoDia(tmp.fecha) || L.JORNADA_INVIERNO)})</button>
      <div class="label-up">Qué es</div>
      <div class="grid3">${btnModo('auto:trabajo', 'Trabajo')}${btnModo('auto:desplazamiento', 'Viaje')}${btnModo('auto:comida', 'Comida')}</div>
      ${sinCaso() ? '<p class="small muted" style="margin:0">Este tipo de hora no lleva caso ni obra.</p>' : `<div class="label-up">Caso</div>
      <button class="choice" data-s="aviso">${tmp.avisoId ? avisoHTML(tmp.avisoId) : '<span class="muted">Sin caso · tocar para elegir</span>'}</button>`}
      <label class="field">Comentario<textarea data-s="com" rows="2">${esc(tmp.comentario)}</textarea></label>
      <details class="mas" data-s="mas" ${masAbierto ? 'open' : ''}>
        <summary><span class="grow"><b>Tipo de hora y compensación</b><span class="t2">${tmp.tipo ? `Fijado por ti: ${esc(L.TIPO[tmp.tipo].label)}` : 'Lo decide la app'} · si sale extra: ${L.COMP[tmp.comp].toLowerCase()}</span></span>${IC.abajo}</summary>
        <div class="cuerpo">
          <p class="small muted" style="margin:0">Con «Trabajo» y «Viaje» la app decide si es ordinaria, prolongación o extra. Si prefieres fijarlo tú, elige el tipo:</p>
          <div class="grid2">${L.TIPOS.filter((t) => t.id !== 'comida').map((t) => btnModo(t.id, t.label)).join('')}</div>
          <div class="label-up">Si sale extra, ¿cómo la compensas?</div>
          <div class="segm small">${Object.keys(L.COMP).map((c) => `<button data-s="comp" data-v="${c}" aria-pressed="${tmp.comp === c}">${L.COMP[c]}</button>`).join('')}</div>
        </div>
      </details>`, null,
    `${t0 ? '<button class="btn danger" data-s="del">Eliminar</button>' : '<button class="btn" data-s="cancelar">Cancelar</button>'}<button class="btn primary" data-s="ok">Guardar</button>`);
    panel.querySelector('.sheet-body').scrollTop = altura;
    const q = (s) => panel.querySelector(`[data-s="${s}"]`);
    q('curso')?.addEventListener('change', (e) => { q('fin').disabled = e.target.checked; });
    panel.addEventListener('click', onClick);
  };

  async function onClick(e) {
    const b = e.target.closest('[data-s]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'TEXTAREA') return;
    const s = b.dataset.s;
    const err = (m) => { panel.querySelector('[data-s="err"]').textContent = m; };
    if (s === 'x' || s === 'cancelar') return cancelarSheet();
    if (s === 'modo') {
      leer();
      const v = b.dataset.v;
      if (v.startsWith('auto:')) { tmp.tipo = null; tmp.clase = v.slice(5); }
      else { tmp.tipo = v; if (v === 'desplazamiento') tmp.clase = 'desplazamiento'; else tmp.clase = 'trabajo'; }
      if (sinCaso()) tmp.avisoId = null;
      else if (!tmp.avisoId) tmp.avisoId = ultimoAviso();
      pintar();
      return;
    }
    if (s === 'comp') { leer(); tmp.comp = b.dataset.v; pintar(); return; }
    if (s === 'completa') {
      leer();
      tmp.ini = 480;
      tmp.fin = 480 + (objetivoDia(tmp.fecha) || L.JORNADA_INVIERNO);
      enCurso = false;
      pintar();
      return;
    }
    if (s === 'aviso') {
      leer();
      const a = await elegirAviso({ titulo: 'Caso del tramo', permitirNinguno: true, actual: tmp.avisoId });
      if (a !== undefined) tmp.avisoId = a;
      pintar();
      return;
    }
    if (s === 'del') {
      if (!confirm('¿Eliminar este tramo?')) return;
      S.tramos = S.tramos.filter((t) => t.id !== t0.id);
      await cerrarSheet();
      commit();
      toast('Tramo eliminado');
      return;
    }
    if (s === 'ok') {
      leer();
      if (tmp.ini == null) return err('Pon la hora de inicio.');
      if (enCurso) {
        const otro = S.tramos.find((t) => t.fin == null && t.id !== tmp.id);
        if (otro) return err('Ya hay otro tramo en curso. Ciérralo primero.');
        if (tmp.fecha !== hoy()) return err('Solo puede estar en curso un tramo de hoy.');
        tmp.fin = null;
      } else {
        if (tmp.fin == null) return err('Pon la hora de fin (o marca «en curso»).');
        if (tmp.fin === tmp.ini) return err('El inicio y el fin son iguales.');
        if (tmp.fin < tmp.ini) tmp.fin += 1440; // termina al día siguiente
      }
      const finEf = tmp.fin ?? L.ahoraMin();
      const solape = S.tramos.find((t) => t.id !== tmp.id && t.fecha === tmp.fecha && t.ini < finEf && (t.fin ?? L.ahoraMin()) > tmp.ini);
      if (solape && !confirmarSolape) {
        confirmarSolape = true;
        return err(`Se solapa con el tramo ${L.fmtHora(solape.ini)}–${solape.fin == null ? 'ahora' : L.fmtHora(solape.fin)}. Pulsa Guardar otra vez si es correcto.`);
      }
      if (t0) Object.assign(t0, tmp);
      else S.tramos.push(tmp);
      usar(tmp.avisoId);
      S.tramos = L.fusionar(S.tramos);
      await cerrarSheet();
      commit();
      toast('Guardado');
    }
  }
  pintar();
}

async function cambiarTipoSegmento(tramoId, ini, fin) {
  const t = S.tramos.find((x) => x.id === tramoId);
  if (!t) return;
  const ops = [{ v: '__auto', l: 'Automático', d: 'Lo que propone la app según la jornada' }, ...L.TIPOS.map((x) => ({ v: x.id, l: x.label }))];
  const v = await elegirOpcion('Tipo de hora de este tramo', ops, t.tipo || '__auto');
  if (v === undefined) return;
  const tipo = v === '__auto' ? null : v;
  const entero = ini <= t.ini && (t.fin == null || fin >= t.fin);
  if (entero) t.tipo = tipo;
  else {
    const trozos = L.partirTramo(t, Math.max(ini, t.ini), fin, tipo, uid);
    S.tramos = S.tramos.filter((x) => x !== t).concat(trozos);
  }
  S.tramos = L.fusionar(S.tramos);
  commit();
}

// ---------------------------------------------------------------------------
// Vacaciones por días enteros
// ---------------------------------------------------------------------------
function ponerVacaciones(f0) {
  const panel = mostrarSheet(`${cabeceraSheet('Vacaciones')}
    <div class="grid2">
      <label class="field">Primer día<input type="date" data-s="desde" value="${f0}"></label>
      <label class="field">Último día<input type="date" data-s="hasta" value="${f0}"></label>
    </div>
    <div class="note vac-info" data-s="info" role="status"></div>`, null,
  '<button class="btn" data-s="cancelar">Cancelar</button><button class="btn primary" data-s="ok">Guardar</button>');
  const q = (s) => panel.querySelector(`[data-s="${s}"]`);
  const lista = (xs) => xs.map((x) => L.fechaCorta(x.fecha)).join(', ');
  const plan = () => L.planVacaciones(q('desde').value, q('hasta').value, { festivos: fset(), jornadaDe: objetivoDia, tramosDe });
  const fechasMal = () => !q('desde').value || !q('hasta').value || q('hasta').value < q('desde').value || L.diasEntre(q('desde').value, q('hasta').value) > 366;
  const pintar = () => {
    q('err').textContent = '';
    if (fechasMal()) { q('info').textContent = 'Revisa las fechas.'; return; }
    const p = plan();
    const n = p.dias.length;
    const por = (m) => p.saltados.filter((x) => x.motivo === m);
    const lineas = [n
      ? `<b>${n === 1 ? L.fechaLarga(p.dias[0].fecha) : `${n} días`} de vacaciones</b> · ${L.fmtHM(p.total)}${n > 1 ? ' en total' : ''}. Cuentan como jornada hecha.`
      : '<b>No hay ningún día que marcar.</b>'];
    if (por('finde').length) lineas.push(`Fin de semana, no cuenta: ${lista(por('finde'))}.`);
    if (por('festivo').length) lineas.push(`Festivo, no cuenta: ${lista(por('festivo'))}.`);
    if (por('sinjornada').length) lineas.push(`Con jornada 0:00, no cuenta: ${lista(por('sinjornada'))}.`);
    if (por('vacaciones').length) lineas.push(`Ya de vacaciones: ${lista(por('vacaciones'))}.`);
    if (por('horas').length) lineas.push(`Con horas ya apuntadas, se queda como está: ${lista(por('horas'))}. Para coger solo unas horas, usa «+ Añadir tramo» y elige Vacaciones.`);
    if (p.dias.length + p.saltados.length > 1) lineas.push('Si hay algún festivo en medio, márcalo antes para que no te gaste un día.');
    q('info').innerHTML = lineas.map((x) => `<div>${x}</div>`).join('');
  };
  q('desde').addEventListener('change', () => { if (q('hasta').value < q('desde').value) q('hasta').value = q('desde').value; pintar(); });
  q('hasta').addEventListener('change', pintar);
  pintar();
  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]');
    if (!b || b.tagName === 'INPUT') return;
    if (b.dataset.s === 'x' || b.dataset.s === 'cancelar') return cancelarSheet();
    if (b.dataset.s !== 'ok') return;
    if (fechasMal()) { q('err').textContent = 'El último día tiene que ser igual o posterior al primero (y como mucho un año).'; return; }
    const { dias } = plan();
    if (!dias.length) { q('err').textContent = 'En esas fechas no hay ningún día que marcar.'; return; }
    const antes = copiaTramos();
    for (const x of dias) {
      S.tramos.push({ id: uid(), fecha: x.fecha, ini: L.INICIO_VACACIONES, fin: L.INICIO_VACACIONES + x.min, clase: 'trabajo', tipo: 'vacaciones', avisoId: null, comp: S.ajustes.compDefecto, comentario: '' });
    }
    await cerrarSheet();
    commitDeshacer(dias.length === 1 ? `Vacaciones: ${L.fechaCorta(dias[0].fecha)}` : `Vacaciones: ${dias.length} días`, antes);
  });
}

// ---------------------------------------------------------------------------
// Editor de gasto
// ---------------------------------------------------------------------------
async function comprimir(file) {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const max = 1600;
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
    return blob || file;
  } catch {
    return file;
  }
}
const urls = new Map();
async function urlFoto(id) {
  if (urls.has(id)) return urls.get(id);
  const b = await DB.fotoLeer(id);
  if (!b) return null;
  const u = b.type === 'application/pdf' ? 'pdf' : URL.createObjectURL(b);
  urls.set(id, u);
  return u;
}
const PDF_ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48"><rect width="40" height="48" fill="#ECEBE5"/><text x="20" y="29" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#A3195B">PDF</text></svg>');
async function hidratarFotos(root = document) {
  for (const img of root.querySelectorAll('img[data-foto]')) {
    const u = await urlFoto(img.dataset.foto);
    if (u) img.src = u === 'pdf' ? PDF_ICON : u;
  }
}

function editarGasto(id, fecha, avisoId) {
  const g0 = id ? S.gastos.find((g) => g.id === id) : null;
  if (id && !g0) return;
  const tmp = g0 ? { ...g0, fotos: [...(g0.fotos || [])] } : { id: uid(), fecha, avisoId, cat: 'Peaje', importe: null, km: null, detalle: '', fotos: [] };
  const nuevas = [], quitadas = [];
  let panel;
  let altura = 0;
  const leer = () => {
    altura = panel.querySelector('.sheet-body').scrollTop;
    const q = (s) => panel.querySelector(`[data-s="${s}"]`);
    if (q('km')) tmp.km = parseNum(q('km').value);
    if (q('importe')) tmp.importe = parseNum(q('importe').value);
    tmp.detalle = q('detalle').value;
  };
  const thumbs = () => tmp.fotos.map((f) => `<div class="thumb"><img data-foto="${f}" alt="Ticket" data-s="ver" data-id="${f}"><button data-s="quitarFoto" data-id="${f}" aria-label="Quitar foto">×</button></div>`).join('') || '<span class="small muted">Sin fotos</span>';
  const pintar = () => {
    const km = tmp.cat === 'Kilómetros';
    panel = mostrarSheet(`${cabeceraSheet(g0 ? 'Modificar gasto' : 'Nuevo gasto')}
      <div class="small muted">${L.fechaLarga(tmp.fecha, true)}</div>
      <button class="choice" data-s="aviso">${tmp.avisoId ? avisoHTML(tmp.avisoId) : '<span class="muted">Elegir caso</span>'}</button>
      <div class="grid3">${L.CATEGORIAS_GASTO.map((c) => `<button class="choice" style="text-align:center;padding:0 4px" data-s="cat" data-v="${c}" aria-pressed="${tmp.cat === c}">${c}</button>`).join('')}</div>
      ${km
        ? `<label class="field">Kilómetros<input class="mono" data-s="km" inputmode="decimal" value="${tmp.km ?? ''}" placeholder="0">${S.ajustes.coche.activo ? '<span class="help">Cuentan como km de trabajo del coche eléctrico.</span>' : ''}</label>`
        : `<label class="field">Importe (€)<input class="mono" data-s="importe" inputmode="decimal" value="${tmp.importe != null ? String(tmp.importe).replace('.', ',') : ''}" placeholder="0,00"></label>`}
      <label class="field">Detalle<input data-s="detalle" value="${esc(tmp.detalle)}" placeholder="${km ? 'Casa → cliente' : 'Opcional'}"></label>
      <div class="label-up">Ticket o factura</div>
      <div class="thumbs" data-s="thumbs">${thumbs()}</div>
      <div class="grid2">
        <label class="btn filebtn">${IC.camara} Hacer foto<input type="file" accept="image/*" capture="environment" data-s="foto"></label>
        <label class="btn filebtn">Galería o PDF<input type="file" accept="image/*,application/pdf" multiple data-s="foto"></label>
      </div>`,
    async () => { for (const f of nuevas) await DB.fotoBorrar(f); },
    `${g0 ? '<button class="btn danger" data-s="del">Eliminar</button>' : '<button class="btn" data-s="cancelar">Cancelar</button>'}<button class="btn primary" data-s="ok">Guardar</button>`);
    panel.querySelector('.sheet-body').scrollTop = altura;
    hidratarFotos(panel);
    panel.querySelectorAll('[data-s="foto"]').forEach((inp) => inp.addEventListener('change', async (e) => {
      const files = [...e.target.files];
      if (!files.length) return;
      leer();
      for (const f of files) {
        const blob = await comprimir(f);
        const fid = uid();
        await DB.fotoGuardar(fid, blob);
        tmp.fotos.push(fid);
        nuevas.push(fid);
      }
      panel.querySelector('[data-s="thumbs"]').innerHTML = thumbs();
      hidratarFotos(panel);
    }));
    panel.addEventListener('click', onClick);
  };
  async function onClick(e) {
    const b = e.target.closest('[data-s]');
    if (!b || b.tagName === 'INPUT') return;
    const s = b.dataset.s;
    const err = (m) => { panel.querySelector('[data-s="err"]').textContent = m; };
    if (s === 'x' || s === 'cancelar') return cancelarSheet();
    if (s === 'cat') { leer(); tmp.cat = b.dataset.v; pintar(); return; }
    if (s === 'aviso') {
      leer();
      const prevCancel = sheetCancel;
      sheetCancel = null;
      const a = await elegirAviso({ titulo: 'Caso del gasto', actual: tmp.avisoId });
      if (a) tmp.avisoId = a;
      pintar();
      sheetCancel = prevCancel || sheetCancel;
      return;
    }
    if (s === 'ver') {
      const blob = await DB.fotoLeer(b.dataset.id);
      if (blob) window.open(URL.createObjectURL(blob), '_blank');
      return;
    }
    if (s === 'quitarFoto') {
      const f = b.dataset.id;
      tmp.fotos = tmp.fotos.filter((x) => x !== f);
      if (nuevas.includes(f)) await DB.fotoBorrar(f);
      else quitadas.push(f);
      panel.querySelector('[data-s="thumbs"]').innerHTML = thumbs();
      hidratarFotos(panel);
      return;
    }
    if (s === 'del') {
      if (!confirm('¿Eliminar este gasto y sus fotos?')) return;
      for (const f of [...(g0.fotos || []), ...nuevas]) await DB.fotoBorrar(f);
      S.gastos = S.gastos.filter((g) => g.id !== g0.id);
      sheetCancel = null;
      await cerrarSheet();
      commit();
      toast('Gasto eliminado');
      return;
    }
    if (s === 'ok') {
      leer();
      if (!tmp.avisoId) return err('Elige el caso al que va el gasto.');
      if (tmp.cat === 'Kilómetros') {
        if (!(tmp.km > 0)) return err('Pon los kilómetros.');
        tmp.importe = null;
      } else {
        if (Number.isNaN(tmp.importe)) return err('El importe no es un número válido.');
        tmp.km = null;
      }
      for (const f of quitadas) await DB.fotoBorrar(f);
      if (g0) Object.assign(g0, tmp);
      else S.gastos.push(tmp);
      usar(tmp.avisoId);
      sheetCancel = null;
      await cerrarSheet();
      commit();
      toast('Gasto guardado');
    }
  }
  pintar();
}

// ---------------------------------------------------------------------------
// Vistas
// ---------------------------------------------------------------------------
function ruta() {
  const h = location.hash.replace(/^#\/?/, '');
  const [p, arg] = h.split('/');
  return { p: p || 'hoy', arg };
}

function meter(nombre, valor, max, hint, cls = '', color = 'var(--ink)', verMax = true) {
  const pct = max > 0 ? Math.min(100, Math.round((valor / max) * 100)) : valor > 0 ? 100 : 0;
  return `<div class="meter">
    <div class="head"><span class="name">${esc(nombre)}</span><span class="val"><b>${L.fmtHM(valor)}</b>${verMax ? ` <span class="muted">/ ${L.fmtHM(max)}</span>` : ''}</span></div>
    <div class="bar" style="--c:${color}"><i style="width:${pct}%"></i></div>
    ${hint ? `<div class="hint ${cls}">${hint}</div>` : ''}
  </div>`;
}
// La extra no tiene tope diario: la barra se llena a las 2:00 solo como escala visual (no es un límite)
const ESCALA_BARRA_EXTRA = 120;
const NOMBRES = { jornada: ['la jornada', 'Jornada cumplida'], semana: ['la semana', 'Semana cumplida'], mes: ['el mes', 'Mes cumplido'] };
function faltan(hecho, objetivo, que) {
  const d = objetivo - hecho;
  const [art, ok] = NOMBRES[que];
  if (objetivo === 0 && hecho === 0) return ['', ''];
  if (d > 0) return [`Faltan ${L.fmtHM(d)} para cumplir ${art}`, ''];
  if (d === 0) return [ok, 'ok'];
  return [`${ok} · ${L.fmtHM(-d)} por encima`, 'ok'];
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Pasar de un día a otro: el anterior, el siguiente o cualquiera con el calendario. */
function navDia(f, base) {
  const a = L.addDias(f, -1), s = L.addDias(f, 1);
  const txt = (x) => `${cap(L.nombreDia(x))} ${Number(x.slice(8))}`;
  return `<div class="daynav">
    <a class="btn small" href="${base}${a}" aria-label="Día anterior">${IC.atras}${txt(a)}</a>
    <label class="btn small fechabtn">${IC.calendario}Otro día<input type="date" data-campo="irDia" data-base="${base}" value="${f}" aria-label="Ir a otro día"></label>
    <a class="btn small" href="${base}${s}" aria-label="Día siguiente">${txt(s)}${IC.sig}</a>
  </div>`;
}
/** Los siete días de la semana con sus horas; tocando uno se abre. */
function tiraSemana(f) {
  const h = hoy();
  return `<div class="tira">${L.diasSemana(f).map((x, i) => {
    const d = calcDia(x);
    const min = d.tot.computable;
    let txt = '–', cls = '', voz = 'sin horas';
    if (L.esDiaVacaciones(d.ts)) { txt = 'Vac.'; cls = 't-vacaciones con'; voz = 'vacaciones'; }
    else if (min) { txt = L.fmtHM(min); cls = 't-ordinaria con'; voz = `${txt} horas`; }
    else if (d.festivo) { txt = 'Fest.'; voz = 'festivo'; }
    else if (x < h && d.objetivo > 0) { txt = '0:00'; cls = 'falta'; }
    const pct = d.objetivo > 0 ? Math.min(100, Math.round((d.tot.jornada / d.objetivo) * 100)) : min ? 100 : 0;
    return `<a class="${cls}${x === h ? ' hoy' : ''}" href="#/dia/${x}" aria-label="${L.fechaLarga(x)}, ${voz}"><span class="dl">${'LMXJVSD'[i]}</span><b>${Number(x.slice(8))}</b><span class="bar"><i style="width:${pct}%"></i></span><span class="hh">${txt}</span></a>`;
  }).join('')}</div>`;
}
const rango = (s) => `${L.fmtHora(s.ini)}–${s.abierto ? 'ahora' : L.fmtHora(s.fin)}`;
const chip = (tipo, extra = '') => `<span class="chip t-${tipo}">${esc(L.TIPO[tipo]?.label || tipo)}${extra}</span>`;

const IC_AVISO = svg('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>');
/** Segmentos y huecos del día en orden, más los solapes de cada tramo. */
function itemsDia(d) {
  const sol = L.solapes(d.ts, d.f === hoy() ? L.ahoraMin() : null);
  const hs = L.huecos(d.ts);
  const items = [...d.segs.map((s) => ({ ini: s.ini, s })), ...hs.map((h) => ({ ini: h.ini, h }))]
    .sort((a, b) => a.ini - b.ini || (a.h ? 1 : -1));
  return { sol, hs, items };
}
const avisoAntesDe = (d, min) => d.ts.filter((t) => t.fin != null && t.fin <= min && t.avisoId).sort((a, b) => b.fin - a.fin)[0]?.avisoId || '';
function msgSolape(sol, tramoId) {
  const otros = sol.get(tramoId);
  if (!otros) return '';
  return `<div class="solapa-msg">${IC_AVISO}Se solapa con ${otros.map((o) => `${L.fmtHora(o.ini)}–${o.fin == null ? 'ahora' : L.fmtHora(o.fin)}`).join(', ')}</div>`;
}
function filaHueco(d, h, compacta = false) {
  return `<div class="hueco"><span class="mono">${L.fmtHora(h.ini)}–${L.fmtHora(h.fin)}</span><span class="grow">Hueco sin fichar · ${L.fmtHM(h.fin - h.ini)}</span>
    <button class="btn small" data-a="nuevoTramo" data-fecha="${d.f}" data-ini="${h.ini}" data-fin="${h.fin}" data-aviso="${avisoAntesDe(d, h.ini)}">${compacta ? '+ Tramo' : '+ Crear tramo'}</button></div>`;
}

function top({ kicker = '', titulo, atras = false, derecha = '' }) {
  return `<header class="top">
    ${atras ? `<button class="iconbtn plain" data-a="atras" aria-label="Volver">${IC.atras}</button>` : ''}
    <div class="grow">${kicker ? `<div class="kicker">${kicker}</div>` : ''}<h1>${titulo}</h1></div>${derecha}
  </header>`;
}

function vHoy() {
  const f = hoy();
  const d = calcDia(f);
  const ab = tramoAbierto();
  const fs = fset();
  const sem = resumen(L.diasSemana(f));
  const mes = resumen(L.diasMes(f));
  let avisos = '';
  const rec = L.recordatorio(ab, { hoy: f, ahora: L.ahoraMin(), conf: S.ajustes.recordatorios });
  if (rec && !S.ajustes.recCerrados.includes(ab.id)) {
    const r = L.RECORDATORIOS.find((x) => x.id === rec.id);
    avisos += `<div class="warn recordatorio" role="status"><span class="grow"><b>${esc(r.texto)}</b>: llevas ${L.fmtHM(rec.min)}, desde las ${L.fmtHora(ab.ini)}.</span><button class="iconbtn plain" data-a="cerrarRec" data-id="${ab.id}" aria-label="Cerrar aviso">${IC.x}</button></div>`;
  }
  if (ab && ab.fecha !== f) {
    avisos += `<div class="warn">Tienes un tramo sin cerrar del ${L.fechaLarga(ab.fecha)} desde las ${L.fmtHora(ab.ini)}. <button class="linkbtn" data-a="editTramo" data-id="${ab.id}">Cerrarlo</button></div>`;
  }
  const uc = S.ajustes.ultimaCopia;
  if (S.tramos.length > 3 && (!uc || L.diasEntre(uc, f) >= 7)) {
    avisos += `<div class="warn">${uc ? `Tu última copia de seguridad es del ${L.fechaCorta(uc)}.` : 'Aún no has hecho ninguna copia de seguridad.'} <a class="linkbtn" href="#/ajustes/copia">Hacer copia</a></div>`;
  }
  if (!S.inicial) {
    avisos += `<div class="note">Para que las bolsas de prolongación y extras cuadren, mete en Ajustes lo que ya llevabas acumulado este año. <a href="#/ajustes/saldos">Ir a Ajustes</a></div>`;
  }

  let hero;
  if (ab && ab.fecha === f) {
    // Recién fichado aún no hay ni un minuto: se mira qué será el primero
    const seg = d.segs.filter((s) => s.tramoId === ab.id).pop()
      || L.clasificarDia(d.ts, { objetivo: d.objetivo, laborable: d.laborable, ahora: ab.ini + 1, compDefecto: S.ajustes.compDefecto }).filter((s) => s.tramoId === ab.id).pop();
    const tipo = seg ? seg.tipo : ab.clase === 'comida' ? 'comida' : 'ordinaria';
    const [icono, estado] = { desplazamiento: [IC.viaje, 'De viaje'], comida: [IC.comida, 'Comiendo'] }[ab.clase] || [IC.trabajo, 'Trabajando'];
    let botones;
    if (ab.clase === 'desplazamiento') {
      botones = `<button class="btn primary span2" data-a="llegoCliente">${IC.llegar}Llego al caso</button>
        <button class="btn" data-a="terminar">${IC.casa}Llego a casa</button><button class="btn" data-a="comer">${IC.comida}Paro a comer</button>`;
    } else if (ab.clase === 'comida') {
      botones = `<button class="btn primary span2" data-a="volver">${IC.trabajo}Vuelvo al trabajo</button><button class="btn span2" data-a="terminar">${IC.fin}Termino la jornada</button>`;
    } else {
      botones = `<button class="btn primary span2" data-a="salgoCliente">${IC.viaje}Salgo del caso</button>
        <button class="btn" data-a="comer">${IC.comida}Paro a comer</button><button class="btn" data-a="cambioAviso">${IC.cambiar}Cambio de caso</button>
        <button class="btn span2" data-a="terminar">${IC.fin}Termino aquí (sin viaje)</button>`;
    }
    const i = infoAviso(ab.avisoId);
    // La tarjeta toma el color del tipo de hora que está contando ahora mismo
    hero = `<section class="hero activo t-${tipo}">
      <div class="hrow"><span class="estado">${icono}${estado}</span><span class="since">desde las ${L.fmtHora(ab.ini)}</span></div>
      <div class="hrow"><div class="timer">${L.fmtHM(L.ahoraMin() - ab.ini)}</div>${ab.clase !== 'comida' ? `<span class="cuenta">${esc(L.TIPO[tipo].label)}</span>` : ''}</div>
      ${ab.clase !== 'comida' ? `<div class="who">${i ? `<div class="since">${i.num ? `Caso <span class="num">${esc(i.num)}</span>` : 'Caso todavía sin número'}</div><div class="obra">${esc(i.texto)}</div>` : '<div class="obra">Sin caso</div>'}</div>` : ''}
      <div class="grid2">${botones}</div>
    </section>`;
  } else if (L.esDiaVacaciones(d.ts)) {
    hero = `<section class="hero activo t-vacaciones">
      <div class="hrow"><span class="estado">${IC.sol}Hoy estás de vacaciones</span></div>
      <div class="timer">${L.fmtHM(d.tot.jornada)}</div>
      <div class="grid2">
        <button class="btn" data-a="salirCasa">${IC.casa}Salgo de casa</button>
        <button class="btn" data-a="quitarVacaciones" data-f="${f}">Quitar vacaciones</button>
      </div>
    </section>`;
  } else {
    const estado = d.ts.length ? (d.tot.jornada >= d.objetivo ? 'Jornada terminada' : 'Sin tramo en curso') : d.festivo ? 'Hoy es festivo' : !d.laborable ? 'Fin de semana' : 'Sin empezar';
    hero = `<section class="hero">
      <div class="hrow"><span class="estado">${estado}</span>${d.ts.length ? '<span class="since">trabajado hoy</span>' : ''}</div>
      ${d.ts.length ? `<div class="timer">${L.fmtHM(d.tot.computable)}</div>` : ''}
      <div class="grid2">
        <button class="btn primary span2" data-a="salirCasa">${IC.casa}Salgo de casa</button>
        <button class="btn span2" data-a="empezar">${IC.trabajo}Empiezo a trabajar</button>
        <button class="btn" data-a="nuevoTramo" data-fecha="${f}">${IC.mas}Otras horas</button>
        <button class="btn" data-a="vacaciones" data-f="${f}">${IC.sol}Vacaciones</button>
      </div>
    </section>`;
  }

  const [hDia, cDia] = d.objetivo ? faltan(d.tot.jornada, d.objetivo, 'jornada') : ['Hoy no es laborable: lo que trabajes cuenta como extra', ''];
  const [hSem, cSem] = faltan(sem.jornada, sem.objetivo, 'semana');
  const [hMes, cMes] = faltan(mes.jornada, mes.objetivo, 'mes');
  const hProl = d.tot.prol >= L.PROL_MAX_DIA ? 'Máximo diario alcanzado: lo que siga se propone como extra' : d.tot.prol > 0 ? 'Pasadas las 2:00 se propone como extra' : '';
  const contadores = `<section class="card">
    ${meter('Jornada de hoy', d.tot.jornada, d.objetivo, hDia, cDia, '#1D5FB8')}
    ${d.laborable ? meter('Prolongación de hoy', d.tot.prol, L.PROL_MAX_DIA, hProl, d.tot.prol >= L.PROL_MAX_DIA ? 'bad' : '', '#B45309') : ''}
    ${meter('Extra de hoy', d.tot.extra, ESCALA_BARRA_EXTRA, '', '', '#B91C1C', false)}
  </section>
  <section class="card">
    ${tiraSemana(f)}
    ${meter(`Semana ${L.semanaISO(f)}`, sem.jornada, sem.objetivo, hSem, cSem)}
    ${meter(cap(L.mesLargo(f.slice(0, 7))), mes.jornada, mes.objetivo, hMes, cMes)}
  </section>`;

  const { sol, items } = itemsDia(d);
  const lista = items.length
    ? items.map(({ s, h }) => (h ? filaHueco(d, h, true)
      : `<a class="row tint t-${s.tipo}${sol.has(s.tramoId) ? ' solapa' : ''}" href="#/dia/${f}"><span class="time">${rango(s)}</span>${chip(s.tipo)}${sol.has(s.tramoId) ? `<span class="solapa-ic" aria-label="Se solapa">${IC_AVISO}</span>` : ''}<span class="dur">${L.fmtHM(s.fin - s.ini)}</span></a>`)).join('')
    : '<div class="empty">Aún no has fichado nada hoy.</div>';

  return `${top({
    kicker: `Semana ${L.semanaISO(f)} · ${L.esVerano(f) ? 'Horario de verano' : 'Horario de invierno'}${fs.has(f) ? ' · Festivo' : ''}`,
    titulo: L.fechaLarga(f),
    derecha: `${S.ajustes.coche.activo ? `<a class="iconbtn" href="#/coche" aria-label="Coche eléctrico">${IC.rayo}</a>` : ''}<a class="iconbtn" href="#/ajustes" aria-label="Ajustes">${IC.ajustes}</a>`,
  })}
  <main class="content">
    ${avisos}${hero}${contadores}
    <div class="sec-title"><h2>Tramos de hoy</h2><a class="linkbtn" href="#/dia/${f}">Revisar día</a></div>
    <div class="card flush">${lista}</div>
    <button class="btn dashed" data-a="nuevoTramo" data-fecha="${f}">+ Añadir tramo a mano</button>
  </main>`;
}

function vDia(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) f = hoy();
  const d = calcDia(f);
  const marcas = [d.festivo && 'Festivo', !d.laborable && !d.festivo && 'Fin de semana', d.verano && 'Horario de verano'].filter(Boolean).join(' · ');
  const warns = L.avisosDia(d.ts, d.segs, { laborable: d.laborable, verano: d.verano });
  const abiertoViejo = d.ts.find((t) => t.fin == null && f !== hoy());
  if (abiertoViejo) warns.unshift(`El tramo que empieza a las ${L.fmtHora(abiertoViejo.ini)} no tiene hora de fin.`);
  const { sol, items } = itemsDia(d);
  const segs = items.map(({ s, h }) => (h ? filaHueco(d, h) : `<div class="seg tint t-${s.tipo}${sol.has(s.tramoId) ? ' solapa' : ''}">
      <div class="l1"><span class="mono" style="font-size:14px;font-weight:500">${rango(s)}</span><span class="dur mono" style="margin-left:auto;font-size:13px;color:var(--muted)">${L.fmtHM(s.fin - s.ini)}</span>
        <button class="iconbtn" style="width:40px;height:40px" data-a="editTramo" data-id="${s.tramoId}" aria-label="Modificar tramo">${IC.lapiz}</button></div>
      <div class="l2"><button class="chip t-${s.tipo}" data-a="tipoSeg" data-id="${s.tramoId}" data-ini="${s.ini}" data-fin="${s.fin}">${esc(L.TIPO[s.tipo].label)}${IC.abajo}</button>
        <span class="small muted">${s.manual ? 'fijado por ti' : 'propuesto'}</span></div>
      ${L.llevaAviso(s.tipo) ? `<div class="aviso">${avisoHTML(s.avisoId)}</div>` : ''}
      ${s.comentario ? `<div class="small">${esc(s.comentario)}</div>` : ''}
      ${msgSolape(sol, s.tramoId)}
      ${s.tipo === 'extra' ? `<div class="segm small" role="group" aria-label="Compensación de la extra">${Object.keys(L.COMP).map((c) => `<button data-a="comp" data-id="${s.tramoId}" data-v="${c}" aria-pressed="${s.comp === c}">${L.COMP[c]}</button>`).join('')}</div>` : ''}
    </div>`)).join('');
  const sinFin = d.ts.filter((t) => t.fin == null && f !== hoy()).map((t) => `<div class="seg"><div class="l1"><span class="mono">${L.fmtHora(t.ini)}–?</span><button class="btn small" style="margin-left:auto" data-a="editTramo" data-id="${t.id}">Poner hora de fin</button></div></div>`).join('');
  const t = d.tot;
  const totalesHTML = `<section class="card tots">
      <div><div class="k">Jornada</div><div class="v txt-t t-ordinaria">${L.fmtHM(t.jornada)}</div><div class="h">de ${L.fmtHM(d.objetivo)}${t.porTipo.desplazamiento ? ` · ${L.fmtHM(t.porTipo.desplazamiento)} de viaje` : ''}</div></div>
      <div><div class="k">Prolongación</div><div class="v txt-t t-prolongacion">${L.fmtHM(t.prol)}</div><div class="h">máx. 2:00</div></div>
      <div><div class="k">Extra</div><div class="v txt-t t-extra">${L.fmtHM(t.extra)}</div></div>
      <div><div class="k">Total computable</div><div class="v">${L.fmtHM(t.computable)}</div><div class="h">Comida ${L.fmtHM(t.comida)} aparte</div></div>
    </section>`;
  return `${top({ kicker: `${f.slice(0, 4)} · ${marcas || 'Horario de invierno'}`, titulo: L.fechaLarga(f), atras: true })}
  <main class="content">
    ${navDia(f, '#/dia/')}
    ${d.ts.length ? totalesHTML : ''}
    ${warns.map((w) => `<div class="warn">${esc(w)}</div>`).join('')}
    <div class="card flush">${segs || sinFin ? segs + sinFin : '<div class="empty">No hay tramos este día.</div>'}</div>
    ${d.segs.length ? '<p class="small muted" style="margin:0;padding:0 4px">Toca el tipo de un tramo para cambiarlo, o el lápiz para cambiar horas, fecha o caso.</p>' : ''}
    <div class="grid2">
      <button class="btn dashed span2" data-a="nuevoTramo" data-fecha="${f}">+ Añadir tramo</button>
      ${d.ts.some((x) => x.tipo === 'vacaciones')
        ? `<button class="btn dashed" data-a="quitarVacaciones" data-f="${f}">Quitar vacaciones</button>`
        : `<button class="btn dashed" data-a="vacaciones" data-f="${f}">${IC.sol}Vacaciones</button>`}
      <button class="btn dashed" data-a="festivo" data-f="${f}">${d.festivo ? 'Quitar festivo' : 'Marcar festivo'}</button>
    </div>
    <section class="card" style="flex-direction:row;align-items:center;justify-content:space-between">
      <div><div class="small muted" style="font-weight:600">Jornada ordinaria de este día</div><div class="mono" style="font-size:20px;font-weight:600">${L.fmtHM(d.objetivo)}${d.objetivo !== d.base ? ` <span class="small muted">(normal ${L.fmtHM(d.base)})</span>` : ''}</div></div>
      <button class="btn small" data-a="objetivo" data-f="${f}">Cambiar</button>
    </section>
    <label class="field">Comentario del día<textarea data-campo="comentarioDia" data-f="${f}" rows="2" placeholder="Opcional">${esc(S.dias[f]?.comentario || '')}</textarea></label>
    <a class="btn" href="#/gastos/${f}">Gastos de este día</a>
  </main>`;
}

function avisosParaGastos(f) {
  const ids = [];
  const add = (id) => { if (id && !ids.includes(id)) ids.push(id); };
  tramosDe(f).sort((a, b) => a.ini - b.ini).forEach((t) => add(t.avisoId));
  S.gastos.filter((g) => g.fecha === f).forEach((g) => add(g.avisoId));
  Object.keys(S.dietas).filter((k) => k.startsWith(f + '|')).forEach((k) => add(k.slice(11)));
  (S.dias[f]?.avisosGasto || []).forEach(add);
  return ids;
}
function valorGasto(g) {
  return g.cat === 'Kilómetros' ? `${numES(g.km || 0)} km` : g.importe != null ? euros(g.importe) : '—';
}

function vGastos(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) f = hoy();
  const ids = avisosParaGastos(f);
  const gastos = S.gastos.filter((g) => g.fecha === f);
  const km = gastos.filter((g) => g.cat === 'Kilómetros').reduce((s, g) => s + (g.km || 0), 0);
  const tarjetas = ids.map((id) => {
    const i = infoAviso(id);
    const v = S.dietas[`${f}|${id}`] || {};
    const gs = gastos.filter((g) => g.avisoId === id);
    return `<section class="card">
      <div style="display:flex;gap:8px;align-items:flex-start"><div class="grow" style="flex:1"><div style="font-weight:600">${i?.num ? `<span class="mono">${esc(i.num)}</span>` : SIN_NUM}</div><div class="small muted">${esc(i?.texto || '')}</div></div>${i && !i.num ? `<button class="btn small" data-a="editarAviso" data-id="${id}">Completar</button>` : ''}</div>
      <div class="label-up">Dietas</div>
      <div class="grid2">${L.DIETAS.map((dt) => `<button class="toggle" data-a="dieta" data-f="${f}" data-aviso="${id}" data-d="${dt.id}" aria-pressed="${!!v[dt.id]}">${dt.label}</button>`).join('')}</div>
      <div class="label-up">Gastos</div>
      ${gs.map((g) => `<button class="row" style="width:100%;background:none;border:none;border-top:1px solid var(--line-soft);padding:8px 0;text-align:left" data-a="editGasto" data-id="${g.id}">
        ${g.fotos?.length ? `<img class="minithumb" data-foto="${g.fotos[0]}" alt="Ticket">` : ''}
        <div class="grow"><div class="t1">${esc(g.cat)}</div><div class="t2">${esc(g.detalle || '')}${g.fotos?.length ? ` · ${g.fotos.length} foto${g.fotos.length > 1 ? 's' : ''}` : ''}</div></div>
        <span class="mono" style="font-weight:600">${valorGasto(g)}</span></button>`).join('') || '<span class="small muted">Sin gastos</span>'}
      <button class="btn dashed small" data-a="nuevoGasto" data-f="${f}" data-aviso="${id}">+ Añadir gasto${IC.camara}</button>
    </section>`;
  }).join('');
  return `${top({ kicker: 'Gastos', titulo: L.fechaLarga(f) })}
  <main class="content">
    ${navDia(f, '#/gastos/')}
    <div class="sec-title"><span class="small muted">Km del día: <b class="mono">${numES(km)} km</b></span>${f !== hoy() ? `<a class="linkbtn" href="#/gastos/${hoy()}">Ir a hoy</a>` : ''}</div>
    ${tarjetas || '<div class="card"><p class="muted">Este día no tiene casos. Elige uno para apuntar dietas o gastos.</p></div>'}
    <button class="btn dashed" data-a="avisoGastos" data-f="${f}">+ Añadir otro caso a este día</button>
    <a class="btn" href="#/dia/${f}">Ver horas de este día</a>
  </main>`;
}

const R = { modo: 'semana', ref: null, vista: 'dia' };
function periodo() {
  const ref = R.ref || hoy();
  if (R.modo === 'semana') {
    const fechas = L.diasSemana(ref);
    const anio = fechas[3].slice(0, 4); // el año al que pertenece la semana (para el nombre del archivo)
    const [a0, a6] = [fechas[0].slice(0, 4), fechas[6].slice(0, 4)];
    return { fechas, titulo: `Semana ${L.semanaISO(ref)}`, sub: `${L.fechaCorta(fechas[0])}${a0 !== a6 ? ' ' + a0 : ''} – ${L.fechaCorta(fechas[6])} ${a6}`, archivo: `semana-${L.semanaISO(ref)}-${anio}` };
  }
  const mes = ref.slice(0, 7);
  return { fechas: L.diasMes(ref), titulo: L.nombreMes(mes), sub: '', archivo: `${L.mesLargo(mes)}-${mes.slice(0, 4)}` };
}
function gastosPeriodo(fechas) {
  const set = new Set(fechas);
  const porAviso = new Map();
  const entrada = (id) => {
    if (!porAviso.has(id)) porAviso.set(id, new Map());
    return porAviso.get(id);
  };
  const delDia = (id, f) => {
    const m = entrada(id);
    if (!m.has(f)) m.set(f, { dietas: [], gastos: [] });
    return m.get(f);
  };
  for (const [k, v] of Object.entries(S.dietas)) {
    const f = k.slice(0, 10), id = k.slice(11);
    if (!set.has(f)) continue;
    delDia(id, f).dietas = L.DIETAS.filter((d) => v[d.id]).map((d) => d.label);
  }
  for (const g of S.gastos) if (set.has(g.fecha)) delDia(g.avisoId, g.fecha).gastos.push(g);
  return porAviso;
}

const CHEV = IC.sig.replace('<svg', '<svg width="16" height="16"');
function pillsGasto(x) {
  const out = x.dietas.map((dl) => `<span class="pill-s">Dieta ${esc(dl.toLowerCase())}</span>`);
  for (const g of x.gastos) {
    out.push(`<span class="pill-s">${esc(g.cat)} <b class="mono">${valorGasto(g)}</b>${g.fotos?.length ? ` · ${g.fotos.length} ticket${g.fotos.length > 1 ? 's' : ''}` : ''}</span>`);
  }
  return out.join('');
}
/** Bloque de gastos de un día (todos los avisos, o solo uno). */
function bloqueGastos(f, soloAviso) {
  const gp = gastosPeriodo([f]);
  const partes = [];
  for (const [id, porDia] of gp) {
    if (soloAviso !== undefined && id !== soloAviso) continue;
    const x = porDia.get(f);
    if (!x || (!x.dietas.length && !x.gastos.length)) continue;
    partes.push(`${soloAviso === undefined ? `<div class="gav">${avisoHTML(id)}</div>` : ''}<div class="pills">${pillsGasto(x)}</div>`);
  }
  if (!partes.length) return '';
  return `<a class="gblock" href="#/gastos/${f}"><div class="label-up">Gastos</div>${partes.join('')}</a>`;
}
const cabeceraCols = (c2 = 'Tipo · caso', acum = true) => `<div class="rrow rhead${acum ? '' : ' sin-acum'}"><span>Horario</span><span>${c2}</span><span class="r">Horas</span>${acum ? '<span class="r">Acum.</span>' : ''}</div>`;

function vResumen() {
  const p = periodo();
  const r = resumen(p.fechas);
  const [hJ, cJ] = faltan(r.jornada, r.objetivo, R.modo === 'semana' ? 'semana' : 'mes');
  const fs = fset();
  const segsDe = (f) => calcDia(f).segs.filter((s) => !s.abierto || f === hoy());
  const tieneGastos = (f) => S.gastos.some((g) => g.fecha === f) || Object.keys(S.dietas).some((k) => k.startsWith(f + '|'));
  let lista = '';

  if (R.vista === 'dia') {
    lista = p.fechas.map((f) => {
      const d = calcDia(f);
      const conGastos = tieneGastos(f);
      if (!d.segs.length && !conGastos && (L.diaSemana(f) >= 6 || f > hoy()) && !fs.has(f)) return '';
      const { sol, items } = itemsDia(d);
      let acum = 0;
      const filas = items.map(({ s, h }) => {
        if (h) {
          return `<a class="rrow hueco-r" href="#/dia/${f}"><span class="mono">${L.fmtHora(h.ini)}–${L.fmtHora(h.fin)}</span><span>Hueco sin fichar</span><span class="mono r">${L.fmtHM(h.fin - h.ini)}</span><span></span></a>`;
        }
        const m = s.fin - s.ini;
        if (s.tipo !== 'comida') acum += m;
        return `<a class="rrow tint t-${s.tipo}${sol.has(s.tramoId) ? ' solapa' : ''}" href="#/dia/${f}">
          <span class="mono">${rango(s)}</span>
          <span>${chip(s.tipo, s.tipo === 'extra' ? ` · ${L.COMP[s.comp].toLowerCase()}` : '')}${sol.has(s.tramoId) ? `<span class="solapa-ic" aria-label="Se solapa">${IC_AVISO}</span>` : ''}</span>
          <span class="mono r">${L.fmtHM(m)}</span>
          <span class="mono r acum${s.tipo === 'comida' ? ' muted' : ''}">${L.fmtHM(acum)}</span>
          ${L.llevaAviso(s.tipo) ? `<span class="sub">${avisoHTML(s.avisoId)}</span>` : ''}
        </a>`;
      }).join('');
      const detalle = L.esDiaVacaciones(d.ts) ? 'Vacaciones' : d.segs.length
        ? [`Jornada ${L.fmtHM(d.tot.jornada)}`, d.tot.prol && `Prol. ${L.fmtHM(d.tot.prol)}`, d.tot.extra && `Extra ${L.fmtHM(d.tot.extra)}`].filter(Boolean).join(' · ')
        : fs.has(f) ? 'Festivo' : 'Sin horas';
      return `<section class="card flush daycard">
        <a class="dayband${d.segs.length || conGastos ? '' : ' vacio'}" href="#/dia/${f}">
          <span class="grow"><b>${L.fechaLarga(f)}</b><span class="dsub">${detalle}${fs.has(f) && d.segs.length ? ' · Festivo' : ''}</span></span>
          <span class="mono dtot">${d.segs.length ? L.fmtHM(d.tot.computable) : ''}</span>${CHEV}
        </a>
        ${filas ? cabeceraCols() + filas : ''}
        ${bloqueGastos(f)}
      </section>`;
    }).join('');
  } else if (R.vista === 'aviso') {
    const grupos = new Map();
    const add = (k) => { if (!grupos.has(k)) grupos.set(k, []); return grupos.get(k); };
    for (const f of p.fechas) for (const s of segsDe(f)) {
      if (!L.llevaAviso(s.tipo)) continue;
      add(s.avisoId || '').push({ f, s });
    }
    for (const id of gastosPeriodo(p.fechas).keys()) add(id || '');
    lista = [...grupos.entries()].map(([id, xs]) => {
      const tot = {};
      xs.forEach(({ s }) => { tot[s.tipo] = (tot[s.tipo] || 0) + s.fin - s.ini; });
      const dias = [...new Set([...xs.map((x) => x.f), ...p.fechas.filter((f) => S.gastos.some((g) => g.fecha === f && g.avisoId === id) || S.dietas[`${f}|${id}`])])].sort();
      const cuerpo = dias.map((f) => {
        const filas = xs.filter((x) => x.f === f).map(({ s }) => `<a class="rrow sin-acum tint t-${s.tipo}" href="#/dia/${f}"><span class="mono">${rango(s)}</span><span>${chip(s.tipo, s.tipo === 'extra' ? ` · ${L.COMP[s.comp].toLowerCase()}` : '')}</span><span class="mono r">${L.fmtHM(s.fin - s.ini)}</span></a>`).join('');
        return `<div class="subband">${L.fechaLarga(f)}</div>${filas}${bloqueGastos(f, id)}`;
      }).join('');
      return `<section class="card flush daycard">
        <div class="dayband"><span class="grow"><b>${id ? avisoHTML(id) : 'Sin caso'}</b></span>${id && !avisoPorId(id)?.numero ? `<button class="btn small" data-a="editarAviso" data-id="${id}">Completar</button>` : ''}</div>
        ${Object.keys(tot).length ? `<div class="pills" style="padding:8px 14px">${Object.entries(tot).map(([t, m]) => chip(t, ` ${L.fmtHM(m)}`)).join('')}</div>` : ''}
        ${cuerpo}
      </section>`;
    }).join('');
  } else {
    lista = L.TIPOS.filter((t) => r.porTipo[t.id] > 0).map((t) => {
      const xs = [];
      for (const f of p.fechas) for (const s of segsDe(f)) if (s.tipo === t.id) xs.push({ f, s });
      return `<section class="card flush daycard">
        <div class="dayband t-${t.id} tipoband"><span class="grow"><b>${esc(t.label)}</b></span><span class="mono dtot">${L.fmtHM(r.porTipo[t.id])}</span></div>
        ${xs.map(({ f, s }) => `<a class="rrow sin-acum tint t-${t.id}" href="#/dia/${f}"><span class="mono">${L.fechaCorta(f)}</span><span class="mono">${rango(s)}</span><span class="mono r">${L.fmtHM(s.fin - s.ini)}</span>${L.llevaAviso(t.id) ? `<span class="sub">${avisoHTML(s.avisoId)}</span>` : ''}</a>`).join('')}
      </section>`;
    }).join('');
    const gastosDias = p.fechas.map((f) => {
      const b = bloqueGastos(f);
      return b ? `<div class="subband">${L.fechaLarga(f)}</div>${b}` : '';
    }).join('');
    if (gastosDias) lista += `<section class="card flush daycard"><div class="dayband"><b>Gastos</b></div>${gastosDias}</section>`;
  }

  const cuentaDietas = Object.fromEntries(L.DIETAS.map((d) => [d.label, 0]));
  let totKm = 0;
  for (const [, porDia] of gastosPeriodo(p.fechas)) {
    for (const [, x] of porDia) {
      x.dietas.forEach((dl) => { cuentaDietas[dl]++; });
      x.gastos.forEach((g) => { if (g.cat === 'Kilómetros') totKm += g.km || 0; });
    }
  }
  const resumenGastos = [...Object.entries(cuentaDietas).filter(([, n]) => n).map(([l, n]) => `${l}: ${n}`), totKm ? `${numES(totKm)} km` : ''].filter(Boolean).join(' · ');

  return `${top({ titulo: 'Resumen' })}
  <main class="content">
    <div class="segm">${['semana', 'mes'].map((m) => `<button data-a="resModo" data-v="${m}" aria-pressed="${R.modo === m}">${m === 'semana' ? 'Semana' : 'Mes'}</button>`).join('')}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <button class="iconbtn" data-a="resMover" data-v="-1" aria-label="Anterior">${IC.atras}</button>
      <button class="linkbtn" data-a="resHoy" style="flex-direction:column;color:var(--ink)"><b style="font-size:16px">${p.titulo}</b>${p.sub ? `<span class="small muted">${p.sub}</span>` : ''}</button>
      <button class="iconbtn" data-a="resMover" data-v="1" aria-label="Siguiente">${IC.sig}</button>
    </div>
    <section class="card">
      ${meter(R.modo === 'semana' ? 'Jornada de la semana' : 'Jornada del mes', r.jornada, r.objetivo, hJ + (r.festivos ? ` · ${r.festivos} festivo${r.festivos > 1 ? 's' : ''} descontado${r.festivos > 1 ? 's' : ''}` : ''), cJ, cJ ? 'var(--ok)' : '#1D5FB8')}
      <div class="stats3">
        <div><div class="k">Prolongación</div><div class="v txt-t t-prolongacion">${L.fmtHM(r.prol, true)}</div></div>
        <div><div class="k">Libranza prol.</div><div class="v">${L.fmtHM(-r.porTipo.libranza_prol)}</div></div>
        <div><div class="k">Extra</div><div class="v txt-t t-extra">${L.fmtHM(r.extra)}</div></div>
      </div>
      ${resumenGastos ? `<div class="small muted" style="border-top:1px solid var(--line-soft);padding-top:8px">Gastos: ${resumenGastos}</div>` : ''}
    </section>
    <div class="pills"><span class="small muted">Ver por</span>${[['dia', 'Día'], ['aviso', 'Caso'], ['tipo', 'Tipo de hora']].map(([v, l]) => `<button class="pill" data-a="resVista" data-v="${v}" aria-pressed="${R.vista === v}">${l}</button>`).join('')}</div>
    ${lista || '<div class="card"><p class="muted">No hay horas ni gastos en este periodo.</p></div>'}
    <div class="label-up" style="padding:0 4px">Descargar ${R.modo === 'semana' ? 'esta semana' : 'este mes'}</div>
    <div class="grid3">
      <button class="btn" data-a="exportExcel">Excel</button>
      <button class="btn" data-a="exportPDF">PDF</button>
      <button class="btn" data-a="exportTickets">Tickets</button>
    </div>
  </main>`;
}

function vBolsas() {
  const { prol, ext, movimientos } = libros();
  const f = hoy();
  const lotes = prol.lotes.map((l) => `<div class="row" style="padding:8px 0">
      <div class="grow"><div class="t1">Generadas en ${L.mesLargo(l.mes)}</div><div class="t2" style="${l.diasRestantes <= 15 ? 'color:var(--danger);font-weight:700' : ''}">Librar antes del ${L.fechaCorta(l.caduca)} · quedan ${l.diasRestantes} día${l.diasRestantes === 1 ? '' : 's'}</div></div>
      <span class="mono" style="font-weight:600">${L.fmtHM(l.min)}</span></div>`).join('');
  const cad = prol.caducadas.filter((c) => c.caduca.slice(0, 4) === f.slice(0, 4));
  const movs = movimientos.map((m) => `<div class="row" style="padding:8px 0"><div class="grow"><div class="t1">${m.concepto}</div><div class="t2">${L.fechaCorta(m.fecha)}</div></div><span class="mono" style="font-weight:600;color:${m.min > 0 ? 'var(--c)' : 'var(--ok)'}" class="t-prolongacion">${L.fmtHM(m.min, true)}</span></div>`).join('');
  const sobre = (v, max) => (v > max ? 'bad' : '');
  return `${top({ kicker: `Año ${f.slice(0, 4)} · a ${L.fechaCorta(f)}`, titulo: 'Bolsas de horas' })}
  <main class="content">
    ${!S.inicial ? '<div class="warn">Aún no has metido los saldos con los que empezaste. <a href="#/ajustes/saldos">Ir a Ajustes</a></div>' : ''}
    <section class="card t-prolongacion">
      <h2 class="txt-t">Prolongación</h2>
      <div class="bigline"><span class="big">${L.fmtHM(prol.saldo, true)}</span><span class="small muted">saldo para librar${prol.deuda ? ' (has librado por adelantado)' : ''}</span></div>
      ${meter('Saldo neto del año', prol.netoAnual, L.PROL_MAX_ANIO, prol.netoAnual > L.PROL_MAX_ANIO ? 'Superas el límite anual de 85 h' : '', sobre(prol.netoAnual, L.PROL_MAX_ANIO), '#B45309')}
      ${meter(`Saldo neto de ${L.mesLargo(f.slice(0, 7))}`, prol.netoMes, L.PROL_MAX_MES, prol.netoMes > L.PROL_MAX_MES ? 'Superas el límite mensual de 32 h' : '', sobre(prol.netoMes, L.PROL_MAX_MES), '#B45309')}
      ${lotes ? `<div class="label-up" style="margin-top:4px">Cuándo caducan (se gastan primero las más antiguas)</div><div>${lotes}</div>` : ''}
      ${cad.length ? `<div class="note">Pasaron a extra este año (lo cambia la empresa): ${cad.map((c) => `${L.mesLargo(c.mes)} ${L.fmtHM(c.min)}`).join(', ')}.</div>` : ''}
      ${movs ? `<div class="label-up">Últimos movimientos</div><div>${movs}</div>` : ''}
      <div class="note">Las libranzas se restan solas: cuando metes en un día un tramo de tipo <b>Libranza prolongación</b>, esas horas salen de la bolsa.</div>
    </section>
    <section class="card t-extra">
      <h2 class="txt-t">Horas extra</h2>
      ${meter('Extras hechas en el año (límite legal)', ext.hechasAnio, L.EXTRA_MAX_ANIO, ext.hechasAnio > L.EXTRA_MAX_ANIO ? 'Superas el límite de 80 h' : '', sobre(ext.hechasAnio, L.EXTRA_MAX_ANIO), '#A3195B')}
      <div>
        <div class="row" style="padding:8px 0"><div class="grow"><div class="t1">Extra (cobro)</div><div class="t2">Se pagan según tabla · no suman a la bolsa</div></div><span class="mono" style="font-weight:600">${L.fmtHM(ext.porComp.cobro)}</span></div>
        <div class="row" style="padding:8px 0"><div class="grow"><div class="t1">Canje parcial</div><div class="t2">+0:30 por hora a la bolsa y compensación</div></div><span class="mono" style="font-weight:600">${L.fmtHM(ext.porComp.parcial)}</span></div>
        <div class="row" style="padding:8px 0"><div class="grow"><div class="t1">Canje total</div><div class="t2">+1:45 por hora a la bolsa</div></div><span class="mono" style="font-weight:600">${L.fmtHM(ext.porComp.total)}</span></div>
      </div>
      <div class="note" style="display:flex;justify-content:space-between;align-items:center;color:var(--ink)">
        <div><div style="font-weight:700;font-size:14px">Bolsa de horas extra</div><div class="small muted">${S.inicial?.bolsaExtra ? `Partida ${L.fmtHM(S.inicial.bolsaExtra)} · ` : ''}generadas ${L.fmtHM(ext.generadas)} · libradas ${L.fmtHM(ext.libradas)}</div></div>
        <span class="mono" style="font-size:22px;font-weight:600">${L.fmtHM(ext.bolsa)}</span>
      </div>
      <div class="note">Cuando metes en un día un tramo de <b>Libranza extra</b> (p. ej. 16:30–17:30), esa hora sale de la bolsa y cuenta para cumplir la semana.</div>
    </section>
  </main>`;
}

function mesesSaldo(fecha) {
  const [y, m] = (fecha || hoy()).split('-').map(Number);
  return [2, 1, 0].map((k) => L.fmtFecha(new Date(y, m - 1 - k, 1)).slice(0, 7));
}
/** Apartados de Ajustes: plegados, con su estado a la vista. AJ guarda los que están abiertos. */
const AJ = new Set();
const apartado = (id, titulo, estado, html) => `<details class="card ajuste" data-aj="${id}" ${AJ.has(id) ? 'open' : ''}>
      <summary><span class="grow"><b>${titulo}</b><span class="t2">${esc(estado)}</span></span>${IC.abajo}</summary>
      <div class="cuerpo">${html}</div>
    </details>`;
function vAjustes() {
  const ini = S.inicial || {};
  const meses = mesesSaldo(ini.fecha);
  const lote = (mes) => (ini.prolLotes || []).find((l) => l.mes === mes)?.min;
  const hm = (v) => (v == null ? '' : L.fmtHM(v).replace('−', '-'));
  const festivos = S.festivos.filter((f) => f >= `${Number(hoy().slice(0, 4)) - 1}-01-01`);
  const proximo = S.festivos.find((f) => f >= hoy());
  const rs = S.ajustes.recordatorios;
  const uc = S.ajustes.ultimaCopia;
  const cocheActivo = S.ajustes.coche.activo;
  const recTxt = L.RECORDATORIOS.filter((r) => rs[r.id].on).map((r) => `${{ comida: 'Comida', desplazamiento: 'Viaje', trabajo: 'Trabajo' }[r.id]} ${L.fmtHM(rs[r.id].min)}`).join(' · ');
  return `${top({ titulo: 'Ajustes', atras: true })}
  <main class="content">
    ${apartado('copia', 'Copia de seguridad', uc ? `Última: ${L.fechaLarga(uc)}` : 'Todavía no has hecho ninguna', `
      <p class="small muted">Los datos y las fotos solo están en este móvil. Descarga una copia de vez en cuando: el archivo queda en Descargas y desde ahí puedes subirlo a Drive o enviártelo por correo.</p>
      <p class="small">Última copia: <b>${S.ajustes.ultimaCopia ? L.fechaLarga(S.ajustes.ultimaCopia, true) : 'nunca'}</b></p>
      <button class="btn primary" data-a="copiaDescargar">Descargar copia</button>
      <label class="btn filebtn">Restaurar desde una copia<input type="file" accept="application/json,.json" data-campo="restaurar"></label>`)}
    ${apartado('festivos', 'Festivos', proximo ? `Próximo: ${L.fechaLarga(proximo)}` : 'No hay ninguno marcado por delante', `
      <p class="small muted">Un festivo no suma horas a la semana: una semana de invierno con un festivo pasa de 42:30 a 34:00. También puedes marcarlo desde el propio día.</p>
      <div>${festivos.map((f) => `<div class="row" style="padding:6px 0"><div class="grow"><div class="t1">${L.fechaLarga(f, true)}</div></div><button class="iconbtn plain" data-a="delFestivo" data-f="${f}" aria-label="Quitar festivo">${IC.x}</button></div>`).join('') || '<span class="small muted">No has marcado ningún festivo.</span>'}</div>
      <div style="display:flex;gap:8px"><input class="input" type="date" id="nuevoFestivo" aria-label="Fecha del festivo" style="flex:1"><button class="btn" data-a="addFestivo">Añadir</button></div>`)}
    ${apartado('recordatorios', 'Recordatorios', recTxt || 'Apagados', `
      <p class="small muted">Si un tramo sigue abierto más de este tiempo, sale un aviso arriba en Hoy (lo cierras con la X). Solo se ve con la app abierta: el móvil no puede avisarte con la app cerrada.</p>
      ${L.RECORDATORIOS.map((r) => {
        const c = S.ajustes.recordatorios[r.id];
        return `<div class="recrow"><div class="grow"><div class="t1">${esc(r.label)}</div><div class="small muted">abierto más de</div></div>
        <input class="input mono" data-campo="recMin" data-k="${r.id}" value="${L.fmtHM(c.min)}" aria-label="${esc(r.label)}: tiempo" autocomplete="off">
        <button class="toggle" data-a="recOn" data-k="${r.id}" aria-pressed="${c.on}">${c.on ? 'Activado' : 'Apagado'}</button></div>`;
      }).join('')}`)}
    ${apartado('extra', 'Compensación de las horas extra', `Se propone: ${L.COMP[S.ajustes.compDefecto].toLowerCase()}`, `
      <p class="small muted">Compensación que se propone al fichar (luego puedes cambiarla en cada día).</p>
      <div class="segm small">${Object.keys(L.COMP).map((c) => `<button data-a="compDef" data-v="${c}" aria-pressed="${S.ajustes.compDefecto === c}">${L.COMP[c]}</button>`).join('')}</div>`)}
    ${apartado('coche', 'Coche eléctrico', cocheActivo ? 'Activado' : 'Apagado', `
      <p class="small muted">Apunta las cargas y lo que marca el cuentakilómetros para saber lo que te cuesta cada km según dónde cargas. Los km de trabajo salen de los gastos de Kilómetros de tus casos. Si lo apagas no se borra nada.</p>
      <button class="btn${S.ajustes.coche.activo ? '' : ' primary'}" data-a="cocheActivar">${S.ajustes.coche.activo ? 'Apagar el coche eléctrico' : 'Activar el coche eléctrico'}</button>
      ${S.ajustes.coche.activo ? `<label class="field"><span>Precio del kWh en casa <span class="opc">(opcional)</span></span><input class="mono" data-campo="precioCasa" inputmode="decimal" value="${numIn(S.ajustes.coche.precioCasa)}" placeholder="0,00" autocomplete="off"><span class="help">En €/kWh. Si lo pones, el coste de las cargas en casa se calcula solo con los kWh (lo puedes cambiar en cada carga).</span></label>
      <label class="field"><span>Lo que te paga la empresa por km <span class="opc">(opcional)</span></span><input class="mono" data-campo="pagoKm" inputmode="decimal" value="${numIn(S.ajustes.coche.pagoKm)}" placeholder="0,00" autocomplete="off"><span class="help">En €/km. Para compararlo con lo que te cuesta.</span></label>` : ''}`)}
    ${apartado('saldos', 'Saldos de partida', ini.fecha ? `A fecha de ${L.fechaLarga(ini.fecha, true).toLowerCase()}` : 'Sin poner', `
      <p class="small muted">Lo que ya llevabas acumulado este año antes de empezar con la app. Cópialo del sistema una sola vez, a fecha del último día antes de empezar a usarla (mejor un fin de mes). Formato h:mm; puede ser negativo.</p>
      <label class="field">A fecha de<input type="date" id="sFecha" value="${ini.fecha || ''}"></label>
      <div class="label-up txt-t t-prolongacion">Prolongación pendiente de librar, por mes en que se generó</div>
      <div class="grid3">${meses.map((m, i) => `<label class="field"><span data-mes="${i}">${cap(L.mesLargo(m))}</span><input class="mono" id="sLote${i}" inputmode="text" value="${hm(lote(m))}" placeholder="0:00"></label>`).join('')}</div>
      <label class="field">Saldo neto de prolongación del año<input class="mono" id="sNeto" value="${hm(ini.prolNetoAnual)}" placeholder="0:00"><span class="help">Trabajadas menos libradas en el año (para el límite de 85 h)</span></label>
      <div class="label-up txt-t t-extra">Horas extra hechas este año</div>
      <div class="grid3">
        <label class="field">Cobro<input class="mono" id="sCobro" value="${hm(ini.extrasCobro)}" placeholder="0:00"></label>
        <label class="field">Canje parcial<input class="mono" id="sParcial" value="${hm(ini.extrasParcial)}" placeholder="0:00"></label>
        <label class="field">Canje total<input class="mono" id="sTotal" value="${hm(ini.extrasTotal)}" placeholder="0:00"></label>
      </div>
      <label class="field">Bolsa de horas extra disponible<input class="mono" id="sBolsa" value="${hm(ini.bolsaExtra)}" placeholder="0:00"></label>
      <p class="field"><span class="err" id="sErr"></span></p>
      <button class="btn primary" data-a="guardarSaldos">Guardar saldos</button>`)}
    ${apartado('cero', 'Empezar de cero', 'Borrar todo lo apuntado', `
      <p class="small muted">Borra las horas, los gastos con sus fotos, las dietas, los casos, los festivos y los saldos. Antes de borrar te deja elegir si quieres conservar algo y descarga una copia.</p>
      <button class="btn danger" data-a="deCero">Empezar de cero…</button>`)}
    <p class="small muted" style="text-align:center">Control horario · versión ${VERSION}</p>
  </main>`;
}

/**
 * Borrar todo lo apuntado. Por defecto no se conserva nada; se puede marcar qué se queda (casos y obras,
 * lo que hay en las bolsas, festivos por venir, cargas del coche). Los ajustes no se tocan.
 */
async function empezarDeCero() {
  const h = hoy();
  const { prol, ext } = libros();
  const nFotos = (await DB.fotoClaves()).length;
  const nDietas = Object.values(S.dietas).reduce((s, v) => s + L.DIETAS.filter((d) => v[d.id]).length, 0);
  const porVenir = S.festivos.filter((f) => f >= h);
  const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`;
  const cuentas = [[S.tramos.length, 'tramo de horas', 'tramos de horas'], [S.gastos.length, 'gasto', 'gastos'], [nDietas, 'dieta', 'dietas'], [nFotos, 'foto', 'fotos'], [S.cargas.length, 'carga del coche', 'cargas del coche']]
    .filter(([x]) => x).map((x) => n(...x));
  const conservar = [
    S.avisos.length + S.obras.length && ['casos', 'Mis casos y obras', `${n(S.avisos.length, 'caso', 'casos')} y ${n(S.obras.length, 'obra', 'obras')}`],
    (prol.saldo || ext.bolsa) && ['bolsas', 'Lo que me queda en las bolsas', `Prolongación ${L.fmtHM(prol.saldo)}${prol.lotes.length ? ` (lo primero caduca el ${L.fechaCorta(prol.lotes[0].caduca)})` : ''} · extra ${L.fmtHM(ext.bolsa)}`],
    porVenir.length && ['festivos', 'Los festivos que vienen', porVenir.slice(0, 4).map((f) => L.fechaCorta(f)).join(', ') + (porVenir.length > 4 ? '…' : '')],
    S.cargas.length && ['cargas', 'Las cargas del coche', n(S.cargas.length, 'carga', 'cargas')],
  ].filter(Boolean);
  const casilla = (k, l, d, on = false) => `<label class="casilla"><input type="checkbox" data-s="k-${k}" ${on ? 'checked' : ''}><span><b>${l}</b><span class="t2">${d}</span></span></label>`;
  const panel = mostrarSheet(`${cabeceraSheet('Empezar de cero')}
    <p style="margin:0">Se borra todo lo que tienes apuntado: ${cuentas.length ? cuentas.join(', ') + ', ' : ''}los casos, los festivos y los saldos.</p>
    ${conservar.length ? `<div class="label-up">Marca lo que quieras conservar</div><div class="casillas">${conservar.map(([k, l, d]) => casilla(k, l, d)).join('')}</div>` : ''}
    <p class="small muted" style="margin:0">Tus ajustes (recordatorios, compensación y precios del coche) se quedan como están.</p>
    <div class="casillas">${casilla('copia', 'Descargar antes una copia', 'Con ella puedes recuperarlo todo si te arrepientes', true)}</div>`, null,
  '<button class="btn" data-s="cancelar">Cancelar</button><button class="btn danger" data-s="borrar">Borrar todo</button>');
  const q = (s) => panel.querySelector(`[data-s="${s}"]`);
  const marcado = (k) => !!q('k-' + k)?.checked;
  let confirmado = false;
  const pedirOtraVez = () => { confirmado = false; q('err').textContent = ''; q('borrar').textContent = 'Borrar todo'; };
  panel.addEventListener('change', pedirOtraVez);
  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]');
    if (!b || b.tagName === 'INPUT') return;
    if (b.dataset.s === 'x' || b.dataset.s === 'cancelar') return cancelarSheet();
    if (b.dataset.s !== 'borrar' || b.disabled) return;
    if (!confirmado) {
      confirmado = true;
      q('borrar').textContent = 'Sí, borrar';
      q('err').textContent = marcado('copia') ? 'Se descargará la copia y se borrará. Pulsa otra vez para confirmarlo.' : 'Sin copia no se podrá recuperar. Pulsa otra vez para confirmarlo.';
      return;
    }
    b.disabled = true;
    if (marcado('copia')) {
      try { await hacerCopia(); } catch (err) {
        b.disabled = false;
        pedirOtraVez();
        q('err').textContent = `No se ha borrado nada: la copia ha fallado (${err.message}).`;
        return;
      }
    }
    const nuevo = estadoVacio();
    nuevo.ajustes = { ...S.ajustes, recCerrados: [], usoAvisos: marcado('casos') ? S.ajustes.usoAvisos : {} };
    if (marcado('casos')) { nuevo.avisos = S.avisos; nuevo.obras = S.obras; }
    if (marcado('festivos')) nuevo.festivos = porVenir;
    if (marcado('cargas')) nuevo.cargas = S.cargas;
    nuevo.inicial = L.saldosDeArranque(h, marcado('bolsas') ? { prol, ext } : null);
    S = nuevo;
    completarEstado();
    await guardar();
    await DB.fotosVaciar();
    urls.clear();
    Object.assign(R, { modo: 'semana', ref: null, vista: 'dia' });
    Object.assign(CO, { modo: 'mes', ref: null });
    Object.assign(CS, { filtro: 'activos', q: '' });
    await cerrarSheet();
    ir('#/hoy', { pestana: true });
    toast('Listo: empiezas de cero');
  });
}

function guardarSaldos() {
  const err = (m) => { document.getElementById('sErr').textContent = m; };
  const fecha = document.getElementById('sFecha').value;
  if (!fecha) return err('Pon la fecha de los saldos.');
  const leerHM = (id) => {
    const v = L.parseDuracion(document.getElementById(id).value);
    if (v == null) throw new Error('Revisa los valores: usa el formato h:mm (por ejemplo 6:10).');
    return v;
  };
  try {
    const meses = mesesSaldo(fecha);
    S.inicial = {
      fecha,
      prolLotes: meses.map((mes, i) => ({ mes, min: leerHM('sLote' + i) })).filter((l) => l.min !== 0),
      prolNetoAnual: leerHM('sNeto'),
      extrasCobro: leerHM('sCobro'), extrasParcial: leerHM('sParcial'), extrasTotal: leerHM('sTotal'),
      bolsaExtra: leerHM('sBolsa'),
    };
  } catch (e) { return err(e.message); }
  commit();
  toast('Saldos guardados');
}

// ---------------------------------------------------------------------------
// Coche eléctrico (v1.3): cargas y coste por km
// ---------------------------------------------------------------------------
const CO = { modo: 'mes', ref: null };
const kmTrabajoCoche = () => S.gastos.filter((g) => g.cat === 'Kilómetros' && g.km > 0).map((g) => ({ fecha: g.fecha, km: g.km }));
const ordenCarga = (a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (a.odo ?? Infinity) - (b.odo ?? Infinity));
/** La última lectura del cuentakilómetros hasta esa fecha (sin contar la carga `sinId`). */
function lecturaAnterior(fecha, sinId) {
  return S.cargas.filter((c) => c.id !== sinId && c.odo != null && c.fecha <= fecha).sort(ordenCarga).at(-1) || null;
}

function vCoche() {
  const conf = S.ajustes.coche;
  if (!conf.activo) {
    return `${top({ titulo: 'Coche eléctrico', atras: true })}
    <main class="content"><section class="card"><p>La parte del coche eléctrico está apagada.</p><a class="btn" href="#/ajustes/coche">Activarla en Ajustes</a></section></main>`;
  }
  const ref = CO.ref || hoy();
  const mes = ref.slice(0, 7);
  const enMes = CO.modo === 'mes';
  const rango = enMes ? { desde: `${mes}-01`, hasta: L.diasMes(ref).at(-1) } : {};
  const c = L.cuentasCoche(S.cargas, kmTrabajoCoche(), rango);
  const kmPrev = new Map(L.usosCoche(S.cargas).map((u) => [u.id, u.km]));
  const lista = S.cargas.filter((x) => (!rango.desde || x.fecha >= rango.desde) && (!rango.hasta || x.fecha <= rango.hasta)).sort(ordenCarga).reverse();
  const cuando = enMes ? (mes === hoy().slice(0, 7) ? 'este mes' : `en ${L.mesLargo(mes)}`) : 'desde el principio';
  const hayLecturas = S.cargas.some((x) => x.odo != null);

  const coste = c.eurKm != null
    ? `<div class="bigline"><span class="big">${fmtN(c.eurKm * 100, 2)} €</span><span class="small muted">cada 100 km</span></div>
      <div class="small muted">${fmtP(c.eurKm)} €/km · consumo ${fmtN(c.consumo, 1)} kWh cada 100 km</div>`
    : `<p class="small muted">${!hayLecturas ? 'Apunta el cuentakilómetros en cada carga: con dos lecturas ya se puede calcular.' : enMes ? 'Este mes todavía no hay dos cargas con el cuentakilómetros apuntado. Mira «Desde el principio».' : 'Hace falta otra carga con el cuentakilómetros apuntado.'}</p>`;

  let empresa;
  if (conf.pagoKm == null) {
    empresa = '<div class="note">Si pones en Ajustes lo que te paga la empresa por km, aquí lo verás comparado con lo que te cuesta. <a href="#/ajustes/coche">Ir a Ajustes</a></div>';
  } else {
    empresa = `<section class="card">
      <h2>Lo que te paga la empresa</h2>
      <div class="tots">
        <div><div class="k">Te paga</div><div class="v">${fmtP(conf.pagoKm)}</div><div class="h">€ por km</div></div>
        <div><div class="k">Te cuesta</div><div class="v">${c.eurKm != null ? fmtP(c.eurKm) : '—'}</div><div class="h">€ por km ${cuando}</div></div>
      </div>
      ${c.kmTrabajo ? `<p class="small">Por tus ${kmTxt(c.kmTrabajo)} km de trabajo ${cuando}: te pagan <b class="mono">${euros(c.kmTrabajo * conf.pagoKm)}</b>${c.eurKm != null ? ` y te cuestan <b class="mono">${euros(c.kmTrabajo * c.eurKm)}</b>` : ''}.</p>` : ''}
    </section>`;
  }

  const tipos = L.TIPOS_CARGA.filter((t) => c.porTipo[t.id]).map((t) => {
    const x = c.porTipo[t.id];
    return `<div class="row" style="padding:8px 0"><div class="grow"><div class="t1">${esc(t.label)} <span class="small muted">· ${Math.round(x.pct * 100)} % de lo cargado</span></div>
      <div class="t2">${x.eurKwh != null ? `${fmtP(x.eurKwh)} €/kWh` : 'sin kWh'} · ${x.cargas} carga${x.cargas > 1 ? 's' : ''}</div></div>
      <div style="text-align:right"><div class="mono" style="font-weight:600">${x.eur100 != null ? `${fmtN(x.eur100, 2)} €` : '—'}</div><div class="small muted">cada 100 km</div></div></div>`;
  }).join('');

  const filas = lista.map((x) => {
    const lect = x.odo != null ? `${kmTxt(x.odo)} km${kmPrev.has(x.id) ? ` (+${kmTxt(kmPrev.get(x.id))})` : ''}` : 'sin cuentakilómetros';
    return `<button class="row btnrow" data-a="editCarga" data-id="${x.id}"><div class="grow">
      <div class="t1">${L.fechaCorta(x.fecha)} · ${esc(L.TIPO_CARGA[x.tipo]?.label || x.tipo)}${x.empresa ? ` · ${esc(x.empresa)}` : ''}</div>
      <div class="t2">${numES(x.kwh)} kWh · ${lect}${x.nota ? ` · ${esc(x.nota)}` : ''}</div></div>
      <div style="text-align:right;flex:none"><div class="mono" style="font-weight:600">${euros(x.importe)}</div>${x.kwh > 0 ? `<div class="small muted mono">${fmtP(x.importe / x.kwh)} €/kWh</div>` : ''}</div></button>`;
  }).join('');

  return `${top({ kicker: 'Coche eléctrico', titulo: enMes ? L.nombreMes(mes) : 'Desde el principio', atras: true, derecha: '<button class="btn small primary" data-a="nuevaCarga">+ Carga</button>' })}
  <main class="content">
    <div class="segm">${[['mes', 'Mes'], ['todo', 'Desde el principio']].map(([v, l]) => `<button data-a="cocheModo" data-v="${v}" aria-pressed="${CO.modo === v}">${l}</button>`).join('')}</div>
    ${enMes ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <button class="iconbtn" data-a="cocheMover" data-v="-1" aria-label="Mes anterior">${IC.atras}</button>
      <button class="linkbtn" data-a="cocheHoy" style="color:var(--ink)"><b style="font-size:16px">${L.nombreMes(mes)}</b></button>
      <button class="iconbtn" data-a="cocheMover" data-v="1" aria-label="Mes siguiente">${IC.sig}</button>
    </div>` : ''}
    <section class="card">
      <h2>Lo que te cuesta</h2>
      ${coste}
      <div class="stats3">
        <div><div class="k">Km recorridos</div><div class="v">${kmTxt(c.km)}</div></div>
        <div><div class="k">De trabajo</div><div class="v">${kmTxt(c.kmTrabajo)}</div></div>
        <div><div class="k">Personales</div><div class="v">${kmTxt(c.kmPersonal)}</div></div>
      </div>
      ${c.trabajoSupera ? '<div class="note">Los km de trabajo de tus casos son más que los del cuentakilómetros: las lecturas no caen justo al empezar y acabar el mes. «Desde el principio» lo cuadra.</div>' : ''}
      <p class="small muted">Los km de trabajo son los de los gastos de Kilómetros de tus casos; los personales, el resto.${c.ultimaLectura && c.km ? ` Cuenta hasta la última carga con cuentakilómetros (${L.fechaCorta(c.ultimaLectura)}).` : ''}</p>
      <div class="stats3">
        <div><div class="k">Pagado en cargas</div><div class="v">${euros(c.pagado)}</div></div>
        <div><div class="k">Cargado</div><div class="v">${numES(Math.round(c.kwh * 10) / 10)} kWh</div></div>
        <div><div class="k">Precio medio</div><div class="v">${c.kwh > 0 ? fmtP(c.pagado / c.kwh) : '—'}</div><div class="small muted">€/kWh</div></div>
      </div>
    </section>
    ${empresa}
    ${tipos ? `<section class="card"><h2>Según dónde cargas</h2><p class="small muted">Lo que te costarían 100 km si cargaras siempre en cada sitio, con tu consumo real.</p><div>${tipos}</div></section>` : ''}
    <div class="sec-title"><h2>Cargas ${cuando}</h2></div>
    <div class="card flush">${filas || '<div class="empty">No hay cargas en este periodo. Pulsa «+ Carga».</div>'}</div>
    <div class="note">Cómo se calcula: la energía de cada carga se gasta en los km que haces después, así que el coste por km sale de lo cargado entre una lectura del cuentakilómetros y la siguiente. Las primeras semanas el número se mueve mucho; con más cargas se estabiliza.</div>
  </main>`;
}

function editarCarga(id) {
  const c0 = id ? S.cargas.find((c) => c.id === id) : null;
  if (id && !c0) return;
  const conf = S.ajustes.coche;
  const tmp = c0 ? { ...c0 } : { id: uid(), fecha: hoy(), tipo: S.cargas.slice().sort(ordenCarga).at(-1)?.tipo || 'casa', empresa: '', kwh: null, importe: null, odo: null, nota: '' };
  let importeAuto = !c0; // con el precio de casa, el coste se rellena solo hasta que lo toques
  let autoPuesto = false;
  let confirmar = '';
  const panel = mostrarSheet(`${cabeceraSheet(c0 ? 'Modificar carga' : 'Nueva carga')}
    <label class="field">Fecha<input type="date" data-s="fecha" value="${tmp.fecha}"></label>
    <div class="field"><span>Dónde</span><div class="segm">${L.TIPOS_CARGA.map((t) => `<button type="button" data-s="tipo" data-v="${t.id}" aria-pressed="${tmp.tipo === t.id}">${t.label}</button>`).join('')}</div></div>
    <label class="field"><span>Empresa o servicio <span class="opc">(opcional)</span></span><input data-s="empresa" value="${esc(tmp.empresa)}" placeholder="La electrolinera o la app que usaste" autocomplete="off" enterkeyhint="next"></label>
    <div class="sugs" data-s="sugs"></div>
    <div class="grid2">
      <label class="field">kWh cargados<input class="mono" data-s="kwh" inputmode="decimal" value="${numIn(tmp.kwh)}" placeholder="0,0" autocomplete="off"></label>
      <label class="field">Coste (€)<input class="mono" data-s="importe" inputmode="decimal" value="${numIn(tmp.importe)}" placeholder="0,00" autocomplete="off"></label>
    </div>
    <span class="help-l" data-s="precio"></span>
    <label class="field">Cuentakilómetros del coche<input class="mono" data-s="odo" inputmode="numeric" value="${tmp.odo ?? ''}" placeholder="Km que marca el coche" autocomplete="off"><span class="help" data-s="odoInfo"></span></label>
    <label class="field"><span>Nota <span class="opc">(opcional)</span></span><input data-s="nota" value="${esc(tmp.nota)}" autocomplete="off"></label>`, null,
  `${c0 ? '<button class="btn danger" data-s="del">Eliminar</button>' : '<button class="btn" data-s="cancelar">Cancelar</button>'}<button class="btn primary" data-s="ok">Guardar</button>`);
  const q = (k) => panel.querySelector(`[data-s="${k}"]`);
  const err = (m) => { q('err').textContent = m; };
  const leerOdo = () => {
    const t = q('odo').value.replace(/[.\s]/g, '').replace(',', '.');
    return t === '' ? null : Math.round(Number(t));
  };
  const precioInfo = () => {
    const kwh = parseNum(q('kwh').value), imp = parseNum(q('importe').value);
    let t = '';
    if (autoPuesto) t = `Calculado con tu precio de casa (${fmtP(conf.precioCasa)} €/kWh). Puedes cambiarlo.`;
    else if (kwh > 0 && imp != null && !Number.isNaN(imp)) t = `= ${fmtP(imp / kwh)} €/kWh`;
    q('precio').textContent = t;
  };
  const autoImporte = () => {
    if (!importeAuto) return;
    if (tmp.tipo === 'casa' && conf.precioCasa != null) {
      const kwh = parseNum(q('kwh').value);
      q('importe').value = kwh > 0 ? (Math.round(kwh * conf.precioCasa * 100) / 100).toFixed(2).replace('.', ',') : '';
      autoPuesto = kwh > 0;
    } else if (autoPuesto) {
      q('importe').value = '';
      autoPuesto = false;
    }
  };
  const odoInfo = () => {
    const prev = lecturaAnterior(q('fecha').value || tmp.fecha, tmp.id);
    const odo = leerOdo();
    let t = prev ? `Última lectura: ${kmTxt(prev.odo)} km (${L.fechaCorta(prev.fecha)}).` : 'Lo que marca el coche al cargar.';
    if (prev && odo > prev.odo) t += ` Desde entonces: ${kmTxt(odo - prev.odo)} km.`;
    q('odoInfo').textContent = t;
  };
  const sugerir = () => {
    const t = normTxt(q('empresa').value);
    const vistas = new Map();
    for (const c of S.cargas.slice().sort(ordenCarga).reverse()) {
      if (!c.empresa || c.id === tmp.id) continue;
      const k = normTxt(c.empresa);
      if (!vistas.has(k)) vistas.set(k, c);
    }
    const lista = [...vistas.values()]
      .sort((a, b) => (b.tipo === tmp.tipo) - (a.tipo === tmp.tipo))
      .filter((c) => normTxt(c.empresa) !== t && t.split(' ').every((x) => normTxt(c.empresa).includes(x)))
      .slice(0, 5);
    q('sugs').innerHTML = lista.length ? `<div class="pills">${lista.map((c) => `<button type="button" class="pill" data-s="sug">${esc(c.empresa)}</button>`).join('')}</div>` : '';
  };
  q('kwh').addEventListener('input', () => { autoImporte(); precioInfo(); });
  q('importe').addEventListener('input', () => { importeAuto = false; autoPuesto = false; precioInfo(); });
  q('odo').addEventListener('input', () => { confirmar = ''; err(''); odoInfo(); });
  q('fecha').addEventListener('change', odoInfo);
  q('empresa').addEventListener('input', sugerir);
  autoImporte(); precioInfo(); odoInfo(); sugerir();

  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]');
    if (!b || b.tagName === 'INPUT') return;
    const s = b.dataset.s;
    if (s === 'x' || s === 'cancelar') return cancelarSheet();
    if (s === 'tipo') {
      tmp.tipo = b.dataset.v;
      panel.querySelectorAll('[data-s="tipo"]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      autoImporte(); precioInfo(); sugerir();
      return;
    }
    if (s === 'sug') { q('empresa').value = b.textContent; sugerir(); return; }
    if (s === 'del') {
      if (!confirm('¿Eliminar esta carga?')) return;
      S.cargas = S.cargas.filter((c) => c.id !== c0.id);
      await cerrarSheet();
      commit();
      toast('Carga eliminada');
      return;
    }
    if (s !== 'ok') return;
    const fecha = q('fecha').value || tmp.fecha;
    const kwh = parseNum(q('kwh').value);
    if (!(kwh > 0)) return err('Pon los kWh cargados.');
    const imp = parseNum(q('importe').value);
    if (imp == null || Number.isNaN(imp) || imp < 0) return err('Pon lo que costó la carga (0 si fue gratis).');
    const odo = leerOdo();
    if (odo != null && !(odo >= 0)) return err('El cuentakilómetros no es un número válido.');
    if (odo == null && confirmar !== 'sinodo') {
      confirmar = 'sinodo';
      return err('Sin el cuentakilómetros esta carga cuenta para lo pagado, pero no para saber los km. Pulsa Guardar otra vez para guardarla así.');
    }
    const prev = lecturaAnterior(fecha, tmp.id);
    if (odo != null && prev && odo <= prev.odo && confirmar !== 'odo') {
      confirmar = 'odo';
      return err(`El cuentakilómetros es menor que el de la carga del ${L.fechaCorta(prev.fecha)} (${kmTxt(prev.odo)} km). Pulsa Guardar otra vez si es correcto.`);
    }
    Object.assign(tmp, { fecha, kwh, importe: imp, odo, empresa: q('empresa').value.trim(), nota: q('nota').value.trim() });
    if (c0) Object.assign(c0, tmp);
    else S.cargas.push(tmp);
    await cerrarSheet();
    commit();
    toast('Carga guardada');
  });
}

// ---------------------------------------------------------------------------
// Exportaciones
// ---------------------------------------------------------------------------
function filasPeriodo(fechas) {
  const horas = [];
  for (const f of fechas) {
    let acum = 0, primero = true;
    for (const s of calcDia(f).segs) {
      if (s.abierto) continue;
      if (s.tipo !== 'comida') acum += s.fin - s.ini;
      const i = L.llevaAviso(s.tipo) ? infoAviso(s.avisoId) : null;
      horas.push({ f, s, acum, primero, num: i ? i.num || 'SIN Nº' : '', desc: i?.desc || '', obra: i?.obra || '' });
      primero = false;
    }
  }
  const gastos = [];
  for (const [id, porDia] of gastosPeriodo(fechas)) {
    const i = infoAviso(id);
    for (const [f, x] of [...porDia.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const num = i ? i.num || 'SIN Nº' : '';
      for (const dl of x.dietas) gastos.push({ f, num, desc: i?.desc || '', obra: i?.obra || '', concepto: `Dieta ${dl.toLowerCase()}`, km: null, importe: null, detalle: '', tickets: 0 });
      for (const g of x.gastos) gastos.push({ f, num, desc: i?.desc || '', obra: i?.obra || '', concepto: g.cat, km: g.cat === 'Kilómetros' ? g.km : null, importe: g.cat === 'Kilómetros' ? null : g.importe, detalle: g.detalle || '', tickets: g.fotos?.length || 0 });
    }
  }
  return { horas, gastos };
}

// Colores del Excel: los mismos de la app (tipo de hora) y la cabecera oscura de cada día, como en el PDF
const XL_COLOR_TIPO = {
  ordinaria: '1D5FB8', desplazamiento: '0F766E', prolongacion: 'C2410C', extra: 'B91C1C', comida: '6B7280',
  libranza_prol: '15803D', libranza_extra: '9D174D', vacaciones: '7C3AED', enfermedad: '854D0E', info: '4D7C0F', preventa: '334155',
};
const XL_DIA = { fill: '16191D', color: 'FFFFFF', b: true };
const XL_CABECERA = { fill: 'E5E7EB', b: true };

function exportarExcel() {
  const p = periodo();
  const { horas, gastos } = filasPeriodo(p.fechas);
  const r = resumen(p.fechas);
  const fs = fset();
  const B = (v) => ({ v, ...XL_CABECERA });

  // Hoja Horas: una fila oscura con el resumen de cada día y, debajo, sus tramos
  const colsH = ['Fecha', 'Día', 'Inicio', 'Fin', 'Horas', 'Horas (decimal)', 'Acumulado día', 'Tipo', 'Compensación', 'Caso', 'Descripción caso', 'Obra', 'Comentario'];
  const hojaHoras = [colsH.map(B)];
  const mergesH = [], altosH = {};
  let diaActual = null;
  for (const { f, s, acum, num, desc, obra } of horas) {
    if (f !== diaActual) {
      diaActual = f;
      const d = calcDia(f);
      const t = L.totales(d.segs.filter((x) => !x.abierto));
      const partes = [L.fechaLarga(f, true), `Computable ${L.fmtHM(t.computable)}`, `Jornada ${L.fmtHM(t.jornada)} de ${L.fmtHM(d.objetivo)}`];
      if (t.prol) partes.push(`Prolongación ${L.fmtHM(t.prol)}`);
      if (t.extra) partes.push(`Extra ${L.fmtHM(t.extra)}`);
      if (fs.has(f)) partes.push('Festivo');
      altosH[hojaHoras.length] = 20;
      mergesH.push([hojaHoras.length, 0, colsH.length - 1]);
      hojaHoras.push(colsH.map((_, i) => ({ v: i === 0 ? partes.join('  ·  ') : '', ...XL_DIA })));
    }
    const m = s.fin - s.ini;
    hojaHoras.push([fechaES(f), L.nombreDia(f), L.fmtHora(s.ini), L.fmtHora(s.fin), L.fmtHM(m), { v: Math.round((m / 60) * 100) / 100, n: 'dec' }, L.fmtHM(acum),
      { v: L.TIPO[s.tipo].label, fill: XL_COLOR_TIPO[s.tipo] || '6B7280', color: 'FFFFFF', b: true },
      s.tipo === 'extra' ? L.COMP[s.comp] : '', num, desc, obra, s.comentario || '']);
  }

  // Hoja Gastos: también separada por días (con los km del día; los euros no se suman)
  const colsG = ['Fecha', 'Caso', 'Descripción caso', 'Obra', 'Concepto', 'Km', 'Importe (€)', 'Detalle', 'Tickets'];
  const hojaGastos = [colsG.map(B)];
  const mergesG = [], altosG = {};
  const porFecha = [...gastos].sort((x, y) => (x.f < y.f ? -1 : x.f > y.f ? 1 : 0));
  diaActual = null;
  for (const g of porFecha) {
    if (g.f !== diaActual) {
      diaActual = g.f;
      const km = porFecha.filter((x) => x.f === g.f && x.km != null).reduce((sum, x) => sum + (x.km || 0), 0);
      altosG[hojaGastos.length] = 20;
      mergesG.push([hojaGastos.length, 0, colsG.length - 1]);
      hojaGastos.push(colsG.map((_, i) => ({ v: i === 0 ? L.fechaLarga(g.f, true) + (km ? `  ·  ${numES(km)} km` : '') : '', ...XL_DIA })));
    }
    hojaGastos.push([fechaES(g.f), g.num, g.desc, g.obra, g.concepto, g.km ?? '', g.importe != null ? { v: g.importe, n: 'dec' } : '', g.detalle, g.tickets || '']);
  }

  const hojaRes = [[B('Concepto'), B('Horas'), B('Horas (decimal)')]];
  const lineaRes = (l, m, tipo) => hojaRes.push([tipo ? { v: l, fill: XL_COLOR_TIPO[tipo], color: 'FFFFFF', b: true } : l, L.fmtHM(m), { v: Math.round((m / 60) * 100) / 100, n: 'dec' }]);
  lineaRes('Jornada objetivo', r.objetivo);
  lineaRes('Jornada hecha', r.jornada);
  for (const t of L.TIPOS) if (r.porTipo[t.id]) lineaRes(t.label, r.porTipo[t.id], t.id);
  const bytes = xlsxBytes([
    { name: 'Horas', rows: hojaHoras, widths: [11, 6, 8, 8, 8, 9, 10, 22, 14, 15, 26, 32, 30], merges: mergesH, heights: altosH },
    { name: 'Gastos', rows: hojaGastos, widths: [11, 15, 26, 32, 18, 8, 11, 30, 8], merges: mergesG, heights: altosG },
    { name: 'Resumen', rows: hojaRes, widths: [26, 10, 14] },
  ]);
  descargar(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `horas-${p.archivo}.xlsx`);
  toast('Excel descargado');
}

function imprimir() {
  const p = periodo();
  const { horas, gastos } = filasPeriodo(p.fechas);
  const r = resumen(p.fechas);
  const el = document.getElementById('print');
  el.innerHTML = `<h1>Control horario · ${esc(p.titulo)} ${esc(p.sub)}</h1>
    <p>Jornada: ${L.fmtHM(r.jornada)} de ${L.fmtHM(r.objetivo)} · Prolongación: ${L.fmtHM(r.prol)} · Extra: ${L.fmtHM(r.extra)}</p>
    <h2>Horas</h2>
    <table><thead><tr><th>Fecha</th><th>Inicio</th><th>Fin</th><th class="num">Horas</th><th class="num">Acum.</th><th>Tipo</th><th>Caso</th><th>Obra</th></tr></thead><tbody>
    ${horas.map(({ f, s, acum, primero, num, desc, obra }) => `<tr class="${primero ? 'nuevo-dia' : ''}"><td>${primero ? L.fechaCorta(f) : ''}</td><td>${L.fmtHora(s.ini)}</td><td>${L.fmtHora(s.fin)}</td><td class="num">${L.fmtHM(s.fin - s.ini)}</td><td class="num">${s.tipo === 'comida' ? '' : L.fmtHM(acum)}</td><td><span class="pt t-${s.tipo}">${esc(L.TIPO[s.tipo].label)}</span>${s.tipo === 'extra' ? ' (' + L.COMP[s.comp].toLowerCase() + ')' : ''}</td><td>${esc(num)}</td><td>${esc([desc, obra].filter(Boolean).join(' · '))}</td></tr>`).join('') || '<tr><td colspan="8">Sin horas</td></tr>'}
    </tbody></table>
    <h2>Gastos</h2>
    <table><thead><tr><th>Fecha</th><th>Caso</th><th>Obra</th><th>Concepto</th><th class="num">Km</th><th class="num">Importe</th><th>Detalle</th></tr></thead><tbody>
    ${gastos.map((g) => `<tr><td>${L.fechaCorta(g.f)}</td><td>${esc(g.num)}</td><td>${esc([g.desc, g.obra].filter(Boolean).join(' · '))}</td><td>${esc(g.concepto)}</td><td class="num">${g.km != null ? numES(g.km) : ''}</td><td class="num">${g.importe != null ? euros(g.importe) : ''}</td><td>${esc(g.detalle)}</td></tr>`).join('') || '<tr><td colspan="7">Sin gastos</td></tr>'}
    </tbody></table>`;
  setTimeout(() => window.print(), 50);
}

async function exportarTickets() {
  const p = periodo();
  const set = new Set(p.fechas);
  const files = [];
  for (const g of S.gastos.filter((x) => set.has(x.fecha))) {
    const i = infoAviso(g.avisoId);
    let n = 0;
    for (const fid of g.fotos || []) {
      const blob = await DB.fotoLeer(fid);
      if (!blob) continue;
      n++;
      const ext = blob.type === 'application/pdf' ? 'pdf' : blob.type === 'image/png' ? 'png' : 'jpg';
      const nombre = `${g.fecha}_${(i?.num || (i ? 'sin-numero' : 'sin-caso'))}_${g.cat}${n > 1 ? '_' + n : ''}.${ext}`.replace(/[^\w.\-áéíóúñÁÉÍÓÚÑ]/g, '_');
      files.push({ name: nombre, data: new Uint8Array(await blob.arrayBuffer()) });
    }
  }
  if (!files.length) { toast('No hay fotos de tickets en este periodo'); return; }
  descargar(new Blob([zipBytes(files)], { type: 'application/zip' }), `tickets-${p.archivo}.zip`);
  toast(`${files.length} ticket${files.length > 1 ? 's' : ''} descargado${files.length > 1 ? 's' : ''}`);
}

// ---------------------------------------------------------------------------
// Copia de seguridad
// ---------------------------------------------------------------------------
const blobAB64 = (blob) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => mal(r.error);
  r.readAsDataURL(blob);
});
async function hacerCopia() {
  toast('Preparando copia…');
  const fotos = [];
  for (const id of await DB.fotoClaves()) {
    const b = await DB.fotoLeer(id);
    if (b) fotos.push({ id, type: b.type, data: await blobAB64(b) });
  }
  const json = JSON.stringify({ app: 'control-horario', version: 1, creada: new Date().toISOString(), estado: S, fotos });
  const nombre = `control-horario-copia-${hoy()}.json`;
  descargar(new Blob([json], { type: 'application/json' }), nombre);
  S.ajustes.ultimaCopia = hoy();
  commit();
  toast('Copia hecha');
}
async function restaurar(file) {
  let datos;
  try {
    datos = JSON.parse(await file.text());
  } catch {
    toast('Ese archivo no es una copia válida');
    return;
  }
  if (datos.app !== 'control-horario' || !datos.estado) { toast('Ese archivo no es una copia de esta app'); return; }
  if (!confirm(`¿Restaurar la copia del ${new Date(datos.creada).toLocaleString('es-ES')}? Se sustituirán todos los datos actuales.`)) return;
  await DB.fotosVaciar();
  for (const f of datos.fotos || []) {
    const bin = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
    await DB.fotoGuardar(f.id, new Blob([bin], { type: f.type }));
  }
  urls.clear();
  S = datos.estado;
  await cargarDesdeObjeto();
  commit();
  toast('Copia restaurada');
}
async function cargarDesdeObjeto() {
  completarEstado();
}

// ---------------------------------------------------------------------------
// Render y eventos
// ---------------------------------------------------------------------------
function render() {
  cache.clear();
  const { p, arg } = ruta();
  let html;
  let tab = p;
  switch (p) {
    case 'dia': html = vDia(arg); tab = 'hoy'; break;
    case 'casos': html = vCasos(); break;
    case 'gastos': html = vGastos(arg); break;
    case 'resumen': html = vResumen(); break;
    case 'bolsas': html = vBolsas(); break;
    case 'ajustes': html = vAjustes(); tab = ''; break;
    case 'coche': html = vCoche(); tab = 'hoy'; break;
    default: html = vHoy(); tab = 'hoy';
  }
  app.innerHTML = html;
  pintado = location.hash;
  document.querySelectorAll('nav.tabs a').forEach((a) => {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  hidratarFotos(app);
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#sheet')) return;
  const el = e.target.closest('[data-a]');
  if (el) {
    e.preventDefault();
    const fn = ACC[el.dataset.a];
    if (fn) Promise.resolve(fn(el.dataset, el)).catch((err) => { console.error(err); toast('Error: ' + err.message); });
    return;
  }
  // Enlaces entre pantallas: los gestiona la navegación para que «atrás» suba de nivel
  const a = e.target.closest('a[href^="#/"]');
  if (a) {
    e.preventDefault();
    ir(a.getAttribute('href'), { pestana: !!a.closest('nav.tabs') });
  }
});
// En el ordenador el calendario solo se abre desde su icono; en el móvil se abre al tocar
document.addEventListener('click', (e) => {
  if (e.target.matches?.('.fechabtn input') && matchMedia('(pointer: fine)').matches) {
    try { e.target.showPicker(); } catch { /* el navegador no lo permite */ }
  }
});
// Recuerda qué apartados de Ajustes están abiertos cuando la pantalla se vuelve a pintar
document.addEventListener('toggle', (e) => {
  const id = e.target.dataset?.aj;
  if (id) AJ[e.target.open ? 'add' : 'delete'](id);
}, true);
document.addEventListener('input', (e) => {
  if (e.target.id === 'casosQ') {
    CS.q = e.target.value;
    const l = document.getElementById('casosLista');
    if (l) l.innerHTML = listaCasos();
  }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-campo]');
  if (!el) {
    if (e.target.id === 'sFecha') {
      const meses = mesesSaldo(e.target.value);
      document.querySelectorAll('[data-mes]').forEach((s) => { s.textContent = cap(L.mesLargo(meses[+s.dataset.mes])); });
    }
    return;
  }
  if (el.dataset.campo === 'precioCasa' || el.dataset.campo === 'pagoKm') {
    const v = parseNum(el.value);
    if (Number.isNaN(v) || (v != null && v < 0)) { toast('No es un número válido'); return; }
    S.ajustes.coche[el.dataset.campo] = v;
    guardar();
    toast('Guardado');
  }
  if (el.dataset.campo === 'recMin') {
    const m = L.parseDuracion(el.value);
    const c = S.ajustes.recordatorios[el.dataset.k];
    if (m == null || m <= 0) { toast('Pon un tiempo en formato h:mm (por ejemplo 2:00)'); el.value = L.fmtHM(c.min); return; }
    c.min = m;
    el.value = L.fmtHM(m);
    guardar();
    toast('Guardado');
  }
  if (el.dataset.campo === 'irDia') {
    if (el.value) ir(el.dataset.base + el.value);
    return;
  }
  if (el.dataset.campo === 'comentarioDia') {
    dia(el.dataset.f).comentario = el.value;
    guardar();
  }
  if (el.dataset.campo === 'restaurar' && el.files[0]) restaurar(el.files[0]).catch((err) => toast('Error: ' + err.message));
});

async function iniciar() {
  try {
    await cargar();
  } catch (e) {
    app.innerHTML = `<main class="content"><div class="warn">No se pudo abrir el almacenamiento del móvil: ${esc(e.message)}</div></main>`;
    return;
  }
  try { await navigator.storage?.persist?.(); } catch { /* sin permiso: seguimos */ }
  // Primer paso del historial: la pestaña. Si se abre en un submenú, se pone Hoy debajo.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!estadoNav()) {
    const h = location.hash || '#/hoy';
    if (PESTANAS.includes(tipoRuta(h))) history.replaceState({ ch: 1, pila: [h] }, '', h);
    else {
      history.replaceState({ ch: 1, pila: ['#/hoy'] }, '', '#/hoy');
      history.pushState({ ch: 1, pila: ['#/hoy', h] }, '', h);
    }
  }
  render();
  if (history.state && history.state.sheet) history.back(); // se recargó con una hoja abierta
  setInterval(() => {
    const p = ruta().p;
    if (!document.getElementById('sheet') && document.visibilityState === 'visible' && p === 'hoy') render();
  }, 20000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !document.getElementById('sheet') && !document.activeElement?.matches('input,textarea')) render();
  });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      const avisarVersion = (w) => toast('Hay una versión nueva de la app', { label: 'Actualizar', fn: () => w.postMessage('activar') });
      if (reg.waiting && navigator.serviceWorker.controller) avisarVersion(reg.waiting); // se quedó pendiente otro día
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) {
            avisarVersion(w);
          }
        });
      });
      let recargando = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (recargando) return;
        recargando = true;
        location.reload();
      });
    } catch (e) {
      console.warn('Service worker no registrado', e);
    }
  }
}

// Acceso para pruebas automáticas
window.__app = { get estado() { return S; }, render, L };
iniciar();
