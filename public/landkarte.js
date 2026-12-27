// Landkarte mit Route und Bildern. Unter den Kacheln liegt die mitgelieferte Weltkarte, falls sie einmal nicht laden.
import { T } from './i18n.js';
import { at as url, h } from './common.js';
import * as L from '../../karte/leaflet.js';
import { world } from '../../karte/globus.js';

// OpenStreetMap verlangt den Hinweis mit Link auf die Lizenz
const note = (credit) => { const t = String(credit || '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); return /OpenStreetMap/.test(t) ? `<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">${t}</a>` : t; };
export function map({ tiles, credit, color, onpick, still = false }) {
  const el = h('div', { class: 'map', role: 'application', 'aria-label': T`Landkarte` });
  let m = null, layer, box, key = '';
  const start = () => {
    m = L.map(el, { zoomControl: !still, attributionControl: true, scrollWheelZoom: false, dragging: !still, touchZoom: !still, doubleClickZoom: !still, boxZoom: false, keyboard: !still, fadeAnimation: !still, zoomAnimation: !still, worldCopyJump: true, maxZoom: 17, minZoom: 1 });
    m.attributionControl.setPrefix(false);
    world().then((w) => { L.geoJSON(w.land, { interactive: false, style: { stroke: false, fillColor: '#f1e9cf', fillOpacity: 1 }, pane: 'tilePane' }).addTo(m); }).catch(() => {});
    if (tiles) L.tileLayer(`${url(tiles)}/{z}/{x}/{y}.png`, { maxZoom: 17, attribution: note(credit), zIndex: 5 }).addTo(m);
    layer = L.layerGroup().addTo(m);
  };
  const draw = (route) => {
    const k = JSON.stringify(route.map((p) => [p.lat, p.lon, p.media, p.first?.id])); if (k === key || !route.length) return; key = k;
    if (!m) start();
    layer.clearLayers();
    const at = route.map((p) => [p.lat, p.lon]);
    if (at.length > 1) { L.polyline(at, { color: '#fff', weight: 7, opacity: 0.9 }).addTo(layer); L.polyline(at, { color: '#e0262d', weight: 3.5 }).addTo(layer); }
    route.forEach((p, i) => {
      const html = p.first ? `<img src="${url(`/m/${p.first.id}/thumb`)}" alt="">` : '', mk = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: `spot ${p.first ? '' : 'plain'}`, html, iconSize: p.first ? [46, 46] : [18, 18] }), title: p.name || '', zIndexOffset: i }).addTo(layer);
      if (onpick) mk.on('click', () => onpick(p)); else if (p.name) { const t = document.createElement('b'); t.textContent = p.name; mk.bindPopup(t, { closeButton: false }); }
    });
    box = L.latLngBounds(at); fit();
  };
  const fit = () => { if (m && box && el.clientWidth) { m.invalidateSize(); m.fitBounds(box, { padding: [38, 38], maxZoom: 13, animate: false }); } };
  new ResizeObserver(fit).observe(el);
  return { el, draw };
}
