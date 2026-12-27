let db=null;let route={tab:'dias',day:null,place:null,lodging:null};
const PROGRESO_KEY='islandia2027:visitas-completadas:v1';
let completadas=leerCompletadas();let mostrarCompletadas=false;
function leerCompletadas(){try{const x=JSON.parse(localStorage.getItem(PROGRESO_KEY)||'[]');return new Set(Array.isArray(x)?x.map(String):[])}catch(e){return new Set()}}
function guardarCompletadas(){try{localStorage.setItem(PROGRESO_KEY,JSON.stringify([...completadas]))}catch(e){console.warn('No se pudo guardar el progreso en este navegador',e)}}
function hecha(v){return completadas.has(String(v.id_visita)) || (v.visitada_inicial===true && !completadas.has('pendiente:'+String(v.id_visita)))}
function marcar(v,checked){const id=String(v.id_visita);completadas.delete(id);completadas.delete('pendiente:'+id);if(checked)completadas.add(id);else if(v.visitada_inicial===true)completadas.add('pendiente:'+id);guardarCompletadas();}
const app=document.getElementById('app');const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const val=(v,s='—')=>(v===undefined||v===null||v==='')?s:esc(v);const lugar=id=>db.lugares.find(x=>x.id_lugar===id)||{};const visitasDay=id=>db.visitas.filter(v=>v.id_dia===id).sort((a,b)=>(a.orden_visita||0)-(b.orden_visita||0));const mapUrl=p=>p.url_google_maps||(p.latitud&&p.longitud?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.latitud+','+p.longitud)}`:null);const photo=p=>p.url_foto_principal?`<img class="photo" loading="lazy" src="${esc(p.url_foto_principal)}" alt="${esc(p.nombre)}" onerror="this.outerHTML='<div class=placeholder>Fotografía no disponible</div>'">`:'<div class="placeholder">📷 Fotografía pendiente</div>';
// Miniaturas opcionales: si la imagen no existe se mantiene el circulo anterior.
function miniatura(src, fallback, alt, clase=''){
  // Admite varias fuentes: miniatura local -> foto principal -> círculo con número.
  const fuentes=(Array.isArray(src)?src:[src]).filter(x=>typeof x==='string'&&x.trim());
  const fb=`<span class="thumb-fallback">${esc(fallback)}</span>`;
  if(!fuentes.length)return `<span class="thumb ${clase}" aria-hidden="true">${fb}</span>`;
  const first=fuentes[0];
  // Las URL se guardan en data-fuentes sin ejecutar contenido procedente del Excel.
  return `<span class="thumb ${clase}"><img loading="lazy" src="${esc(first)}" data-fuentes="${esc(JSON.stringify(fuentes.slice(1)))}" alt="${esc(alt)}" onerror="imagenAlternativa(this)"><span class="thumb-fallback" hidden>${esc(fallback)}</span></span>`;
}
function imagenAlternativa(img){
  let pendientes=[];
  try{pendientes=JSON.parse(img.dataset.fuentes||'[]')}catch(e){}
  if(pendientes.length){
    img.dataset.fuentes=JSON.stringify(pendientes.slice(1));
    img.src=pendientes[0];
  }else{
    img.onerror=null;
    img.hidden=true;
    if(img.nextElementSibling)img.nextElementSibling.hidden=false;
  }
}

const controlVisible = tab => db?.control_contenidos?.[tab]?.visible !== false;
function seccionCerrada(tab){const conf=db.control_contenidos?.[tab]||{};return `<div class="coming-soon"><div class="coming-icon" aria-hidden="true">🔒</div><span class="coming-kicker">Islandia 2027 · En preparación</span><h1>${esc(conf.titulo||'Próximamente')}</h1><p>${esc(conf.mensaje||'Estamos preparando este apartado.')}</p><button class="button" data-go-open="1">Explorar contenidos disponibles</button></div>`}
function renderHeader(){return `<div class="top"><div class="brand">◈ Iceland · 2027</div><span class="pill">Guía del viaje</span></div>`}function tabs(){return `<nav class="tabs"><div class="tabs-inner">${[['dias','📅 Días'],['lugares','📍 Lugares'],['alojamientos','🛏 Alojamientos'],['publicaciones','📚 Publicaciones']].map(([t,n])=>`<button class="tab ${route.tab===t?'active':''} ${controlVisible(t)?'':'tab-locked'}" data-tab="${t}" aria-label="${n}${controlVisible(t)?'':' (próximamente)'}">${n}${controlVisible(t)?'':' 🔒'}</button>`).join('')}</div></nav>`}function notice(){return `<div class="notice">⚠️ ${esc(db.meta.aviso)}</div>`}function days(){const dias=[...db.dias].filter(d=>d.visible!==false).sort((a,b)=>(a.orden_dia||0)-(b.orden_dia||0));return `<div class="hero"><div class="eyebrow">Rutas, paisajes y experiencias</div><h1>Islandia 2027</h1><p>Ruta detallada por días de viaje.</p></div><h2>Itinerario</h2><div class="cards two">${dias.map(d=>`<button class="card" data-day="${esc(d.id_dia)}"><div class="card-top">${miniatura([d.icono_dia,d.url_imagen],d.numero_dia,d.titulo,'thumb-day')}<div class="flex"><h3>${esc(d.titulo)}</h3><div class="muted">${val(d.fecha)} · ${visitasDay(d.id_dia).length} visitas</div></div><span>›</span></div>${d.tipo_ruta==='Alternativa'?'<div class="stats"><span class="pill">Ruta alternativa</span></div>':''}${d.descripcion?`<p class="muted">${esc(d.descripcion)}</p>`:''}</button>`).join('')}</div>`}
function day(){
 const d=db.dias.find(x=>x.id_dia===route.day&&x.visible!==false);if(!d)return days();
 const todas=visitasDay(d.id_dia),pendientes=todas.filter(v=>!hecha(v));
 const visibles=mostrarCompletadas?todas:pendientes;
 return `<button class="back" data-go="days">‹ Todos los días</button><h2>${esc(d.titulo)}</h2>
 <p class="muted">${val(d.fecha)} · ${pendientes.length} pendientes de ${todas.length} paradas</p>
 ${d.tipo_ruta==='Alternativa'?'<span class="pill">Alternativa</span>':''}${notice()}
 <label class="progress-toggle"><input type="checkbox" id="toggle-completed" ${mostrarCompletadas?'checked':''}> Mostrar visitas realizadas (${todas.length-pendientes.length})</label>
 <p class="small">Las visitas marcadas se guardan únicamente en este dispositivo y navegador.</p>
 <div class="cards">${visibles.map(v=>`<article class="card visit-card ${hecha(v)?'is-completed':''}">
 <div class="card-top"><label class="visit-checkbox" title="Marcar como visitado"><input type="checkbox" data-visit-check="${esc(v.id_visita)}" ${hecha(v)?'checked':''} aria-label="Marcar ${esc(lugar(v.id_lugar).nombre||v.destino)} como visitado"><span class="check-custom" aria-hidden="true">✓</span></label>
 ${miniatura([lugar(v.id_lugar).miniatura_lugar,lugar(v.id_lugar).url_foto_principal,v.url_imagen_visita],v.orden_visita,lugar(v.id_lugar).nombre||v.destino,'thumb-stop')}
 <button class="visit-detail" data-visit-place="${esc(v.id_lugar)}" data-visit-id="${esc(v.id_visita)}"><div class="flex"><h3>${esc(lugar(v.id_lugar).nombre||v.destino)}</h3><div class="muted">${val(v.origen)} → ${val(v.destino)}</div></div><span class="visit-arrow">›</span></button></div>
 <div class="stats"><span class="stat">🕖 ${val(v.hora_salida)} → ${val(v.hora_llegada)}</span><span class="stat">🚗 ${val(v.trayecto_min)} min · ${val(v.distancia_km)} km</span>${v.caminar_min?`<span class="stat">🚶 ${val(v.caminar_min)} min</span>`:''}<span class="stat">📷 Visita ${val(v.visita_min)} min</span></div>${v.observaciones?`<p class="muted">${esc(v.observaciones)}</p>`:''}</article>`).join('')}</div>
 ${!pendientes.length&&!mostrarCompletadas?'<div class="section">✅ ¡Has completado las visitas de esta jornada! Marca «Mostrar visitas realizadas» si necesitas consultarlas.</div>':''}`;
}
function place(){const p=lugar(route.place);if(!p.id_lugar)return places();const daysVisited=controlVisible('dias')?[...new Set(db.visitas.filter(v=>v.id_lugar===p.id_lugar).map(v=>v.id_dia))].map(id=>db.dias.find(d=>d.id_dia===id)).filter(Boolean):[];return `<button class="back" data-go="${route.day?'day':'places'}">‹ Volver</button><div class="place-heading">${miniatura([p.miniatura_lugar,p.url_foto_principal],'📍',p.nombre,'thumb-place')}<h2>${esc(p.nombre)}</h2></div>${photo(p)}<span class="pill">${val(p.categoria,'Lugar')}</span><div>${!p.ocultar_google_maps&&mapUrl(p)?`<a class="button" href="${esc(mapUrl(p))}" target="_blank" rel="noopener noreferrer">↗ Abrir en Google Maps</a>`:''}${p.url_informacion?`<a class="button secondary" href="${esc(p.url_informacion)}" target="_blank" rel="noopener noreferrer">Más información</a>`:''}</div>${[['Descripción',p.descripcion],['Curiosidades',p.curiosidades],['Qué ver',p.que_ver],['Consejos',p.consejos],['Historia',p.historia]].filter(([k,v])=>v).map(([k,v])=>`<section class="section"><h3>${k}</h3><p class="pre">${esc(v)}</p></section>`).join('')}${p.tiempo_recomendado_min?`<p class="muted">⏱ Tiempo orientativo: ${val(p.tiempo_recomendado_min)} min</p>`:''}${!p.ocultar_coordenadas&&p.coordenadas_originales?`<p class="muted">📍 ${esc(p.coordenadas_originales)}</p>`:''}${daysVisited.length?`<section class="section"><h3>Se visita en</h3>${daysVisited.map(d=>`<button class="card" data-day="${esc(d.id_dia)}">${esc(d.titulo)} · ${esc(d.fecha)}</button>`).join('')}</section>`:''}`}
function places(){const search=document.getElementById('search')?.value?.toLowerCase()||'';return `<h2>Localizaciones</h2><p class="muted">${db.lugares.filter(p=>p.visible!==false).length} fichas de lugares disponibles.</p><input id="search" class="search" placeholder="Buscar lugares…" value="${esc(search)}"><div class="cards two" id="place-list">${db.lugares.filter(p=>p.visible!==false&&p.nombre.toLowerCase().includes(search)).map(p=>`<button class="card" data-place="${esc(p.id_lugar)}"><h3>${esc(p.nombre)}</h3><span class="muted">${esc(p.categoria||'Lugar')}</span></button>`).join('')}</div>`}
function lodgings(){return `<h2>Alojamientos</h2><p class="muted">Alojamientos en ruta</p><div class="cards">${db.alojamientos.map(a=>`<button class="card" data-lodging="${esc(a.id_alojamiento)}"><div class="card-top">${miniatura([a.miniatura_alojamiento,a.url_imagen],'🛏',a.nombre,'thumb-lodging')}<div class="flex"><h3>${esc(a.nombre)}</h3><p class="muted">${val(a.estado_reserva)} · ${val(a.noches,'Noches sin confirmar')}</p></div><span>›</span></div></button>`).join('')}</div>`}
function lodging(){const a=db.alojamientos.find(x=>x.id_alojamiento===route.lodging);if(!a)return lodgings();const rooms=db.habitaciones.filter(h=>h.id_alojamiento===a.id_alojamiento);return `<button class="back" data-go="lodgings">‹ Alojamientos</button><div class="place-heading">${miniatura([a.miniatura_alojamiento,a.url_imagen],'🛏',a.nombre,'thumb-lodging')}<h2>${esc(a.nombre)}</h2></div><span class="pill">${val(a.estado_reserva)}</span>${a.url_imagen?`<img class="photo" src="${esc(a.url_imagen)}" alt="${esc(a.nombre)}">`:''}<section class="section"><h3>Información</h3><p>Dirección: ${val(a.direccion)}</p><p>Entrada: ${val(a.fecha_entrada)} · Salida: ${val(a.fecha_salida)}</p><p>Teléfono: ${val(a.telefono)}</p>${a.url_mapa?`<a class="button" target="_blank" rel="noopener noreferrer" href="${esc(a.url_mapa)}">Abrir mapa</a>`:''}${a.url_web?`<a class="button secondary" target="_blank" rel="noopener noreferrer" href="${esc(a.url_web)}">Página del alojamiento</a>`:''}</section><section class="section"><h3>Distribución de habitaciones</h3>${rooms.length?rooms.map(r=>`<div class="line"><strong>${esc(r.nombre_habitacion)}</strong><p class="muted">${val(r.tipo_camas)} · ${val(r.viajeros_asignados)}</p></div>`).join(''):'<p class="muted">Pendiente de incorporar las habitaciones y asignaciones.</p>'}</section>`}
function publications(){const ps=db.publicaciones||[];return `<div class="hero"><div class="eyebrow">Guía de lectura · Islandia 2027</div><h1>Publicaciones</h1><p>Ciencia, naturaleza, cultura y consejos para vivir el viaje.</p></div><h2 class="publication-title">Biblioteca de Islandia</h2><div class="publication-grid">${ps.length?ps.map(p=>`<a class="publication-item" href="${esc(p.html)}" aria-label="Leer ${esc(p.titulo)}"><img class="publication-avatar" src="${esc(p.imagen)}" alt="" loading="lazy" onerror="this.style.display='none'"><div class="publication-info"><span class="publication-category">${esc(p.categoria||'Guía y curiosidades')}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.resumen||'Leer la publicación completa')}</p></div><span class="publication-chevron" aria-hidden="true">›</span></a>`).join(''):'<p class="muted">No hay publicaciones disponibles todavía.</p>'}</div>`}
function render(){if(!db)return;const content=!controlVisible(route.tab)?seccionCerrada(route.tab):route.place?place():route.lodging?lodging():route.day?day():route.tab==='lugares'?places():route.tab==='alojamientos'?lodgings():route.tab==='publicaciones'?publications():days();app.innerHTML=`<div class="shell">${renderHeader()}${content}</div>${tabs()}`;window.__islandiaCargada=true;const ver=document.getElementById('toggle-completed');if(ver)ver.onchange=()=>{mostrarCompletadas=ver.checked;render()};
 document.querySelectorAll('[data-visit-check]').forEach(el=>el.onchange=()=>{const v=db.visitas.find(x=>String(x.id_visita)===el.dataset.visitCheck);if(v){marcar(v,el.checked);render()}});
 document.querySelectorAll('[data-visit-place]').forEach(el=>el.onclick=()=>{route.place=el.dataset.visitPlace;render();window.scrollTo(0,0)});
document.querySelectorAll('[data-go-open]').forEach(el=>el.onclick=()=>{route={tab:controlVisible('lugares')?'lugares':controlVisible('publicaciones')?'publicaciones':controlVisible('dias')?'dias':controlVisible('alojamientos')?'alojamientos':route.tab,day:null,place:null,lodging:null};render();window.scrollTo(0,0)});document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{route={tab:el.dataset.tab,day:null,place:null,lodging:null};render();window.scrollTo(0,0)});document.querySelectorAll('[data-day]').forEach(el=>el.onclick=()=>{route.tab='dias';route.day=el.dataset.day;route.place=null;render();window.scrollTo(0,0)});document.querySelectorAll('[data-place]').forEach(el=>el.onclick=()=>{route.place=el.dataset.place;render();window.scrollTo(0,0)});document.querySelectorAll('[data-lodging]').forEach(el=>el.onclick=()=>{route.lodging=el.dataset.lodging;render();window.scrollTo(0,0)});document.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>{if(el.dataset.go==='day')route.place=null;else if(el.dataset.go==='places'){route.place=null;route.day=null;route.tab='lugares'}else if(el.dataset.go==='lodgings')route.lodging=null;else{route.place=null;route.day=null};render();window.scrollTo(0,0)});const input=document.getElementById('search');if(input)input.oninput=()=>{const t=input.value.toLowerCase();document.querySelectorAll('#place-list [data-place]').forEach(c=>c.style.display=c.textContent.toLowerCase().includes(t)?'':'none')};history.replaceState(null,'','#'+(route.place||route.lodging||route.day||route.tab))}
fetch('./datos.json?v=cfd1b0c84276',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('datos.json devolvió HTTP '+r.status);return r.json()}).then(x=>{db=x;render()}).catch(e=>{window.__mostrarError('No se pudieron cargar los datos: '+(e?.message||e));});
;(() => {
  'use strict';
  const titulos = new Set(["Regla de las 3 capas", "Tierra de Hielo y Fuego"].map(s => String(s).replace(/\s+/g, ' ').trim()));
  if (!titulos.size) return;
  const selector = 'h1,h2,h3,h4,h5,h6,a,span,strong,div,p';
  const aplicar = () => {
    if (!document.body) return;
    document.body.querySelectorAll(selector).forEach(el => {
      const texto = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!titulos.has(texto)) return;
      // Preferir el nodo mas interior, evitando pintar contenedores completos.
      if (Array.from(el.children).some(h => titulos.has((h.textContent || '').replace(/\s+/g, ' ').trim()))) return;
      el.classList.add('titulo-publicacion-naranja');
    });
  };
  const iniciar = () => {
    aplicar();
    new MutationObserver(aplicar).observe(document.body, {subtree:true, childList:true, characterData:true});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar, {once:true});
  else iniciar();
})();
