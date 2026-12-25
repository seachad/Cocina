// app.js — DOM, router, PDF, audio, voz, wake lock y modo cocina del recetario Socarrat.
(function () {
  'use strict';

  const RECETAS = window.RECETAS || [];
  const Nucleo = window.Nucleo;
  const Tandas = window.TandasCocina;
  const Sesion = window.SesionCocina;
  const $ = (id) => document.getElementById(id);

  // ---------- 7.1 Estado y persistencia ----------
  const E = { receta: null, comensales: 4, modo: 'ahora', horaComer: '14:30', silencio: false, refresco: null };
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  E.principiante = LS.get('socarrat:principiante', false) === true;
  document.documentElement.classList.toggle('modo-principiante', E.principiante);
  E.silencio = LS.get('socarrat:silencio', false) === true;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function sinMovimiento() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  // ---------- Aviso ----------
  let avisoT = 0;
  function avisar(texto) {
    const a = $('aviso');
    a.textContent = texto;
    a.hidden = false;
    a.style.animation = 'none'; void a.offsetWidth; a.style.animation = '';
    clearTimeout(avisoT);
    avisoT = setTimeout(() => { a.hidden = true; }, 4000);
  }

  // ---------- Ilustraciones SVG ----------
  function svgBogavante(extra) {
    return '<svg viewBox="0 0 200 200" ' + (extra || '') + ' aria-hidden="true">' +
      '<g fill="none" stroke="#FF7A59" stroke-width="3" stroke-linecap="round"><path d="M92 52 C70 30 50 28 34 8"/><path d="M108 52 C130 30 150 28 166 8"/></g>' +
      '<g stroke="#B8321F" stroke-width="3" stroke-linecap="round"><path d="M84 96 L56 112"/><path d="M84 112 L58 130"/><path d="M116 96 L144 112"/><path d="M116 112 L142 130"/></g>' +
      '<g fill="#E2492F" stroke="#B8321F" stroke-width="3">' +
        '<path d="M86 74 C64 70 50 58 48 44" fill="none" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M114 74 C136 70 150 58 152 44" fill="none" stroke-width="9" stroke-linecap="round"/>' +
        '<ellipse cx="46" cy="32" rx="14" ry="24" transform="rotate(-18 46 32)"/>' +
        '<ellipse cx="154" cy="32" rx="14" ry="24" transform="rotate(18 154 32)"/>' +
        '<ellipse cx="100" cy="78" rx="21" ry="28"/>' +
        '<ellipse cx="100" cy="112" rx="19" ry="10"/><ellipse cx="100" cy="127" rx="18" ry="10"/><ellipse cx="100" cy="141" rx="16" ry="9"/><ellipse cx="100" cy="154" rx="14" ry="8"/>' +
        '<ellipse cx="86" cy="172" rx="8" ry="13" transform="rotate(12 86 172)"/><ellipse cx="114" cy="172" rx="8" ry="13" transform="rotate(-12 114 172)"/><ellipse cx="100" cy="174" rx="8" ry="14"/>' +
      '</g>' +
      '<path d="M46 12 L46 34 M154 12 L154 34" stroke="#B8321F" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="92" cy="70" rx="6" ry="12" fill="#FF7A59" opacity=".5"/>' +
      '<circle cx="92" cy="56" r="3.5" fill="#071722"/><circle cx="108" cy="56" r="3.5" fill="#071722"/>' +
      '</svg>';
  }

  function svgHeroe() {
    let puntos = '';
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      const x = 200 + Math.cos(a) * 138 * r, y = 172 + Math.sin(a) * 82 * r;
      puntos += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (2 + rnd() * 2.2).toFixed(1) + '" fill="' + (rnd() > .3 ? '#F4A81D' : '#FFD27A') + '"/>';
    }
    return '<svg class="heroe-svg subir-escala" style="--i:0" viewBox="0 0 400 300" role="img" aria-label="Paellera con arroz y un bogavante">' +
      '<ellipse cx="200" cy="262" rx="150" ry="16" fill="rgba(0,0,0,.35)"/>' +
      '<ellipse cx="22" cy="172" rx="22" ry="10" fill="#1C1917" stroke="#3A332E" stroke-width="3"/><ellipse cx="378" cy="172" rx="22" ry="10" fill="#1C1917" stroke="#3A332E" stroke-width="3"/>' +
      '<ellipse cx="200" cy="172" rx="178" ry="104" fill="#1C1917" stroke="#3A332E" stroke-width="4"/>' +
      '<ellipse cx="200" cy="172" rx="150" ry="88" fill="#2a2118"/>' + puntos +
      '<g transform="translate(142 114) scale(.58)">' + svgBogavante('width="200" height="200"').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>' +
      '<g class="vapor"><path d="M150 96 C138 82 162 72 150 56"/><path d="M200 90 C188 76 212 66 200 50"/><path d="M250 96 C238 82 262 72 250 56"/></g>' +
      '</svg>';
  }

  function svgGuiso(tipo, extra) {
    const paella = tipo === 'paella';
    let ingredientes = '';
    for (let i = 0; i < 24; i++) {
      const angulo = i * 2.4, radio = 12 + Math.sqrt(i / 24) * 54;
      const x = 100 + Math.cos(angulo) * radio, y = 105 + Math.sin(angulo) * radio * .52;
      ingredientes += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (paella ? 5 : 7) + '" ry="4" fill="' + (paella ? '#FFD27A' : tipo === 'fabada' ? '#EEE0B9' : '#E4BA70') + '"/>';
    }
    return '<svg viewBox="0 0 200 200" ' + (extra || '') + ' aria-hidden="true"><path d="M28 106H10V125H32M172 106H190V125H168" fill="none" stroke="#A9BFC8" stroke-width="7" stroke-linejoin="round"/><path d="M28 104Q28 169 100 170Q172 169 172 104" fill="#1C1917" stroke="#3A332E" stroke-width="4"/><ellipse cx="100" cy="104" rx="73" ry="43" fill="' + (paella ? '#9D641D' : '#98512D') + '" stroke="#3A332E" stroke-width="5"/>' + ingredientes + '<path d="M64 90l20 10M115 119l22-12" stroke="' + (paella ? '#A7B84A' : '#E2492F') + '" stroke-width="12" stroke-linecap="round"/><g class="vapor"><path d="M70 57Q58 45 70 30"/><path d="M100 52Q88 40 100 25"/><path d="M130 57Q118 45 130 30"/></g></svg>';
  }
  /**
   * Dibuja una fuente de pescado o carne. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {string} tipo - Plato que determina la ilustración.
   * @param {string} extra - Atributos adicionales del SVG.
   * @returns {string} Ilustración SVG.
   >>> svgAsado('rodaballo', '')
   */
  function svgAsado(tipo, extra) {
    const pescado = tipo === 'rodaballo';
    const plato = pescado
      ? '<path d="M35 105 Q63 53 137 88 L164 69 L158 103 L164 136 L137 119 Q64 153 35 105Z" fill="#D5CBB2" stroke="#A99C81" stroke-width="4"/><circle cx="57" cy="100" r="4" fill="#071722"/><path d="M84 84 Q104 104 84 125 M103 80 Q123 104 103 128" fill="none" stroke="#A99C81" stroke-width="3"/>'
      : '<path d="M51 122 Q35 109 48 83 Q62 57 107 70 Q132 77 137 97 Q140 116 117 129 Q81 144 51 122Z" fill="#C87535" stroke="#98512D" stroke-width="4"/><path d="M127 98 L153 93 L159 85 M152 93 L161 100" fill="none" stroke="#EAD8B4" stroke-width="9" stroke-linecap="round"/><path d="M62 91 Q75 79 94 82" fill="none" stroke="#F0AD61" stroke-width="5" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 200 200" ' + (extra || '') + ' aria-hidden="true"><ellipse cx="100" cy="112" rx="87" ry="58" fill="#D8E1DA" stroke="#A9BFC8" stroke-width="4"/><ellipse cx="100" cy="112" rx="75" ry="47" fill="#F3E5C4"/><g fill="#E6B650"><ellipse cx="55" cy="139" rx="15" ry="8"/><ellipse cx="145" cy="128" rx="15" ry="8"/><ellipse cx="121" cy="147" rx="13" ry="7"/></g>' + plato + '<path d="M46 67 Q55 52 65 66 M144 145 Q152 132 163 143" fill="none" stroke="#A7B84A" stroke-width="6" stroke-linecap="round"/></svg>';
  }
  function svgPostre(extra) { return '<svg viewBox="0 0 200 200" '+(extra||'')+' aria-hidden="true"><ellipse cx="100" cy="155" rx="80" ry="18" fill="#A9BFC8"/><path d="M40 140V92L150 60L161 139Z" fill="#D9AF6D" stroke="#98512D" stroke-width="4"/><path d="M40 92L150 60L161 93L47 117Z" fill="#EEE0B9"/><path d="M40 128L160 112" stroke="#E2492F" stroke-width="9"/><circle cx="115" cy="72" r="13" fill="#E2492F"/><path d="M115 61Q124 44 132 51" fill="none" stroke="#A7B84A" stroke-width="5"/></svg>'; }
  const ILUSTRACIONES = { bogavante: svgBogavante, cocido: (extra) => svgGuiso('cocido', extra), paella: (extra) => svgGuiso('paella', extra), fabada: (extra) => svgGuiso('fabada', extra), verdura: (extra) => svgGuiso('verdura', extra), postre: svgPostre, lentejas: (extra) => svgGuiso('lentejas', extra), pollo: (extra) => svgAsado('pollo', extra), rodaballo: (extra) => svgAsado('rodaballo', extra), cordero: (extra) => svgAsado('cordero', extra) };
  function ilustracion(clave, extra) { return (ILUSTRACIONES[clave] || svgBogavante)(extra); }

  // ---------- 7.2 Router ----------
  function limpiarRefresco() { if (E.refresco) { clearInterval(E.refresco); E.refresco = null; } }

  function router() {
    const token = location.hash.slice(1) || 'inicio';
    if (!$('cocina').hidden) cerrarCocina(true);
    limpiarRefresco();
    let r = null;
    if (token !== 'inicio' && token !== 'especias') {
      r = RECETAS.find((x) => x.id === token) || null;
      if (!r) { location.replace('#inicio'); return; }
    }
    window.scrollTo(0, 0);
    if (token === 'especias') { renderEspecias(); document.title = 'Especias · SOCARRAT'; }
    else if (r) { renderReceta(r); document.title = r.nombre + ' · SOCARRAT'; }
    else { renderInicio(); document.title = 'SOCARRAT · Cocina paso a paso'; }
    try { $('app').focus({ preventScroll: true }); } catch (e) { /* ignorar */ }
  }

  function iconoEspecia(tipo) {
    const trazos={
      aroma:'<path d="M8 20c-4-4 4-5 0-9M16 20c-4-4 4-5 0-9M12 12c-4-4 4-5 0-9"/>',
      cantidad:'<ellipse cx="16" cy="7" rx="4" ry="5" transform="rotate(40 16 7)"/><path d="m13 11-9 10"/>',
      momento:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
      bote:'<path d="M8 3h8v4H8zM8 7l-2 4v9h12v-9l-2-4M6 13h12M6 17h12"/>'
    };
    return '<svg class="icono-especia" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+trazos[tipo]+'</svg>';
  }

  function renderEspecias() {
    $('app').onclick=null;
    const grupos=window.GUIA_ESPECIAS;
    $('app').innerHTML='<div class="vista contenedor guia-especias"><a class="volver" href="#inicio">‹ Recetas</a><header><p class="etiqueta">La despensa de SOCARRAT</p><h1>Especias</h1><p>Qué le va bien a cada plato, por qué combina y cómo usarlo.</p><p>Incluimos también hierbas aromáticas y mezclas, indicadas en cada ficha. Son ideas para probar, no reglas cerradas.</p></header>'+
    '<nav class="chips" aria-label="Grupos de alimentos">'+grupos.map(g=>'<a class="chip tag" href="#especias" data-grupo="'+esc(g.id)+'">'+esc(g.nombre)+'</a>').join('')+'</nav>'+
    '<aside class="panel consejo-especias"><h2>Empieza con poco</h2><p>Las cantidades son un punto de partida para <strong>4 raciones</strong>. Elige una o dos recomendaciones por plato; no sumes todas las dosis. Prueba antes de añadir más: la frescura y la molienda cambian la intensidad.</p><p>Las especias molidas se queman con facilidad: caliéntalas brevemente a fuego suave y añade líquido. Las hierbas frescas delicadas conservan mejor su aroma si las añades al final. Guarda los botes cerrados, lejos de luz, humedad y calor.</p></aside>'+
    grupos.map(g=>'<section class="grupo-especias" id="especias-'+esc(g.id)+'" tabindex="-1"><h2>'+esc(g.nombre)+'</h2><p>'+esc(g.intro)+'</p><div class="rejilla">'+g.especias.map(e=>'<article class="tarjeta ficha-especia"><h3><span class="emblema-especia">'+iconoEspecia('bote')+'</span>'+esc(e[0])+'</h3><dl><dt>'+iconoEspecia('cantidad')+'Cantidad para empezar</dt><dd>'+esc(TonoSocarrat.llano(e[2]))+'</dd><dt>'+iconoEspecia('momento')+'Cuándo añadirla</dt><dd>'+esc(TonoSocarrat.llano(e[3]))+'</dd></dl><details class="explicacion"><summary>Ver detalle · por qué combina</summary><p>'+esc(TonoSocarrat.explicar(e[1],'especia'))+'</p></details><button type="button" class="btn btn-sec" data-cuenta-especia>🔊 Cuéntamelo</button></article>').join('')+'</div><a class="btn btn-sec" href="#'+esc(g.receta)+'">Pruébalo: '+esc(RECETAS.find(r=>r.id===g.receta).nombre)+'</a></section>').join('')+
    '<footer class="pie"><p>Guía culinaria de Socarrat. Combinaciones sugeridas y dosis orientativas.</p><p>Para ampliar: <a href="https://www.udel.edu/academics/colleges/canr/cooperative-extension/fact-sheets/herbs-spices-what-goes-with-what-food/" target="_blank" rel="noopener">combinaciones de hierbas y especias · Universidad de Delaware</a> · <a href="https://www.bbcgoodfood.com/howto/guide/how-use-storecupboard-spices" target="_blank" rel="noopener">cómo cocinar con especias · Good Food</a></p><a href="#inicio">Volver al recetario</a></footer></div>';
    $('app').onclick=(e)=>{const enlace=e.target.closest('[data-grupo]');if(!enlace)return;e.preventDefault();const destino=$('especias-'+enlace.dataset.grupo);destino.scrollIntoView({behavior:sinMovimiento()?'auto':'smooth',block:'start'});destino.focus({preventScroll:true});};
  }

  // ---------- Catálogo, etiquetas y menús ----------
  const Catalogo = window.Catalogo;
  const seleccion = {};
  let consulta = '';
  let limite = 18;
  function etiquetas(r) {
    return Object.keys(Catalogo.categorias).flatMap(k => Catalogo.valores(r,k).map(v =>
      '<button type="button" class="chip tag" data-categoria="'+esc(k)+'" data-valor="'+esc(v)+'" aria-pressed="'+Boolean(seleccion[k]?.includes(v))+'" aria-label="'+esc(Catalogo.categorias[k]+': '+v)+'">'+esc(v)+'</button>')).join('');
  }
  function tarjeta(r) {
    return '<article class="tarjeta" style="--color-receta:'+esc(r.color)+'"><a class="tarjeta-enlace" href="#'+esc(r.id)+'"><div class="tarjeta-mini">'+ilustracion(r.ilustracion)+'</div><h2>'+esc(r.nombre)+'</h2></a><p>'+esc(TonoSocarrat.llano(r.subtitulo))+'</p><details class="etiquetas-receta"><summary><span class="etiquetas-abrir">Ver etiquetas</span><span class="etiquetas-cerrar">Ocultar etiquetas</span><span class="sr-only"> de '+esc(r.nombre)+'</span></summary><div class="chips">'+etiquetas(r)+'</div></details><p class="energia">≈ '+r.kcalPorRacion+' kcal / ración · '+esc(Nucleo.formatoDuracion(Nucleo.duracionTotal(r)))+'</p><button class="btn btn-sec" type="button" data-cuenta-receta="'+esc(r.id)+'">🔊 Cuéntamelo<span class="sr-only">: '+esc(r.nombre)+'</span></button></article>';
  }
  function manejarEtiqueta(evento) {
    const b=evento.target.closest('button[data-categoria]');
    if(!b)return;
    const k=b.dataset.categoria,v=b.dataset.valor;
    seleccion[k]=seleccion[k]||[];
    seleccion[k]=seleccion[k].includes(v)?seleccion[k].filter(x=>x!==v):seleccion[k].concat(v);
    limite=18;
    if(location.hash && location.hash!=='#inicio') { location.hash='inicio'; return; }
    actualizarCatalogo();
  }
  function renderInicio() {
    const facetas=Object.entries(Catalogo.categorias).map(([k,nombre])=>{
      const valores=[...new Set(RECETAS.flatMap(r=>Catalogo.valores(r,k)))].sort((a,b)=>a.localeCompare(b,'es'));
      return '<details class="faceta"><summary>'+esc(nombre)+'</summary><div class="chips">'+valores.map(v=>'<button type="button" class="chip tag" data-categoria="'+k+'" data-valor="'+esc(v)+'" aria-pressed="false">'+esc(v)+'</button>').join('')+'</div></details>';
    }).join('');
    $('app').innerHTML='<div class="vista contenedor"><header class="heroe">'+svgHeroe()+'<h1 class="titulo-marca">SOCARRAT</h1><p class="submarca">Cocina fácil, te guste cocinar o no</p><p class="lema">Prepara la comida a tu ritmo.</p><p class="promesa">Para quien empieza, quien ya cocina y quien prefiere dedicarle el tiempo justo. Recetas claras, preparación por tandas y horarios que se adaptan a ti.</p></header>'+
      '<aside class="acceso-especias"><div><h2>Especias</h2><p>Para carnes, pescados, sopas y mucho más: qué usar y por qué.</p></div><a class="btn btn-sec" href="#especias">Explorar especias</a></aside>'+
      '<section class="buscador" aria-label="Buscar recetas"><label for="buscar-receta">¿Qué te apetece cocinar?</label><input id="buscar-receta" type="search" placeholder="Receta, ingrediente, país, ocasión…" autocomplete="off" aria-controls="lista-recetas" value="'+esc(consulta)+'"></section>'+
      '<details class="filtros" aria-label="Filtrar por etiquetas"><summary>Encuentra tu receta</summary><p>Activa o desactiva etiquetas. En cada grupo se combinan con «o»; entre grupos, con «y».</p><div class="facetas">'+facetas+'</div><div id="filtros-activos" class="chips"></div><button id="limpiar-filtros" class="btn btn-sec" type="button">Limpiar búsqueda</button><p id="frase-busqueda" class="frase-busqueda" role="status" aria-live="polite"></p></details>'+
      '<details class="menu-panel"><summary>Construye tu menú</summary><p>Entrante + plato principal + postre para una persona. Usa los filtros de país, región, ocasión, dificultad, tiempo y salud. El texto, ingrediente y tipo de plato solo filtran el catálogo.</p><p>Vegano excluye productos animales; vegetariano admite también recetas veganas; pescetariano admite ambas. Carnívoro elige un principal con carne y permite entrantes y postres sin carne. El tiempo seleccionado se aplica a cada plato.</p><button id="generar-menu" class="btn" type="button">Generar menú</button><div id="menu-resultado" aria-live="polite"></div></details>'+
      '<details class="nota-nutricion"><summary>Cómo leer salud y calorías</summary><p>Calorías aproximadas por ración de la receta base, incluidos aceite y acompañamientos indicados. Las recetas añadidas suman cantidades comestibles con valores energéticos genéricos y redondean a 10 kcal; las 8 originales conservan una estimación editorial. Pueden variar según marca, parte comestible y preparación. Cambiar comensales mantiene aproximadamente las kcal por persona.</p><p>Clasificación editorial, no una puntuación clínica: equilibrado prioriza vegetales, legumbres, fruta o pescado y poco azúcar añadido; moderado recoge platos más densos o con mayor proporción de harinas refinadas o grasas; ocasional identifica dulces ricos en azúcar o platos con carnes procesadas o grasas abundantes. No se deduce la salud solo de las calorías.</p><p>Criterios inspirados en las <a href="https://www.aesan.gob.es/es/nutricion/recomendaciones-dieteticas" target="_blank" rel="noopener">recomendaciones generales de AESAN</a>; AESAN no ha evaluado estas recetas. Carnívoro significa «contiene carne», no dieta exclusivamente animal. País y región indican tradición o inspiración; las ocasiones son sugerencias.</p></details>'+
      '<p id="resultados-recetas"></p><div id="lista-recetas" class="rejilla"></div><p id="sin-resultados" class="sin-resultados" hidden>No hay coincidencias. Desactiva alguna etiqueta o cambia el texto.</p><button id="ver-mas" class="btn btn-sec" type="button">Mostrar más recetas</button><footer class="pie">SOCARRAT · '+RECETAS.length+' recetas<br>Propietario: Fernando Garcia Varela · Versión 1.3.2<br>Última actualización: <time datetime="2026-12-25">25/12/2026</time></footer></div>';
    $('app').onclick=manejarEtiqueta;
    $('buscar-receta').addEventListener('input',()=>{consulta=$('buscar-receta').value;limite=18;actualizarCatalogo();});
    $('limpiar-filtros').addEventListener('click',()=>{Object.keys(seleccion).forEach(k=>delete seleccion[k]);consulta='';$('buscar-receta').value='';limite=18;actualizarCatalogo();});
    $('ver-mas').addEventListener('click',()=>{limite+=18;actualizarCatalogo(false);});
    $('generar-menu').addEventListener('click',()=>{
      const menu=Catalogo.menu(RECETAS,seleccion);
      $('menu-resultado').innerHTML=menu.faltan.length?'<p>No hay un menú completo con estos filtros. Faltan: '+esc(menu.faltan.join(', '))+'. Desactiva alguna etiqueta y vuelve a generar.</p>':'<ol class="menu-platos">'+menu.platos.map(r=>'<li><strong>'+esc(r.tipo==='Principal'?'Plato principal':r.tipo)+'</strong><a href="#'+esc(r.id)+'">'+esc(r.nombre)+'</a><span>≈ '+r.kcalPorRacion+' kcal · '+esc(Nucleo.formatoDuracion(Nucleo.duracionTotal(r)))+'</span></li>').join('')+'</ol><p><strong>≈ '+menu.kcal+' kcal por persona</strong> · '+esc(Nucleo.formatoDuracion(menu.minutos*60))+' si se preparan uno detrás de otro, incluidos reposos y enfriados.</p>';
    });
    actualizarCatalogo();
  }
  function actualizarCatalogo(invalidarMenu=true) {
    const resultados=RECETAS.filter(r=>Catalogo.coincide(r,seleccion,consulta));
    $('lista-recetas').innerHTML=resultados.slice(0,limite).map(tarjeta).join('');
    $('filtros-activos').innerHTML=Object.keys(Catalogo.categorias).flatMap(k=>(seleccion[k]||[]).map(v=>'<button type="button" class="chip tag" data-categoria="'+k+'" data-valor="'+esc(v)+'" aria-pressed="true" aria-label="Quitar '+esc(Catalogo.categorias[k]+': '+v)+'">'+esc(Catalogo.categorias[k]+': '+v)+' ×</button>')).join('');
    $('app').querySelectorAll('button[data-categoria]').forEach(b=>b.setAttribute('aria-pressed',Boolean(seleccion[b.dataset.categoria]?.includes(b.dataset.valor))));
    $('frase-busqueda').textContent=Catalogo.frase(seleccion,consulta)+' '+resultados.length+(resultados.length===1?' receta coincide.':' recetas coinciden.');
    $('resultados-recetas').textContent=resultados.length===1?'1 receta encontrada':'Mostrando '+Math.min(limite,resultados.length)+' de '+resultados.length+' recetas';
    const vacio=resultados.length===0;
    $('resultados-recetas').hidden=vacio;
    $('lista-recetas').hidden=vacio;
    $('sin-resultados').hidden=!vacio;
    if(vacio)$('sin-resultados').textContent=Catalogo.sinResultados(RECETAS,seleccion,consulta);
    $('ver-mas').hidden=resultados.length<=limite;
    if(invalidarMenu) $('menu-resultado').innerHTML='';
  }

  // ---------- 7.4 Receta ----------
  const ICONO_DOC = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>';
  const ICONO_MENOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const ICONO_MAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>';

  function acotarComensales(v) {
    v = Math.round(Number(v));
    if (!isFinite(v)) return 4;
    return Math.min(12, Math.max(1, v));
  }

  function horaDefectoComer(r) {
    const cuarto = 15 * 60000;
    const t = Date.now() + Nucleo.duracionTotal(r) * 1000;
    return Nucleo.formatoHora(new Date(Math.ceil(t / cuarto) * cuarto));
  }

  /**
   * Identifica el progreso local de una receta. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {string} id - Identificador estable de la receta.
   * @returns {string} Clave de almacenamiento del navegador.
   >>> claveSesion('arroz-con-bogavante')
   */
  function claveSesion(id) { return 'socarrat:cocina:' + id; }

  /**
   * Formatea una fecha para el selector local. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {number|null} ms - Instante en milisegundos, o null si no hay hora de vuelta.
   * @returns {string} Fecha local compatible con datetime-local.
   >>> fechaLocal(Date.now())
   */
  function fechaLocal(ms) {
    if (!Number.isFinite(ms)) return '';
    const d = new Date(ms);
    if (!Number.isFinite(d.getTime())) return '';
    return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  /**
   * Presenta el punto de parada previsto. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {object} receta - Receta original con un plan de tandas revisado.
   * @returns {string} Selector y explicación del plan.
   >>> planTandasHTML(RECETAS[0])
   */
  function planTandasHTML(receta) {
    const plan = Tandas.plan(receta);
    if (!plan.disponible) return '<details class="panel plan-previo"><summary>Preparar con antelación</summary><p>' + esc(plan.ahora || 'Puedes dejar los ingredientes medidos y los utensilios preparados. Conserva los productos perecederos en la nevera hasta usarlos.') + '</p><p>La cocción guiada de este plato se hace seguida.</p></details>';
    return '<section class="panel panel-tandas" aria-labelledby="h-tandas"><h2 id="h-tandas">Organiza la cocina</h2>' +
      '<div class="segmentado"><button id="cocinar-seguido" type="button" aria-pressed="' + !E.enTandas + '">Del tirón</button><button id="cocinar-tandas" type="button" aria-pressed="' + E.enTandas + '">Por tandas</button></div>' +
      '<div id="plan-tandas"' + (E.enTandas ? '' : ' hidden') + '><p class="tandas-intro">' + esc(plan.titulo) + '</p><div class="tandas-dos"><div><h3>Ahora</h3><p>' + esc(plan.ahora) + '</p></div><div><h3>Al volver</h3><p>' + esc(plan.despues) + '</p></div></div>' +
      '<label class="vuelta-label" for="hora-vuelta">Hora de vuelta (opcional)</label><input id="hora-vuelta" type="datetime-local" value="' + fechaLocal(E.vueltaMs) + '"><p class="nota">Si no sabes cuándo volverás, déjalo vacío. El horario se calculará al retomar.</p>' +
      '<details class="conservar-tanda"><summary>Cómo guardar la preparación</summary><p>' + esc(plan.conservacion) + '</p><p>' + (plan.fuentes || []).map(f => '<a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">' + esc(f.titulo) + '</a>').join(' · ') + '</p></details></div></section>';
  }

  /**
   * Muestra cuatro maridajes adecuados al plato. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {object} receta - Receta que determina el estilo de vino.
   * @returns {string} Fichas por presupuesto, precio y fuente.
   >>> maridajesHTML(RECETAS[0])
   */
  function maridajesHTML(receta) {
    const vinos = window.Maridajes.paraReceta(receta);
    return '<section class="panel maridajes" aria-labelledby="h-vinos"><h2 id="h-vinos">Vinos para acompañar</h2><p class="nota">Precios orientativos en España, sin envío. La ficha indica el tamaño de la botella. Pueden variar según la tienda y la añada.</p><div class="vinos-rejilla">' + vinos.map(v => {
      const nivel = window.Maridajes.niveles.find(n => n.id === v.nivel);
      return '<article class="vino-ficha"><p class="vino-nivel">' + esc(nivel ? nivel.nombre : v.nivel) + '</p><h3>' + esc(v.nombre) + '</h3><p class="vino-precio">' + esc(v.precioTexto) + '</p><p class="vino-tipo">' + esc(v.tipo) + (v.zona ? ' · ' + esc(v.zona) : '') + '</p><p>' + esc(v.motivo) + '</p><a href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">Referencia de precio<span class="sr-only"> de ' + esc(v.nombre) + '</span></a></article>';
    }).join('') + '</div><p class="nota">Maridajes editoriales · Referencias de precio revisadas el 20/12/2026.</p></section>';
  }

  /**
   * Prepara receta, configuración y progreso recuperable. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {object} r - Receta original del catálogo.
   >>> renderReceta(RECETAS[0])
   */
  function renderReceta(r) {
    limpiarRefresco();
    $('app').onclick=manejarEtiqueta;
    E.base = r;
    const guardada = LS.get(claveSesion(r.id), null);
    const preferencia = LS.get('socarrat:plan:' + r.id, {}) || {};
    E.comensales = acotarComensales(guardada?.config?.comensales || LS.get('socarrat:comensales:' + r.id, 4));
    E.enTandas = Tandas.plan(r).disponible && (guardada?.config?.enTandas ?? preferencia.enTandas ?? false) === true;
    E.vueltaMs = guardada?.config?.vueltaMs ?? preferencia.vueltaMs ?? null;
    if (!Number.isFinite(E.vueltaMs) || !Number.isFinite(new Date(E.vueltaMs).getTime())) E.vueltaMs = null;
    E.receta = E.enTandas ? Tandas.preparar(r, E.comensales) : r;
    E.sesion = Sesion.restaurar(guardada, E.receta, Date.now());
    if (guardada && !E.sesion) LS.set(claveSesion(r.id), null);
    r = E.receta;
    E.modo = 'ahora';
    E.horaComer = horaDefectoComer(r);
    const total = Nucleo.duracionTotal(r);

    const corte = r.pasos.findIndex(p => p.id === r.pausaTrasPasoId);
    const prep = r.pasos.map((p, i) => ({ p, i })).filter((x) => E.enTandas ? x.i <= corte : x.p.fase === 'preparacion');
    const ejec = r.pasos.map((p, i) => ({ p, i })).filter((x) => E.enTandas ? x.i > corte : x.p.fase === 'ejecucion');
    const durFase = (lista) => lista.reduce((a, x) => a + Nucleo.duracionPaso(x.p), 0);
    const bloque = (titulo, lista, cls) =>
      '<div class="fase"><div class="fase-cab"><h3>' + titulo + '</h3><span class="chip">' + esc(Nucleo.formatoDuracion(durFase(lista))) + '</span></div>' +
      '<ol class="linea ' + cls + '">' + lista.map((x) => pasoHTML(x.p, x.i)).join('') + '</ol></div>';

    $('app').innerHTML =
      '<div class="receta vista">' +
        '<header class="receta-cab">' +
          '<a class="volver" href="#inicio">‹ Recetas</a>' +
          '<div class="ilu">' + ilustracion(r.ilustracion, 'class="ilu-svg" width="200" height="200"') + '</div>' +
          '<h1>' + esc(r.nombre) + '</h1><p class="subtitulo">' + esc(TonoSocarrat.llano(r.subtitulo)) + '</p>' +
          '<div class="chips etiquetas-receta">'+etiquetas(r)+'</div><p class="energia">≈ '+r.kcalPorRacion+' kcal por ración · estimación orientativa</p><details class="detalle-nutricion"><summary>Sobre esta estimación</summary><p>'+esc(r.nutricionMetodo)+' El perfil de salud es una clasificación editorial, no clínica.</p></details>' +
          '<div class="chips"><span class="chip" data-total-receta>' + esc(Nucleo.formatoDuracion(total)) + '</span><span class="chip">' + esc(r.dificultad) + '</span><span class="chip">' + r.pasos.length + ' pasos</span></div>' +
        '</header>' +
        '<section id="sesion-guardada" class="panel sesion-guardada" hidden><h2>Tu cocina está guardada</h2><p id="sesion-resumen"></p><div class="acciones"><button id="retomar-guardada" class="btn" type="button">Continuar cocina</button><button id="descartar-guardada" class="btn btn-sec" type="button">Empezar de nuevo</button></div><p id="sesion-nota" class="nota">El progreso se guarda en este navegador.</p></section>' +
        planTandasHTML(E.base) +
        '<section class="panel selector-principiante" aria-label="Nivel de ayuda"><label for="modo-principiante"><input id="modo-principiante" type="checkbox" '+(E.principiante?'checked':'')+'> <strong>Lectura detallada</strong> · Leer las explicaciones «Para tontos»</label><p>Activa esta opción para escuchar también las explicaciones de cada paso.</p>'+guiaPrincipiante()+'<div class="ajustes-voz"><label for="voz-espanola">Voz en español</label><select id="voz-espanola"></select><button id="probar-voz" type="button" class="btn btn-sec">Cuéntamelo · probar voz</button><button type="button" class="btn btn-sec" data-reintentar-voz>Probar voz alternativa</button><button type="button" class="btn btn-sec" data-parar-voz>Parar voz</button><p id="estado-voz" role="status"></p><a class="btn btn-sec" href="ayuda-voz.html" target="_blank" rel="noopener">¿No se oye? · iPhone y Windows</a></div></section>' +
        '<div class="receta-cols">' +
          '<section class="panel comensales p-com" aria-label="Comensales">' +
            '<span class="etiqueta">¿Para cuántos?</span>' +
            '<div class="comensales-fila">' +
              '<button id="menos" class="stepper" aria-label="Un comensal menos">' + ICONO_MENOS + '</button>' +
              '<div id="num" class="num-comensales" aria-live="polite">' + E.comensales + '</div>' +
              '<button id="mas" class="stepper" aria-label="Un comensal más">' + ICONO_MAS + '</button>' +
            '</div>' +
            '<span class="etiqueta">comensales</span>' +
            '<div id="aviso-muchos" class="aviso-muchos" hidden></div>' +
          '</section>' +
          '<section class="panel p-ing" aria-labelledby="h-ing">' +
            '<h2 id="h-ing">Ingredientes</h2><p class="nota-alternativas">Abre «¿Te falta…?» para consultar sustituciones. Las calorías corresponden a la receta original.</p><div id="ing-lista"></div>' +
            '<div class="acciones"><button id="btn-pdf" class="btn btn-sec btn-ancho">' + ICONO_DOC + '<span id="btn-pdf-txt">Descargar lista de la compra (PDF)</span></button></div>' +
            '<details class="antes"><summary>Antes de empezar</summary><ul>' + r.antesDeEmpezar.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></details>' +
          '</section>' +
          '<section class="panel p-hor" aria-labelledby="h-hor">' +
            '<h2 id="h-hor">Horario</h2>' +
            '<div class="segmentado"><button id="modo-ahora" aria-pressed="true">Empezar ahora</button><button id="modo-comer" aria-pressed="false">Quiero comer a las</button></div>' +
            '<input id="hora-input" class="hora-input" type="time" step="300" value="' + esc(E.horaComer) + '" aria-label="Hora de comer" hidden>' +
            '<p id="resumen" class="resumen-horario"></p>' +
            '<div id="no-llegas" class="no-llegas" hidden></div>' +
          '</section>' +
        '</div>' +
        maridajesHTML(E.base) +
        '<section class="pasos-sec"><h2>Paso a paso</h2>' + bloque(E.enTandas ? 'Primera tanda · preparar y guardar' : 'Preparación previa', prep, 'prep') + bloque(E.enTandas ? 'Segunda tanda · terminar' : 'Ejecución', ejec, 'ej') + '</section>' +
      '</div>' +
      '<div class="barra-comenzar"><button id="btn-comenzar" class="btn">Comenzar</button><small id="barra-fin"></small></div>';

    $('modo-principiante').addEventListener('change', (ev) => { E.principiante=ev.target.checked; LS.set('socarrat:principiante',E.principiante); document.documentElement.classList.toggle('modo-principiante',E.principiante); });
    prepararVoces();
    $('voz-espanola').addEventListener('change',ev=>{LS.set('socarrat:voz',ev.target.value);lector.seleccionar(ev.target.value);});
    $('probar-voz').addEventListener('click',()=>{activarVoz();lector.decir('Hola. Vamos a cocinar paso a paso. Pon el fuego al cinco y añade una cucharada de aceite.');});
    $('menos').addEventListener('click', () => cambiarComensales(-1));
    $('mas').addEventListener('click', () => cambiarComensales(1));
    $('modo-ahora').addEventListener('click', () => setModo('ahora'));
    $('modo-comer').addEventListener('click', () => setModo('comer'));
    $('hora-input').addEventListener('input', (ev) => { if (ev.target.value) { E.horaComer = ev.target.value; actualizarHorario(); } });
    $('btn-pdf').addEventListener('click', descargarPDF);
    $('btn-comenzar').addEventListener('click', comenzar);
    $('retomar-guardada').addEventListener('click', () => comenzar());
    $('descartar-guardada').addEventListener('click', descartarSesion);
    if ($('cocinar-seguido')) {
      $('cocinar-seguido').addEventListener('click', () => elegirTandas(false));
      $('cocinar-tandas').addEventListener('click', () => elegirTandas(true));
      $('hora-vuelta').addEventListener('change', () => {
        const vuelta = new Date($('hora-vuelta').value).getTime();
        E.vueltaMs = Number.isFinite(vuelta) ? vuelta : null;
        LS.set('socarrat:plan:' + E.base.id, { enTandas: E.enTandas, vueltaMs: E.vueltaMs });
        actualizarHorario();
      });
    }

    pintarIngredientesBase();
    actualizarIngredientes(false, 0);
    actualizarControlesComensales();
    actualizarSesionBanner();
    actualizarHorario();
    E.refresco = setInterval(actualizarHorario, 30000);
  }

  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-cuenta-receta],[data-cuenta-paso],[data-cuenta-detalle],[data-desde-paso],[data-parar-voz],[data-cuenta-especia],[data-reintentar-voz]');if(!b)return;
    if(b.hasAttribute('data-reintentar-voz')){
      activarVoz();
      lector.seleccionar(window.VozEspanola.SISTEMA);
      LS.set('socarrat:voz',window.VozEspanola.SISTEMA);
      prepararVoces();
      lector.reintentar();
      return;
    }
    if(b.hasAttribute('data-parar-voz')){lector.callar();$('lectura-estado').textContent='';for(const id of ['estado-voz','ck-estado-voz'])if($(id))$(id).textContent='Lectura parada.';return;}
    if(b.hasAttribute('data-desde-paso')){comenzar(Number(b.dataset.desdePaso));return;}
    let texto='';
    if(b.dataset.cuentaReceta){
      const base=RECETAS.find(r=>r.id===b.dataset.cuentaReceta);
      texto=base.nombre+'. '+TonoSocarrat.llano(base.subtitulo)+' Tiempo estimado: '+Nucleo.formatoDuracionVoz(Nucleo.duracionTotal(base))+'.';
    }else if(b.hasAttribute('data-cuenta-especia'))texto=b.closest('.ficha-especia').textContent.replace(/🔊 Cuéntamelo/g,'').replace(/Ver detalle · por qué combina/g,'Por qué combina: ');
    else {const k=Number(b.dataset.cuentaPaso??b.dataset.cuentaDetalle);const p=E.receta.pasos[k];texto=b.hasAttribute('data-cuenta-detalle')?narrarPaso(E.receta,p):p.titulo+'. '+TonoSocarrat.explicar(p.texto);}
    activarVoz();lector.decir(texto);
  });

  function guiaPrincipiante() {
    return '<details class="guia-principiante"><summary>Medidas caseras y cómo usar la placa</summary><h3>Medir con un vaso</h3><p>Usaremos un <strong>vaso de 250 ml</strong>. Para comprobar su capacidad, vacía una botella de agua de 500 ml en dos vasos idénticos, reparte hasta que tengan el mismo nivel y marca ese nivel. Cada marca son 250 ml. Una botella de 1 litro llena cuatro de esos vasos.</p><p><strong>Cucharada = 15 ml · cucharadita = 5 ml.</strong> Son medidas de referencia; los cubiertos de casa varían. Para secos, rasa el contenido con el borde de un cuchillo, sin apretar. Medio vaso significa la mitad del volumen: en un vaso cónico no es la mitad de la altura.</p><h3>La potencia de la placa, de 0 a 10</h3><dl class="guia-fuegos"><dt>0 · apagado</dt><dd>Puede quedar calor residual.</dd><dt>2–3 · suave</dt><dd>Guisar con burbujas pequeñas y espaciadas.</dd><dt>4–5 · medio</dt><dd>Pochar o sofreír, vigilando que no se queme.</dd><dt>7–8 · vivo</dt><dd>Dorar o saltear, sin dejar que humee el aceite.</dd><dt>8–9 · hervir agua</dt><dd>Después baja al nivel que mantenga el hervor pedido.</dd></dl><p>Estos números son puntos de partida, no temperaturas: cada placa, olla y cantidad responde distinto. Ajusta de un punto en un punto según las señales del paso. El horno se ajusta en °C; no conviertas 180 °C en un número de placa.</p><h3>Antes de encender el fuego</h3><p>Lee la receta completa. Saca y mide los ingredientes, prepara tabla, cuchillo y recipientes. Las cantidades de abajo se adaptan a los comensales; los tiempos no se multiplican. Si la sartén queda llena, dora los alimentos en varias veces.</p><p>Estas medidas son aproximadas. Para repostería y pequeñas cantidades de levadura, una báscula o una cuchara medidora evita errores. No determines si carne o pescado están hechos por el tiempo o la potencia de la placa: utiliza la comprobación que corresponda a la receta y un termómetro de cocina cuando haga falta.</p><details><summary>Referencias de las medidas</summary><p><a href="https://www.kingarthurbaking.com/learn/ingredient-weight-chart" target="_blank" rel="noopener">Pesos por volumen · King Arthur Baking</a>. Las equivalencias del vaso están redondeadas. Consulta también el manual de tu placa para ajustar la potencia.</p></details></details>';
  }
  function narrarPaso(r,p){return TonoSocarrat.explicar(window.Principiante.narracion(r,p,E.comensales));}
  /**
   * Presenta ayuda sin repetir las instrucciones ni alterar porciones. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {object} p - Paso actual, incluida su guía específica si existe.
   * @returns {string} Ayuda desplegable con acciones, cantidades y comprobaciones.
   >>> ayudaPasoHTML(E.receta.pasos[0])
   */
  function ayudaPasoHTML(p) {
    const d=window.Principiante.detalle(E.receta,p,E.comensales);
    const cantidades=p.guia||d.cantidades.length?d.cantidades:E.receta.ingredientes.filter(i=>p.texto.toLocaleLowerCase('es').includes(i.nombre.split(' ')[0].toLocaleLowerCase('es'))).map(i=>{const x=Nucleo.escalarIngrediente(i,E.comensales,E.receta.racionesBase);return x.cantidadTexto+' '+x.nombre;});
    const directo=p.texto.replace(/\bsazona\b/gi,'echa una pizca de sal').replace(/\breserva en un plato\b/gi,'deja en un plato para luego').replace(/\brehoga\b/gi,'cocina removiendo').replace(/\bdeja reducir destapado\b/gi,'deja espesar sin tapa');
    const terminos=window.Principiante.terminosPaso(p,d.acciones);
    const detalleDistinto=d.acciones.trim()!==p.texto.trim()&&d.acciones.trim()!==directo.trim();
    return '<details class="ayuda-paso" data-ayuda-paso><summary>💡 Para tontos<span class="sr-only">: '+esc(p.titulo)+'</span></summary><div class="ayuda-paso-contenido">'+
      (cantidades.length?'<p><b>Cantidad total de referencia:</b> '+esc(cantidades.join(' · '))+'</p>':'')+
      '<p><b>Haz esto:</b> '+esc(TonoSocarrat.explicar(directo))+'</p><p><b>Fuego:</b> '+esc(TonoSocarrat.llano(d.fuego))+'</p><p><b>Está listo:</b> '+esc(TonoSocarrat.llano(d.listo))+'</p>'+
      '<button type="button" class="btn btn-sec" data-cuenta-detalle="'+E.receta.pasos.indexOf(p)+'">🔊 Cuéntamelo con detalle</button>'+
      '<details class="explicacion"><summary>Ver detalle · cómo y por qué</summary>'+(detalleDistinto?'<p>'+esc(TonoSocarrat.explicar(d.acciones))+'</p>':'')+(d.porque?'<p>'+esc(d.porque)+'</p>':'')+
      (terminos.length?'<div class="palabras-cocina">'+terminos.map(t=>'<details class="termino-cocina" data-termino="'+esc(t.id)+'"><summary>'+esc(t.nombre)+'</summary><p>'+esc(TonoSocarrat.llano(t.texto))+'</p><p><b>Consejo:</b> '+esc(TonoSocarrat.explicar(t.truco))+'</p></details>').join('')+'</div>':'')+
      '<p>Tiempo orientativo: '+esc(d.tiempo)+'. Comprueba el punto antes de continuar.</p></details></div></details>';
  }

  function actualizarPasosGuiados(){
    document.querySelectorAll('[data-guia-paso]').forEach(el=>{
      const abierto=el.querySelector('[data-ayuda-paso]')?.open;
      const terminos=[...el.querySelectorAll('[data-termino][open]')].map(t=>t.dataset.termino);
      const p=E.receta.pasos[Number(el.dataset.guiaPaso)];
      const fila=el.closest('.paso');
      if(fila){const chip=fila.querySelector('.paso-meta .chip');if(chip)chip.textContent=p.duracionSeg==null?'Sin reloj · tú confirmas':Nucleo.formatoDuracion(p.duracionSeg);fila.querySelector('.paso-original').textContent=TonoSocarrat.explicar(p.texto);const consejo=fila.querySelector('.consejo');if(consejo)consejo.textContent=p.consejo||'';}
      el.innerHTML=ayudaPasoHTML(p);
      el.querySelector('[data-ayuda-paso]').open=!!abierto;
      el.querySelectorAll('[data-termino]').forEach(t=>{t.open=terminos.includes(t.dataset.termino);});
    });
  }

  function pasoHTML(p, i) {
    const manual = p.duracionSeg == null;
    const chip = manual ? '≈ ' + Nucleo.formatoDuracion(p.duracionEstimadaSeg) + ' · sin tiempo fijo' : Nucleo.formatoDuracion(p.duracionSeg);
    return '<li class="paso">' +
      '<div class="paso-meta"><span class="paso-hora" data-h="' + i + '">--:--</span><span class="paso-num">Paso ' + (i + 1) + '</span><span class="chip ' + (manual ? 'chip-manual' : '') + '">' + esc(chip) + '</span></div>' +
      '<h4>' + esc(p.titulo) + '</h4><button type="button" class="btn btn-sec" data-cuenta-paso="'+i+'">🔊 Cuéntamelo<span class="sr-only">: '+esc(p.titulo)+'</span></button><button type="button" class="btn btn-sec" data-desde-paso="'+i+'">Seguir desde aquí</button><p class="paso-original">' + esc(TonoSocarrat.explicar(p.texto)) + '</p>' +
      '<div data-guia-paso="'+i+'">'+ayudaPasoHTML(p)+'</div>' +
      (p.consejo ? '<details class="explicacion"><summary>Ver detalle · un truco</summary><div class="consejo">' + esc(TonoSocarrat.explicar(p.consejo)) + '</div></details>' : '') +
      '</li>';
  }

  function lineasEscaladas() {
    const r = E.receta;
    return r.ingredientes.map((i) => Nucleo.escalarIngrediente(i, E.comensales, r.racionesBase));
  }

  function pintarIngredientesBase() {
    const grupos = Nucleo.agruparPorSeccion(E.base.ingredientes.map(i=>Nucleo.escalarIngrediente(i,E.comensales,E.base.racionesBase)));
    $('ing-lista').innerHTML = grupos.map((g) =>
      '<div class="ing-seccion"><h3>' + esc(g.seccion) + '</h3>' +
      g.lineas.map((l) =>
        '<div class="ing-fila"><span class="cant"><span class="cant-in" data-cant="' + esc(l.id) + '"></span></span>' +
        '<div class="ing-nombre"><span data-nombre="' + esc(l.id) + '"></span>' +
        (l.nota ? ' <span class="nota">' + esc(l.nota) + '</span>' : '') +
        (l.opcional ? ' <span class="opc">(opcional)</span>' : '') + '<details class="ayuda-ingrediente"><summary>Para tontos · cómo medir<span class="sr-only"> '+esc(l.nombre)+'</span></summary><small class="medida-casera" data-medida="'+esc(l.id)+'"></small></details><details class="falta-ingrediente"><summary>¿Te falta '+esc(l.nombre.toLocaleLowerCase('es'))+'?</summary><div data-alternativa="'+esc(l.id)+'"></div></details></div></div>'
      ).join('') + '</div>'
    ).join('');
  }

  // sentido: +1 sube, -1 baja, 0 sin animación
  function actualizarIngredientes(animar, sentido) {
    if (E.enTandas && !E.sesion) E.receta = Tandas.preparar(E.base, E.comensales);
    E.base.ingredientes.map(i=>Nucleo.escalarIngrediente(i,E.comensales,E.base.racionesBase)).forEach((l) => {
      const c = document.querySelector('[data-cant="' + l.id + '"]');
      const n = document.querySelector('[data-nombre="' + l.id + '"]');
      if (n) n.textContent = l.nombre;
      const medida=document.querySelector('[data-medida="'+l.id+'"]');
      if(medida)medida.textContent=TonoSocarrat.explicar(window.Principiante.medida(E.base.ingredientes.find(i=>i.id===l.id),E.comensales,E.receta.racionesBase),'medida');
      const alternativa=document.querySelector('[data-alternativa="'+l.id+'"]');
      if(alternativa){const a=window.Sustituciones.alternativa(E.base,E.base.ingredientes.find(i=>i.id===l.id),E.comensales);alternativa.innerHTML='<strong>'+esc(a.opcion)+'</strong><details><summary>Ver detalle</summary><p>'+esc(TonoSocarrat.explicar(a.haz,'falta'))+'</p><p><b>Qué cambia:</b> '+esc(TonoSocarrat.llano(a.cambia))+'</p><p>'+esc(TonoSocarrat.llano(a.pasos))+'</p></details>';}
      if (!c) return;
      const cantidad=l.cantidadTexto;
      if (c.textContent === cantidad) return;
      c.textContent = cantidad;
      c.classList.remove('rueda-arriba', 'rueda-abajo');
      if (animar && sentido && !sinMovimiento()) {
        void c.offsetWidth;
        c.classList.add(sentido > 0 ? 'rueda-arriba' : 'rueda-abajo');
      }
    });
    const total=document.querySelector('[data-total-receta]');if(total)total.textContent=Nucleo.formatoDuracion(Nucleo.duracionTotal(E.receta));
    document.querySelectorAll('.fase').forEach(f=>{const indices=[...f.querySelectorAll('[data-guia-paso]')].map(e=>Number(e.dataset.guiaPaso));f.querySelector('.fase-cab .chip').textContent=Nucleo.formatoDuracion(indices.reduce((sum,k)=>sum+Nucleo.duracionPaso(E.receta.pasos[k]),0));});
    actualizarPasosGuiados();
    const av = $('aviso-muchos');
    const aviso = E.receta.avisoMuchos;
    if (av && aviso) {
      av.hidden = !(E.comensales >= aviso.desde);
      av.textContent = aviso.texto;
    }
  }

  function actualizarControlesComensales() {
    $('num').textContent = E.comensales;
    $('menos').disabled = !!E.sesion || E.comensales <= 1;
    $('mas').disabled = !!E.sesion || E.comensales >= 12;
  }

  function cambiarComensales(delta) {
    if (E.sesion) return;
    const n = acotarComensales(E.comensales + delta);
    if (n === E.comensales) return;
    E.comensales = n;
    LS.set('socarrat:comensales:' + E.receta.id, n);
    const b = $(delta > 0 ? 'mas' : 'menos');
    if (b && !sinMovimiento()) { b.classList.remove('rebota'); void b.offsetWidth; b.classList.add('rebota'); }
    actualizarControlesComensales();
    actualizarIngredientes(true, delta > 0 ? 1 : -1);
  }

  function setModo(modo) {
    E.modo = modo;
    $('modo-ahora').setAttribute('aria-pressed', String(modo === 'ahora'));
    $('modo-comer').setAttribute('aria-pressed', String(modo === 'comer'));
    $('hora-input').hidden = modo !== 'comer';
    if ($('hora-vuelta')) $('hora-vuelta').disabled = modo === 'comer' || !!E.sesion;
    actualizarHorario();
  }

  /**
   * Cambia la organización antes de empezar. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {boolean} activo - Activa la receta dividida en dos tandas.
   >>> elegirTandas(true)
   */
  function elegirTandas(activo) {
    if (E.sesion) return;
    LS.set('socarrat:plan:' + E.base.id, { enTandas: activo, vueltaMs: E.vueltaMs });
    renderReceta(E.base);
  }

  /**
   * Ofrece continuar sin perder el progreso. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Utiliza la sesión local de la receta visible.
   >>> actualizarSesionBanner()
   */
  function actualizarSesionBanner() {
    if (!$('sesion-guardada')) return;
    const hay = !!E.sesion && E.sesion.estado !== 'terminado';
    $('sesion-guardada').hidden = !hay;
    $('btn-comenzar').textContent = hay ? 'Continuar cocina' : E.enTandas ? 'Comenzar primera tanda' : 'Comenzar';
    if (hay) {
      const p = E.receta.pasos[E.sesion.indice];
      $('sesion-resumen').textContent = E.sesion.estado === 'entreTandas' ? 'Primera tanda terminada. La siguiente empieza cuando retomes.' : 'Paso ' + (E.sesion.indice + 1) + ': ' + p.titulo + '. El reloj conserva el tiempo transcurrido.';
    }
    for (const id of ['cocinar-seguido', 'cocinar-tandas', 'hora-vuelta', 'modo-ahora', 'modo-comer', 'hora-input']) if ($(id)) $(id).disabled = hay;
    const corte = E.receta.pasos.findIndex(p => p.id === E.receta.pausaTrasPasoId);
    document.querySelectorAll('[data-desde-paso]').forEach(b => {
      const segundaTanda = E.enTandas && corte >= 0 && Number(b.dataset.desdePaso) >= corte;
      b.disabled = hay || segundaTanda;
      b.title = hay ? 'Continúa la sesión guardada desde el botón principal.' : segundaTanda ? 'La segunda tanda se inicia al retomar la preparación guardada.' : '';
    });
    actualizarControlesComensales();
  }

  /**
   * Pide una segunda pulsación para borrar el progreso. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Utiliza la receta visible y su botón de reinicio.
   >>> descartarSesion()
   */
  function descartarSesion() {
    const boton = $('descartar-guardada');
    if (boton.dataset.confirmar !== 'si') {
      boton.dataset.confirmar = 'si';
      boton.textContent = 'Confirmar nueva sesión';
      $('sesion-nota').textContent = 'Se borrará el progreso de esta receta. Pulsa de nuevo para comenzar desde cero.';
      return;
    }
    LS.set(claveSesion(E.base.id), null);
    E.sesion = null;
    renderReceta(E.base);
  }

  /**
   * Calcula el horario con las acciones reales del usuario. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {number} ahora - Instante actual en milisegundos.
   * @returns {object} Horario de la receta y de sus tandas.
   >>> horarioActual(Date.now())
   */
  function horarioActual(ahora) {
    return window.PlanificacionCocina.calcular(E.receta, { ahora, modo: E.modo, horaComer: E.horaComer, vueltaMs: E.vueltaMs, estado: C || E.sesion || null });
  }

  /**
   * Repinta horas sin recortar cocciones pendientes. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Usa receta, plan y progreso actuales.
   >>> actualizarHorario()
   */
  function actualizarHorario() {
    if (!E.receta || !$('resumen')) return;
    const h = horarioActual(Date.now());
    document.querySelectorAll('[data-h]').forEach((el) => {
      const indice = Number(el.getAttribute('data-h'));
      const paso = h.pasos[indice];
      el.textContent = !paso?.inicio ? '—' : h.sinHoraVuelta && indice > h.corte ? 'Al volver' : Nucleo.formatoHora(paso.inicio);
    });
    if (h.sinHoraVuelta) {
      $('resumen').textContent = 'Primera tanda lista hacia las ' + Nucleo.formatoHora(h.primeraFin) + '. Al volver quedan aproximadamente ' + Nucleo.formatoDuracion(h.segundaSeg) + '.';
    } else if (h.enTandas && !(C || E.sesion)?.tandaRetomadaMs && !(C || E.sesion)?.pausaTandaMs) {
      $('resumen').textContent = 'Primera tanda: hasta las ' + Nucleo.formatoHora(h.primeraFin) + '. Retomas hacia las ' + Nucleo.formatoHora(new Date(h.retomarMs)) + ' y terminas a las ' + Nucleo.formatoHora(h.fin) + '.';
    } else {
      $('resumen').textContent = (h.condicional ? 'Si continúas ahora, terminas hacia las ' : 'Terminas hacia las ') + Nucleo.formatoHora(h.fin) + (h.manana ? ' (mañana)' : '') + '.';
    }
    const nl = $('no-llegas');
    if (E.modo === 'comer' && h.noLlegas && !C && !E.sesion) {
      nl.hidden = false;
      nl.innerHTML = '<span>La hora elegida no deja tiempo suficiente. Empezando ahora, la previsión es ' + Nucleo.formatoHora(h.finSiEmpiezasYa) + '.</span>' +
        '<button class="btn btn-sec" id="nl-ahora">Empezar ahora</button>';
      $('nl-ahora').addEventListener('click', () => setModo('ahora'));
    } else {
      nl.hidden = true;
      nl.textContent = '';
    }
    $('barra-fin').textContent = h.sinHoraVuelta ? 'Preparas ahora · terminas al volver' : 'Previsión: ' + Nucleo.formatoHora(h.finSiEmpiezasYa || h.fin);
  }

  // ---------- 7.5 PDF ----------
  function conTiempo(promesa, ms) {
    return Promise.race([promesa, new Promise((res) => setTimeout(() => res(null), ms))]);
  }

  async function descargarPDF() {
    const JsPDF = window.jspdf && window.jspdf.jsPDF;
    if (!JsPDF) return avisar('No se ha podido cargar el generador de PDF. Revisa la conexión y vuelve a intentarlo.');
    const btn = $('btn-pdf'), txt = $('btn-pdf-txt');
    const original = txt.textContent;
    btn.disabled = true; txt.textContent = 'Generando…';
    try {
      let doc;
      try { doc = construirPDF(JsPDF, E.receta, E.comensales, new Date()); }
      catch (e) { avisar('No se pudo generar el PDF.'); return; }
      const filename = 'lista-compra-' + E.receta.id + '-' + E.comensales + '.pdf';
      let dl = null;
      try { if (window.claude && window.claude.use) dl = await conTiempo(window.claude.use('downloads'), 3000); } catch (e) { dl = null; }
      if (dl) {
        try { await dl.save({ filename, data: doc.output('blob') }); avisar('Lista de la compra guardada.'); }
        catch (e) { avisar(/declin|cancel|denied/i.test(String(e && (e.name || e.message || e))) ? 'Descarga cancelada.' : 'No se pudo guardar el PDF.'); }
        return;
      }
      try { doc.save(filename); } catch (e) { avisar('No se pudo guardar el PDF.'); }
    } finally {
      btn.disabled = false; txt.textContent = original;
    }
  }

  function construirPDF(JsPDF, receta, n, fecha) {
    const L = (s) => Nucleo.aLatin1(s);
    const doc = new JsPDF({ unit: 'mm', format: 'a4' });
    const gris = [68, 68, 68];
    doc.setFillColor(244, 168, 29);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(7, 23, 34);
    doc.text(L('Lista de la compra'), 18, 16);
    doc.setFontSize(14);
    doc.text(L(receta.nombre), 18, 26);
    const dd = String(fecha.getDate()).padStart(2, '0') + '/' + String(fecha.getMonth() + 1).padStart(2, '0') + '/' + fecha.getFullYear();
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(gris[0], gris[1], gris[2]);
    doc.text(L('Para ' + n + (n === 1 ? ' comensal' : ' comensales') + ' · ' + dd), 18, 44);

    let y = 56;
    const salto = (alto) => { if (y + (alto || 0) > 297 - 24) { doc.addPage(); y = 22; } };
    const grupos = Nucleo.agruparPorSeccion(receta.ingredientes.map((i) => Nucleo.escalarIngrediente(i, n, receta.racionesBase)));
    grupos.forEach((g) => {
      salto(24);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(184, 50, 31);
      doc.text(L(g.seccion), 18, y);
      doc.setDrawColor(184, 50, 31); doc.setLineWidth(0.3);
      doc.line(18, y + 2, 192, y + 2);
      y += 10;
      g.lineas.forEach((l) => {
        salto(14);
        doc.setDrawColor(40, 40, 40); doc.setLineWidth(0.3);
        doc.rect(18, y - 4, 4.5, 4.5);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(7, 23, 34);
        doc.text(doc.splitTextToSize(L(l.cantidadTexto), 32)[0], 27, y);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
        doc.text(L(l.nombre), 62, y);
        let x = 62 + doc.getTextWidth(L(l.nombre)) + 2;
        let extra = '';
        if (l.opcional) extra += '(opcional)';
        if (l.nota) extra += (extra ? ' ' : '') + l.nota;
        if (extra) {
          doc.setFontSize(9); doc.setTextColor(gris[0], gris[1], gris[2]);
          const anchoExtra = doc.getTextWidth(L(extra));
          if (x + anchoExtra <= 192) {
            doc.text(L(extra), x, y);
          } else {
            const lineas = doc.splitTextToSize(L(extra), 130);
            lineas.forEach((t, k) => { doc.text(t, 62, y + 4.5 * (k + 1)); });
            y += 4.5 * lineas.length;
          }
        }
        y += 9;
      });
      y += 4;
    });

    salto(30);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(7, 23, 34);
    doc.text(L('Antes de empezar'), 18, y);
    y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(gris[0], gris[1], gris[2]);
    receta.antesDeEmpezar.forEach((t) => {
      const lineas = doc.splitTextToSize(L(t), 174);
      salto(lineas.length * 4.5 + 2);
      doc.text(lineas, 18, y);
      y += lineas.length * 4.5 + 2;
    });

    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 120, 120);
      doc.text(L('Socarrat · recetario'), 18, 289);
      doc.text(L('Página ' + i + ' de ' + total), 192, 289, { align: 'right' });
    }
    return doc;
  }

  // ---------- 7.6 Audio ----------
  const Audio = {
    ctx: null,
    iniciar() {
      try {
        this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { this.ctx = null; }
    },
    tono(freq, t0, dur, tipo, vol) {
      if (E.silencio || !this.ctx) return;
      try {
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
        const c = this.ctx, ini = c.currentTime + t0;
        const o = c.createOscillator(), g = c.createGain();
        o.type = tipo || 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, ini);
        g.gain.linearRampToValueAtTime(vol == null ? 0.25 : vol, ini + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ini + dur);
        o.connect(g); g.connect(c.destination);
        o.start(ini); o.stop(ini + dur + 0.05);
      } catch (e) { /* sin audio */ }
    },
    campana(t, k) {
      t = t || 0; k = k == null ? 1 : k;
      this.tono(880, t, 0.45, 'sine', 0.25 * k);
      this.tono(1318.5, t + 0.18, 0.6, 'sine', 0.25 * k);
      this.tono(1760, t, 0.45, 'triangle', 0.05 * k);
    },
    fin(t) {
      t = t || 0;
      for (let i = 0; i < 3; i++) this.tono(988, t + i * 0.22, 0.14, 'square', 0.12);
    },
    tic(agudo) { this.tono(agudo ? 1900 : 1400, 0, 0.04, 'sine', agudo ? 0.12 : 0.08); },
    fanfarria(t) {
      t = t || 0;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tono(f, t + i * 0.16, i === 3 ? 0.6 : 0.16, 'triangle', 0.22));
    }
  };

  // ---------- 7.7 Voz ----------
  let estadoVoz='';
  const lector=window.VozEspanola.crear(window.speechSynthesis,window.SpeechSynthesisUtterance,(texto,tipo)=>{
    document.documentElement.dataset.vozEstado=tipo||'aviso';
    estadoVoz=texto;
    for(const id of ['estado-voz','ck-estado-voz','lectura-estado'])if($(id))$(id).textContent=texto;
  });
  lector.seleccionar(LS.get('socarrat:voz',''));
  const Voz={decir(texto,retraso){if(!E.silencio)lector.decir(texto,retraso);},callar(){lector.callar();}};

  /**
   * Activa la voz solicitada por el usuario y actualiza el control de cocina.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Utiliza el estado de silencio y su preferencia guardada.
   >>> activarVoz()
   */
  function activarVoz(){
    E.silencio=false;
    LS.set('socarrat:silencio',false);
    if(C&&!$('cocina').hidden)pintarCocina();
  }

  /**
   * Actualiza el selector conservando una voz española o la alternativa del sistema.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Lee las voces disponibles y la selección persistida.
   >>> prepararVoces()
   */
  function prepararVoces(){
    const select=$('voz-espanola');if(!select)return;
    const voces=lector.listar(),preferida=LS.get('socarrat:voz','');
    const sistema=window.VozEspanola.SISTEMA;
    select.innerHTML='<option value="">Español · selección automática</option><option value="'+esc(sistema)+'">Español · voz del sistema</option>'+voces.map(v=>'<option value="'+esc(v.voiceURI)+'">'+esc(v.name+' · '+v.lang)+'</option>').join('');
    select.value=preferida===sistema||voces.some(v=>v.voiceURI===preferida)?preferida:'';
    $('estado-voz').textContent=estadoVoz||(voces.length?'Se utilizará una voz en español.':'Pulsa «Cuéntamelo» para probar el sonido.');
  }
  try { speechSynthesis.addEventListener('voiceschanged',prepararVoces); } catch(e) { /* sin síntesis */ }

  // ---------- 7.8 Modo cocina ----------
  let C = null;
  let rafId = 0, intervalo = 0, wakeLock = null;
  let indicePintado = -1, estadoPintado = '', ultimoSegEta = -1, salirTimer = 0, salirArmado = false;
  const LARGO_ARCO = 2 * Math.PI * 90;

  /**
   * Mantiene la pantalla encendida durante la cocina activa. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Utiliza el estado de cocina y la visibilidad de la página.
   >>> pedirWakeLock()
   */
  async function pedirWakeLock() {
    try {
      if (wakeLock && !wakeLock.released) return;
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        const wl = await navigator.wakeLock.request('screen');
        if ($('cocina').hidden || !C || C.estado === 'entreTandas' || C.estado === 'terminado') { wl.release().catch(() => {}); return; }
        wakeLock = wl;
      }
    } catch (e) { wakeLock = null; }
  }

  /**
   * Inicia o recupera la cocina con confirmación de pasos. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {number|Event} desde - Índice elegido, o evento del botón de inicio.
   >>> comenzar(0)
   */
  function comenzar(desde=0) {
    if(typeof desde!=='number')desde=0;
    const continuar = !!E.sesion;
    const corte = E.receta.pasos.findIndex(p => p.id === E.receta.pausaTrasPasoId);
    if (!continuar && E.enTandas && corte >= 0 && desde >= corte) return;
    Audio.iniciar();
    const v = Number(window.SOCARRAT_VELOCIDAD) || 1;
    indicePintado = -1; estadoPintado = ''; ultimoSegEta = -1;
    const ahora = Date.now();
    let inicio = continuar ? { estado: E.sesion, efectos: [] } : Nucleo.cocinaInicial(E.receta, ahora, v, { confirmarPasos: true, pausaTrasPasoId: E.receta.pausaTrasPasoId || null, desdeIndice: desde });
    if (!continuar && desde === 0) {
      const previsto = horarioActual(ahora);
      if (!previsto.sinHoraVuelta) inicio.estado.finPrevistoInicialMs = previsto.fin.getTime();
    }
    aplicar(inicio,true);
    abrirOverlay(); pedirWakeLock();
    if (continuar) {
      const retomada=Nucleo.cocinaReducir(C,{tipo:'TICK',ahora:Date.now()});
      aplicar(retomada,true);
      if(!E.silencio&&C.estado!=='entreTandas'&&C.estado!=='terminado'&&!retomada.efectos.some(e=>e.tipo==='voz'))despachar('REPETIR_VOZ');
    }
    try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignorar */ }
    clearInterval(intervalo);
    intervalo = setInterval(() => despachar('TICK'), 250);
    cancelAnimationFrame(rafId);
    bucleAnillo();
  }

  /**
   * Aplica una acción al reloj real. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {string} tipo - Acción del motor de cocina.
   >>> despachar('HECHO')
   */
  function despachar(tipo) {
    if (!C) return;
    const estabaTerminado = C.estado === 'terminado';
    if (tipo === 'RETOMAR_TANDA') {
      if (!$('ck-conservado').checked) return;
      const espera = Date.now() - C.pausaTandaMs;
      if (espera > (C.receta.infoTandas?.maxHoras || 24) * 3600000) return;
    }
    aplicar(Nucleo.cocinaReducir(C, { tipo, ahora: Date.now() }),tipo!=='TICK');
    if (estabaTerminado && C.estado !== 'terminado') {
      cancelAnimationFrame(rafId);
      bucleAnillo();
    }
    if (tipo === 'RETOMAR_TANDA' || estabaTerminado) pedirWakeLock();
  }

  /**
   * Guarda únicamente el progreso serializable. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Utiliza la sesión actual y la configuración visible.
   >>> guardarSesionActual()
   */
  function guardarSesionActual() {
    if (!C) return;
    if (C.estado === 'terminado') {
      LS.set(claveSesion(C.receta.id), null);
      E.sesion = null;
      return;
    }
    const datos = Sesion.empaquetar(C, { comensales: E.comensales, enTandas: !!C.pausaTrasPasoId, vueltaMs: E.vueltaMs }, Date.now());
    E.persistenciaOk = !!datos && LS.set(claveSesion(C.receta.id), datos);
    E.sesion = C;
    setTxt($('ck-guardado'), E.persistenciaOk ? 'Progreso guardado en este navegador.' : 'No se ha podido guardar el progreso. Mantén esta página abierta.');
  }

  /**
   * Coordina estado, persistencia, sonido e interfaz. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {object} r - Resultado del motor, con estado y efectos.
   * @param {boolean} primero - Indica una acción directa del usuario.
   >>> aplicar(Nucleo.cocinaInicial(E.receta, Date.now(), 1), true)
   */
  function aplicar(r, primero) {
    const cambiado = C !== r.estado;
    C = r.estado;
    if (cambiado) {
      ultimoSegEta = -1;
      guardarSesionActual();
      if ((C.estado === 'entreTandas' || C.estado === 'terminado') && wakeLock) {
        wakeLock.release().catch(() => {});
        wakeLock = null;
      }
    }
    ejecutarEfectos(r.efectos, !!primero);
    pintarCocina();
    if (cambiado) actualizarHorario();
  }

  function ejecutarEfectos(efectos, primero) {
    let desfase = 0, hubo = false;
    const hayCampana = efectos.some((x) => x.tipo === 'campana');
    efectos.forEach((e) => {
      switch (e.tipo) {
        case 'fin': Audio.fin(0); desfase = 0.8; hubo = true; break;
        case 'campana': Audio.campana(desfase, primero ? 0.6 : 1); break;
        case 'voz': Voz.decir(!e.aviso&&E.principiante&&C&&C.estado!=='terminado'&&C.estado!=='entreTandas'?narrarPaso(C.receta,C.receta.pasos[C.indice]):TonoSocarrat.explicar(e.texto), (primero || !hayCampana) ? 0 : (hubo ? 1700 : 900)); break;
        case 'tic': Audio.tic(e.agudo); break;
        case 'fanfarria': Audio.fanfarria(desfase); break;
        case 'callar': Voz.callar(); break;
        default: break;
      }
    });
  }

  function abrirOverlay() {
    $('cocina').hidden = false;
    try { $('app').inert = true; } catch (e) { /* ignorar */ }
    $('ck-final').hidden = C.estado !== 'terminado';
    try { $('ck-principal').focus({ preventScroll: true }); } catch (e) { /* ignorar */ }
  }

  function reiniciarAnimacion(el) {
    el.classList.remove('entra');
    if (sinMovimiento()) return;
    void el.offsetWidth;
    el.classList.add('entra');
  }

  /**
   * Muestra confirmación, pausa breve o descanso entre tandas. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Lee el estado de cocina actual.
   >>> pintarCocina()
   */
  function pintarCocina() {
    if (!C) return;
    const pasos = C.receta.pasos;
    const p = pasos[C.indice];
    const cocina = $('cocina');
    const entreTandas = C.estado === 'entreTandas';
    $('ck-tanda').hidden = !entreTandas;
    $('ck-paso-contenido').hidden = entreTandas;
    if (entreTandas && estadoPintado !== 'entreTandas') {
      $('ck-conservado').checked = false;
      $('ck-tanda-texto').textContent = C.receta.infoTandas?.despues || 'La siguiente tanda empieza cuando pulses «Retomar cocina».';
    }
    estadoPintado = C.estado;
    cocina.classList.toggle('fase-ejecucion', p.fase === 'ejecucion');
    setTxt($('ck-num'), 'Paso ' + (C.indice + 1) + ' de ' + pasos.length);
    setTxt($('ck-fase'), p.fase === 'preparacion' ? 'Preparación previa' : 'Ejecución');
    if (indicePintado !== C.indice) {
      indicePintado = C.indice;
      setTxt($('ck-titulo'), p.titulo);
      setTxt($('ck-texto'), TonoSocarrat.explicar(p.texto));
      $('ck-ayuda-principiante').innerHTML=ayudaPasoHTML(p);
      reiniciarAnimacion($('ck-titulo')); reiniciarAnimacion($('ck-texto'));
      const cons = $('ck-consejo');
      if (p.consejo) { cons.hidden = false; cons.innerHTML = '<b>Consejo</b>' + esc(TonoSocarrat.explicar(p.consejo)); } else { cons.hidden = true; cons.textContent = ''; }
      const sig = pasos[C.indice + 1];
      setTxt($('ck-siguiente'), sig ? 'Después: ' + sig.titulo + ' · ' + Nucleo.formatoDuracion(Nucleo.duracionPaso(sig)) : 'Último paso');
      const manual = p.duracionSeg == null;
      if (manual) setTxt($('ck-reloj-sub'), 'sin tiempo fijo · ≈ ' + Nucleo.formatoDuracion(p.duracionEstimadaSeg));
      $('ck-arco').classList.toggle('manual', manual);
      $('cocina').querySelector('.cocina-cuerpo').scrollTop = 0;
    }
    const pr = $('ck-principal');
    const confirmar = C.estado === 'esperandoManual' || C.estado === 'esperandoConfirmacion';
    pr.classList.toggle('hecho', confirmar || entreTandas);
    setTxt(pr, entreTandas ? 'Retomar cocina' : C.estado === 'pausado' ? 'Seguir' : confirmar ? 'Hecho' : 'Pausar reloj');
    const fueraDePlan = entreTandas && Date.now() - C.pausaTandaMs > (C.receta.infoTandas?.maxHoras || 24) * 3600000;
    pr.disabled = entreTandas && (!$('ck-conservado').checked || fueraDePlan);
    if (entreTandas) $('ck-tanda-tiempo').textContent = fueraDePlan ? 'Han pasado más de 24 horas. Este plan no permite reanudar automáticamente: revisa la conservación de la comida antes de usarla.' : 'Comprueba que la preparación ha seguido refrigerada. El reloj no puede comprobar su conservación.';
    $('ck-anterior').disabled = C.indice === 0 || entreTandas;
    $('ck-siguiente-btn').hidden = confirmar || entreTandas;
    $('ck-secundarios').hidden = entreTandas;
    $('ck-mas').hidden = C.estado === 'esperandoManual';
    $('ck-reloj').classList.toggle('parpadea', C.estado === 'pausado');
    const fin = $('ck-final'), terminado = C.estado === 'terminado';
    if (fin.hidden === terminado) {
      fin.hidden = !terminado;
      if (terminado) { try { $('ck-volver').focus({ preventScroll: true }); } catch (e) { /* ignorar */ } }
    }
    if (terminado) { $('ck-progreso').style.transform = 'scaleX(1)'; setTxt($('ck-eta'), Nucleo.formatoHora(Nucleo.cocinaEta(C, Date.now()))); }
    setAttr($('ck-silencio'), 'aria-pressed', String(!E.silencio));
    const onda = $('ck-onda'), disp = E.silencio ? 'none' : '';
    if (onda.style.display !== disp) onda.style.display = disp;
  }

  function setTxt(el, v) { if (el.textContent !== v) el.textContent = v; }
  function setAttr(el, a, v) { if (el.getAttribute(a) !== v) el.setAttribute(a, v); }

  /**
   * Actualiza reloj y previsión con tiempo de pared. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {void} - Usa las marcas temporales del estado actual.
   >>> bucleAnillo()
   */
  function bucleAnillo() {
    if (!C || $('cocina').hidden) return;
    const ahora = Date.now();
    const p = C.receta.pasos[C.indice];
    const arco = $('ck-arco'), reloj = $('ck-reloj'), anillo = $('ck-anillo');
    if (C.estado === 'esperandoManual') {
      const seg = Math.floor((ahora - C.inicioPasoMs) * C.velocidad / 1000);
      setTxt(reloj, '+' + Nucleo.formatoReloj(seg * 1000));
      setTxt($('ck-reloj-sub'), 'tiempo empleado · tú confirmas');
      anillo.classList.remove('urgente');
      arco.style.strokeDashoffset = '';
    } else if (C.estado === 'corriendo' || C.estado === 'pausado') {
      const restante = Nucleo.cocinaRestanteMs(C, ahora);
      const dur = C.durTotalMs || (p.duracionSeg * 1000 / C.velocidad);
      setTxt(reloj, Nucleo.formatoReloj(restante));
      setTxt($('ck-reloj-sub'), 'de ' + Nucleo.formatoReloj(dur));
      arco.style.strokeDashoffset = String(LARGO_ARCO * (1 - Math.min(1, Math.max(0, restante / dur))));
      anillo.classList.toggle('urgente', C.estado === 'corriendo' && restante > 0 && restante <= 10000);
    } else if (C.estado === 'esperandoConfirmacion') {
      setTxt(reloj, '+' + Nucleo.formatoReloj(Math.max(0, ahora - C.finMs)));
      setTxt($('ck-reloj-sub'), 'tiempo adicional · comprueba el punto');
      arco.style.strokeDashoffset = String(LARGO_ARCO);
      anillo.classList.remove('urgente');
    } else {
      anillo.classList.remove('urgente');
    }
    if (C.estado !== 'terminado') {
      $('ck-progreso').style.transform = 'scaleX(' + Nucleo.cocinaProgreso(C, ahora).toFixed(4) + ')';
      const s = Math.floor(ahora / 1000);
      if (s !== ultimoSegEta) {
        ultimoSegEta = s;
        const h = horarioActual(ahora);
        const primera = h.sinHoraVuelta && C.indice <= h.corte;
        setTxt($('ck-eta-label'), primera ? 'Primera tanda' : C.estado === 'entreTandas' ? 'Si retomas ahora' : 'Terminas');
        setTxt($('ck-eta'), Nucleo.formatoHora(primera ? h.primeraFin : h.fin));
        let ajuste = 'El horario se ajusta al tiempo que necesitas.';
        if (C.estado === 'entreTandas') ajuste = 'La segunda tanda está pendiente. No hay un paso de cocción en marcha.';
        else if (C.estado === 'pausado') ajuste = 'Reloj pausado. La previsión supone continuar ahora; el fuego no se apaga desde la app.';
        else if (C.estado === 'esperandoConfirmacion') ajuste = 'Tiempo cumplido. Comprueba el punto y pulsa «Hecho» cuando termines.';
        else if (h.desfaseMs >= 60000 && !primera) ajuste = 'Horario actualizado: +' + Math.ceil(h.desfaseMs / 60000) + ' min sobre la previsión inicial.';
        setTxt($('ck-ajuste'), ajuste);
        actualizarHorario();
      }
      rafId = requestAnimationFrame(bucleAnillo);
    }
  }

  /**
   * Cierra la guía conservando el tiempo real. Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {boolean} sinFoco - Evita devolver el foco al cambiar de receta.
   >>> cerrarCocina(false)
   */
  function cerrarCocina(sinFoco) {
    guardarSesionActual();
    clearInterval(intervalo); intervalo = 0;
    cancelAnimationFrame(rafId);
    clearTimeout(salirTimer); salirArmado = false;
    const av = document.querySelector('.salir-aviso'); if (av) av.remove();
    Voz.callar();
    try { if (wakeLock && wakeLock.release) wakeLock.release().catch(() => {}); } catch (e) { /* ignorar */ }
    try { $('app').inert = false; } catch (e) { /* ignorar */ }
    wakeLock = null;
    try { if (document.fullscreenElement && document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* ignorar */ }
    $('cocina').hidden = true;
    C = null;
    actualizarSesionBanner();
    actualizarHorario();
    if (!sinFoco) { const b = $('btn-comenzar'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { /* ignorar */ } } }
  }

  function intentarSalir() {
    if ($('cocina').hidden) return;
    if (salirArmado || (C && C.estado === 'terminado')) { cerrarCocina(); return; }
    salirArmado = true;
    let av = document.querySelector('.salir-aviso');
    if (!av) { av = document.createElement('div'); av.className = 'salir-aviso'; av.setAttribute('role', 'status'); $('cocina').appendChild(av); }
    av.textContent = 'Pulsa otra vez para cerrar. Cerrar la guía no apaga el fuego.';
    clearTimeout(salirTimer);
    salirTimer = setTimeout(() => { salirArmado = false; const a = document.querySelector('.salir-aviso'); if (a) a.remove(); }, 3000);
  }

  function iniciarEventosCocina() {
    $('cocina').addEventListener('click', () => Audio.iniciar(), true);
    $('ck-principal').addEventListener('click', () => {
      if (!C) return;
      despachar(C.estado === 'entreTandas' ? 'RETOMAR_TANDA' : C.estado === 'corriendo' ? 'PAUSAR' : (C.estado === 'pausado' ? 'REANUDAR' : 'HECHO'));
    });
    $('ck-conservado').addEventListener('change', pintarCocina);
    $('ck-guardar-cerrar').addEventListener('click', () => cerrarCocina());
    $('ck-anterior').addEventListener('click', () => despachar('ANTERIOR'));
    $('ck-siguiente-btn').addEventListener('click', () => despachar('SIGUIENTE'));
    $('ck-voz').addEventListener('click', () => {activarVoz();despachar('REPETIR_VOZ');});
    $('ck-repetir-final').addEventListener('click',()=>despachar('REINICIAR_PASO'));
    $('ck-reset').addEventListener('click',()=>despachar('REINICIAR_PASO'));
    $('ck-mas').addEventListener('click', () => despachar('MAS_TIEMPO'));
    $('ck-silencio').addEventListener('click', alternarSilencio);
    $('ck-salir').addEventListener('click', intentarSalir);
    $('ck-volver').addEventListener('click', () => cerrarCocina());

    document.addEventListener('keydown', (ev) => {
      if ($('cocina').hidden) return;
      if (ev.key === 'Escape') { ev.preventDefault(); intentarSalir(); return; }
      const enBoton = ev.target && ev.target.tagName === 'BUTTON';
      if (ev.key === ' ' || ev.code === 'Space') { if (!enBoton) { ev.preventDefault(); $('ck-principal').click(); } }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); $('ck-anterior').click(); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); $('ck-siguiente-btn').click(); }
      else if (ev.key === 'm' || ev.key === 'M') { alternarSilencio(); }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') guardarSesionActual();
      if (document.visibilityState === 'visible' && !$('cocina').hidden && C) {
        try { if (Audio.ctx && Audio.ctx.state !== 'running') Audio.ctx.resume().catch(() => {}); } catch (e) { /* ignorar */ }
        despachar('TICK'); pedirWakeLock();
      }
    });
    window.addEventListener('pagehide', guardarSesionActual);
  }

  function alternarSilencio() {
    E.silencio = !E.silencio;
    LS.set('socarrat:silencio', E.silencio);
    if (E.silencio) Voz.callar();
    if (C) pintarCocina();
  }

  // ---------- Arranque ----------
  function arrancar() {
    iniciarEventosCocina();
    window.addEventListener('hashchange', router);
    router();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();

