// nucleo.js — lógica pura sin DOM (escalado, formatos, horario, Latin-1, validación, modo cocina).
(function (raiz) {
  'use strict';
  const ORDEN_SECCIONES = ['Pescadería','Carnicería','Verdulería','Lácteos y huevos','Despensa','Bodega','Otros'];
  const REDONDEO_DEFECTO = { g:5, ml:25, ud:0.5, diente:1, cdta:0.5, hebra:5 };
  const UNIDADES = { g:['g','g'], ml:['ml','ml'], diente:['diente','dientes'], cdta:['cdta.','cdtas.'], hebra:['hebra','hebras'], ud:['',''] };
  const ESCALAS = ['lineal', 'porPersonaCeil', 'fijo'];
  const FASES = ['preparacion', 'ejecucion'];

  // ---------- 6.1 Escalado ----------
  function redondear(valor, paso) {
    return Number((Math.round(valor / paso) * paso).toFixed(3));
  }

  function escalarValor(ing, comensales, racionesBase) {
    if (ing.alGusto || ing.escala === 'fijo') return ing.cantidad == null ? null : ing.cantidad;
    if (ing.escala === 'porPersonaCeil') return Math.ceil(comensales / ing.porCada);
    const bruto = ing.cantidad * comensales / racionesBase;
    const paso = ing.redondeo != null ? ing.redondeo : (REDONDEO_DEFECTO[ing.unidad] != null ? REDONDEO_DEFECTO[ing.unidad] : 1);
    const v = redondear(bruto, paso);
    return Math.max(ing.minimo != null ? ing.minimo : paso, v);
  }

  function decimalComa(v, max) {
    let s = Number(v.toFixed(max === undefined ? 2 : max)).toString();
    return s.replace('.', ',');
  }

  // Fracciones: ½ siempre; ¼ y ¾ solo cuando no hay parte entera (2,25 se escribe en decimal).
  function formatearNumero(v, soloDecimal) {
    if (soloDecimal) return decimalComa(v);
    const entero = Math.floor(v + 0.001);
    const frac = v - entero;
    const cerca = (x) => Math.abs(frac - x) < 0.001;
    let glifo = '';
    if (cerca(0.5)) glifo = '½';
    else if (entero === 0 && cerca(0.25)) glifo = '¼';
    else if (entero === 0 && cerca(0.75)) glifo = '¾';
    if (glifo) return entero === 0 ? glifo : entero + ' ' + glifo;
    if (Math.abs(frac) < 0.001) return String(entero);
    return decimalComa(v);
  }

  function formatearCantidad(valor, unidad) {
    if (valor == null) return '';
    if (unidad === 'g') return valor >= 1000 ? formatearNumero(valor / 1000, true) + ' kg' : formatearNumero(valor, true) + ' g';
    if (unidad === 'ml') return valor >= 1000 ? formatearNumero(valor / 1000, true) + ' l' : formatearNumero(valor, true) + ' ml';
    if (unidad === 'diente' || unidad === 'cdta' || unidad === 'hebra') {
      const u = UNIDADES[unidad];
      return formatearNumero(valor) + ' ' + (valor <= 1 ? u[0] : u[1]);
    }
    return formatearNumero(valor);
  }

  function escalarIngrediente(ing, comensales, racionesBase) {
    const valor = escalarValor(ing, comensales, racionesBase);
    let cantidadTexto;
    if (ing.alGusto) cantidadTexto = 'Al gusto';
    else if (ing.textoFijo) cantidadTexto = ing.textoFijo;
    else cantidadTexto = formatearCantidad(valor, ing.unidad);
    const plural = ing.unidad === 'ud' && valor > 1 && ing.nombrePlural;
    return {
      id: ing.id,
      cantidadTexto,
      nombre: plural ? ing.nombrePlural : ing.nombre,
      nota: ing.nota || '',
      opcional: !!ing.opcional,
      seccion: ing.seccion,
      valor
    };
  }

  function agruparPorSeccion(lineas) {
    const grupos = [];
    const mapa = {};
    lineas.forEach((l) => {
      if (!mapa[l.seccion]) { mapa[l.seccion] = { seccion: l.seccion, lineas: [] }; grupos.push(mapa[l.seccion]); }
      mapa[l.seccion].lineas.push(l);
    });
    const idx = (s) => { const i = ORDEN_SECCIONES.indexOf(s); return i < 0 ? ORDEN_SECCIONES.length : i; };
    // sort estable: las desconocidas conservan el orden de aparición al final
    return grupos.map((g, i) => ({ g, i })).sort((a, b) => (idx(a.g.seccion) - idx(b.g.seccion)) || (a.i - b.i)).map((x) => x.g);
  }

  // ---------- 6.2 Duraciones y formatos ----------
  function duracionPaso(p) { return p.duracionSeg != null ? p.duracionSeg : p.duracionEstimadaSeg; }
  function duracionTotal(receta) { return receta.pasos.reduce((a, p) => a + duracionPaso(p), 0); }

  function formatoDuracion(seg) {
    if (seg < 60) return Math.round(seg) + ' s';
    if (seg >= 3600) {
      const min = Math.round(seg / 60);
      const h = Math.floor(min / 60), m = min % 60;
      return m === 0 ? h + ' h' : h + ' h ' + m + ' min';
    }
    if (seg % 60 === 0) return (seg / 60) + ' min';
    return Math.floor(seg / 60) + ' min ' + (seg % 60) + ' s';
  }

  function formatoDuracionVoz(seg) {
    const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);
    if (seg < 60) return plural(seg, 'segundo', 'segundos');
    if (seg >= 3600) {
      const h = Math.floor(seg / 3600), m = Math.round((seg % 3600) / 60);
      return plural(h, 'hora', 'horas') + (m ? ' y ' + plural(m, 'minuto', 'minutos') : '');
    }
    const m = Math.floor(seg / 60), s = seg % 60;
    if (s === 0) return plural(m, 'minuto', 'minutos');
    if (s === 30) return plural(m, 'minuto', 'minutos') + ' y medio';
    return plural(m, 'minuto', 'minutos') + ' y ' + plural(s, 'segundo', 'segundos');
  }

  function formatoReloj(ms) {
    const t = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    const dos = (n) => String(n).padStart(2, '0');
    return h > 0 ? h + ':' + dos(m) + ':' + dos(s) : dos(m) + ':' + dos(s);
  }

  function formatoHora(date) {
    return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  }

  // ---------- 6.3 Horario ----------
  function calcularHorario(receta, opc) {
    const modo = opc.modo, ahora = opc.ahora, horaComer = opc.horaComer;
    const total = duracionTotal(receta) * 1000;
    let inicio, fin, manana = false, noLlegas = false;
    const finSiEmpiezasYa = new Date(ahora.getTime() + total);
    if (modo === 'comer') {
      const partes = String(horaComer || '14:30').split(':');
      const objetivo = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), Number(partes[0]) || 0, Number(partes[1]) || 0, 0, 0);
      if (objetivo.getTime() <= ahora.getTime()) {
        // se suma un día natural (no 24 h fijas) para respetar cambios de hora
        objetivo.setDate(objetivo.getDate() + 1);
        manana = true;
      }
      fin = objetivo;
      inicio = new Date(objetivo.getTime() - total);
      noLlegas = inicio.getTime() < ahora.getTime();
    } else {
      inicio = new Date(ahora.getTime());
      fin = new Date(inicio.getTime() + total);
    }
    let acum = 0;
    const pasos = receta.pasos.map((p) => {
      const ini = new Date(inicio.getTime() + acum * 1000);
      acum += duracionPaso(p);
      return { inicio: ini, fin: new Date(inicio.getTime() + acum * 1000) };
    });
    return { inicio, fin, pasos, manana, noLlegas, finSiEmpiezasYa };
  }

  // ---------- 6.4 Latin-1 ----------
  function aLatin1(s) {
    let r = '';
    for (const c of String(s)) {
      switch (c) {
        case '–': case '—': r += '-'; break;
        case '‘': case '’': r += "'"; break;
        case '“': case '”': r += '"'; break;
        case '…': r += '...'; break;
        case '≈': r += 'aprox. '; break;
        case ' ': case ' ': r += ' '; break;
        default: r += c.codePointAt(0) > 0xFF ? '?' : c;
      }
    }
    return r;
  }

  // ---------- 6.5 Validación ----------
  function validarReceta(r) {
    const err = [];
    const vacio = (v) => typeof v !== 'string' || v.trim() === '';
    if (!r || typeof r !== 'object') return ['receta no es un objeto'];
    if (vacio(r.id) || !/^[a-z0-9-]+$/.test(r.id)) err.push('id inválido');
    ['nombre', 'subtitulo', 'dificultad', 'ilustracion', 'color'].forEach((k) => { if (vacio(r[k])) err.push('falta ' + k); });
    if (['Fácil', 'Media', 'Difícil'].indexOf(r.dificultad) < 0) err.push('dificultad inválida');
    if (!(r.racionesBase > 0)) err.push('racionesBase inválido');
    if (!Array.isArray(r.antesDeEmpezar)) err.push('antesDeEmpezar debe ser array');
    if (!Array.isArray(r.ingredientes) || !r.ingredientes.length) err.push('sin ingredientes');
    if (!Array.isArray(r.pasos) || !r.pasos.length) err.push('sin pasos');
    if (r.avisoMuchos && (!(r.avisoMuchos.desde > 0) || vacio(r.avisoMuchos.texto))) err.push('avisoMuchos inválido');
    const idsIng = {};
    (r.ingredientes || []).forEach((i, n) => {
      const c = 'ingrediente ' + (i && i.id ? i.id : '#' + n);
      if (!i || vacio(i.id)) { err.push(c + ': falta id'); return; }
      if (idsIng[i.id]) err.push(c + ': id duplicado');
      idsIng[i.id] = true;
      if (vacio(i.nombre)) err.push(c + ': falta nombre');
      if (ORDEN_SECCIONES.indexOf(i.seccion) < 0) err.push(c + ': sección inválida');
      if (ESCALAS.indexOf(i.escala) < 0) err.push(c + ': escala inválida');
      if (i.escala === 'porPersonaCeil' && !(i.porCada > 0)) err.push(c + ': porCada inválido');
      if (!i.alGusto && !i.textoFijo && !(i.cantidad > 0)) err.push(c + ': cantidad inválida');
    });
    const idsPaso = {};
    let vistaEjecucion = false, hayPrep = false, hayEj = false;
    (r.pasos || []).forEach((p, n) => {
      const c = 'paso ' + (p && p.id ? p.id : '#' + n);
      if (!p || vacio(p.id)) { err.push(c + ': falta id'); return; }
      if (idsPaso[p.id]) err.push(c + ': id duplicado');
      idsPaso[p.id] = true;
      if (FASES.indexOf(p.fase) < 0) err.push(c + ': fase inválida');
      if (p.fase === 'preparacion') { hayPrep = true; if (vistaEjecucion) err.push(c + ': preparación después de ejecución'); }
      if (p.fase === 'ejecucion') { hayEj = true; vistaEjecucion = true; }
      const fija = p.duracionSeg > 0;
      const manual = p.duracionSeg === null && p.duracionEstimadaSeg > 0;
      if (!fija && !manual) err.push(c + ': duración inválida');
      ['titulo', 'texto', 'voz'].forEach((k) => { if (vacio(p[k])) err.push(c + ': falta ' + k); });
    });
    if (!hayPrep) err.push('falta algún paso de preparación');
    if (!hayEj) err.push('falta algún paso de ejecución');
    return err;
  }

  // ---------- 6.6 Modo cocina ----------
  /**
   * Convierte la duración cronometrada a milisegundos reales.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} paso - Paso con duracionSeg.
   * @param {number} vel - Velocidad positiva de reproducción.
   * @returns {number} Duración del temporizador.
   >>> durMs({ duracionSeg: 60 }, 1)
   */
  function durMs(paso, vel) { return paso.duracionSeg * 1000 / vel; }

  /**
   * Compone la instrucción hablada de un paso.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado que contiene la receta.
   * @param {number} i - Índice del paso que se quiere escuchar.
   * @returns {string} Instrucción y duración, cuando es fija.
   >>> textoVoz(estado, 0)
   */
  function textoVoz(est, i) {
    const pasos = est.receta.pasos, p = pasos[i];
    return 'Paso ' + (i + 1) + ' de ' + pasos.length + '. ' + p.titulo + '. ' + p.voz +
      (p.duracionSeg ? ' Tiempo: ' + formatoDuracionVoz(p.duracionSeg) + '.' : '');
  }

  /**
   * Inicia un paso completo y descarta el historial que se va a repetir.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado anterior, que no se modifica.
   * @param {number} i - Índice válido de la receta.
   * @param {number} ahora - Instante actual en milisegundos Unix.
   * @returns {Object} Nuevo estado y efectos de inicio.
   >>> iniciarPaso(estado, 2, Date.now())
   */
  function iniciarPaso(est, i, ahora) {
    const paso = est.receta.pasos[i];
    const n = Object.assign({}, est, {
      indice: i, inicioPasoMs: ahora, ultimoTic: 11, restanteMs: null,
      pausadoDesde: null, finalizadoMs: null,
      historial: (est.historial || []).filter((registro) => registro.indice < i)
    });
    if (paso.duracionSeg) {
      n.estado = 'corriendo'; n.finMs = ahora + durMs(paso, est.velocidad);
      n.durTotalMs = durMs(paso, est.velocidad);
    } else {
      n.estado = 'esperandoManual'; n.finMs = null; n.durTotalMs = null;
    }
    return { estado: n, efectos: [{ tipo: 'campana' }, { tipo: 'voz', texto: textoVoz(est, i) }] };
  }

  /**
   * Cierra la sesión conservando su hora real de finalización.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado con el último paso registrado.
   * @param {number} ahora - Instante real de finalización.
   * @returns {Object} Estado terminado y celebración única.
   >>> terminar(estado, Date.now())
   */
  function terminar(est, ahora) {
    const n = Object.assign({}, est, {
      estado: 'terminado', finMs: null, restanteMs: null,
      pausadoDesde: null, finalizadoMs: ahora
    });
    return { estado: n, efectos: [{ tipo: 'fanfarria' }, { tipo: 'voz', texto: 'Listo. ¡Que aproveche!' }] };
  }

  /**
   * Crea una sesión serializable, con avance confirmado y pausa por tandas opcionales.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} receta - Receta válida con sus pasos en orden.
   * @param {number} ahora - Instante inicial en milisegundos Unix.
   * @param {number} velocidad - Factor positivo; uno cocina en tiempo real.
   * @param {Object} opciones - confirmarPasos espera confirmación al vencer;
   * pausaTrasPasoId detiene entre tandas después de ese paso; desdeIndice
   * comienza desde un paso concreto, sin atribuir tiempos a los anteriores.
   * @returns {Object} Estado inicial y efectos del primer paso pendiente.
   >>> cocinaInicial(receta, Date.now(), 1, { confirmarPasos: true, desdeIndice: 0 })
   */
  function cocinaInicial(receta, ahora, velocidad, opciones) {
    const opc = opciones || {};
    const vel = Number.isFinite(velocidad) && velocidad > 0 ? velocidad : 1;
    const desde = opc.desdeIndice == null ? 0 : opc.desdeIndice;
    if (!Number.isInteger(desde) || desde < 0 || desde >= receta.pasos.length) {
      throw new RangeError('El paso inicial no existe en esta receta.');
    }
    const pausaId = opc.pausaTrasPasoId || null;
    if (pausaId && !receta.pasos.some((paso, i) => paso.id === pausaId && i < receta.pasos.length - 1)) {
      throw new RangeError('La pausa por tandas necesita un paso existente y preparación pendiente.');
    }
    const pendiente = receta.pasos.slice(desde).reduce((total, paso) => total + duracionPaso(paso), 0);
    const est = {
      receta, velocidad: vel, indice: desde, estado: 'corriendo',
      finMs: null, restanteMs: null, inicioPasoMs: ahora, ultimoTic: 11, pausadoDesde: null,
      inicioCocinaMs: ahora, finPrevistoInicialMs: ahora + pendiente * 1000 / vel,
      finalizadoMs: null, historial: [], confirmarPasos: opc.confirmarPasos === true,
      pausaTrasPasoId: pausaId, pausaTandaMs: null, tandaRetomadaMs: null
    };
    return iniciarPaso(est, desde, ahora);
  }

  /**
   * Registra el paso confirmado y abre el siguiente o la pausa acordada.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado de un paso que el usuario ha completado.
   * @param {number} ahora - Instante real de esa confirmación.
   * @returns {Object} Nuevo estado y efectos, sin iniciar un paso durante una tanda.
   >>> avanzar(estado, Date.now())
   */
  function avanzar(est, ahora) {
    const paso = est.receta.pasos[est.indice];
    const historial = (est.historial || []).filter((registro) => registro.indice < est.indice);
    historial.push({ indice: est.indice, id: paso.id, inicioMs: est.inicioPasoMs, finMs: ahora });
    const completado = Object.assign({}, est, { historial });
    if (est.indice >= est.receta.pasos.length - 1) return terminar(completado, ahora);
    if (paso.id === est.pausaTrasPasoId) {
      return {
        estado: Object.assign({}, completado, {
          indice: est.indice + 1, estado: 'entreTandas', inicioPasoMs: null,
          finMs: null, restanteMs: null, durTotalMs: null, pausadoDesde: null,
          pausaTandaMs: ahora, tandaRetomadaMs: null, ultimoTic: 11
        }),
        efectos: [{ tipo: 'callar' }, {
          tipo: 'voz', aviso: true,
          texto: 'Preparación guardada. Retoma cuando vuelvas.'
        }]
      };
    }
    return iniciarPaso(completado, est.indice + 1, ahora);
  }

  /**
   * Aplica una acción al reloj sin recortar los pasos pendientes.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado serializable de la sesión; permanece inmutable.
   * @param {Object} accion - tipo identifica la acción y ahora contiene milisegundos Unix.
   * @returns {Object} Estado resultante y efectos que se ejecutan una sola vez.
   >>> cocinaReducir(estado, { tipo: 'HECHO', ahora: Date.now() })
   */
  function cocinaReducir(est, accion) {
    const ahora = accion.ahora;
    const sinCambios = { estado: est, efectos: [] };
    const st = est.estado;
    switch (accion.tipo) {
      case 'TICK': {
        if (st !== 'corriendo') return sinCambios;
        const restante = est.finMs - ahora;
        if (restante <= 0) {
          if (est.confirmarPasos) {
            return {
              estado: Object.assign({}, est, { estado: 'esperandoConfirmacion' }),
              efectos: [{ tipo: 'fin' }, {
                tipo: 'voz', aviso: true,
                texto: 'Tiempo cumplido. Comprueba el punto y pulsa Hecho para seguir, o añade un minuto.'
              }]
            };
          }
          const r = avanzar(est, ahora);
          return { estado: r.estado, efectos: [{ tipo: 'fin' }].concat(r.efectos) };
        }
        const s = Math.ceil(restante / 1000);
        if (s >= 1 && s <= 10 && s < est.ultimoTic) {
          return { estado: Object.assign({}, est, { ultimoTic: s }), efectos: [{ tipo: 'tic', agudo: s <= 3 }] };
        }
        return sinCambios;
      }
      case 'PAUSAR':
        if (st !== 'corriendo') return sinCambios;
        return { estado: Object.assign({}, est, {
          estado: 'pausado', restanteMs: Math.max(0, est.finMs - ahora),
          pausadoDesde: ahora, finMs: null
        }), efectos: [{ tipo: 'callar' }] };
      case 'REANUDAR':
        if (st !== 'pausado') return sinCambios;
        return { estado: Object.assign({}, est, {
          estado: 'corriendo', finMs: ahora + est.restanteMs, restanteMs: null, pausadoDesde: null
        }), efectos: [] };
      case 'RETOMAR_TANDA':
        if (st !== 'entreTandas') return sinCambios;
        return iniciarPaso(Object.assign({}, est, { tandaRetomadaMs: ahora }), est.indice, ahora);
      case 'SIGUIENTE':
      case 'HECHO':
        if (st === 'terminado' || st === 'entreTandas') return sinCambios;
        return avanzar(est, ahora);
      case 'ANTERIOR':
        if (st === 'terminado' || st === 'entreTandas') return sinCambios;
        return iniciarPaso(est, Math.max(0, est.indice - 1), ahora);
      case 'REINICIAR_PASO':
        if (st === 'entreTandas') return sinCambios;
        return iniciarPaso(est, est.indice, ahora);
      case 'MAS_TIEMPO': {
        const extra = 60000 / est.velocidad;
        if (st === 'corriendo' || st === 'esperandoConfirmacion') {
          const finMs = Math.max(ahora, est.finMs) + extra;
          return { estado: Object.assign({}, est, {
            estado: 'corriendo', finMs, durTotalMs: est.durTotalMs + extra,
            ultimoTic: (finMs - ahora) > 10000 ? 11 : est.ultimoTic
          }), efectos: [] };
        }
        if (st === 'pausado') {
          const restanteMs = est.restanteMs + extra;
          return { estado: Object.assign({}, est, {
            restanteMs, durTotalMs: est.durTotalMs + extra, ultimoTic: restanteMs > 10000 ? 11 : est.ultimoTic
          }), efectos: [] };
        }
        return sinCambios;
      }
      case 'REPETIR_VOZ':
        if (st === 'terminado') return sinCambios;
        if (st === 'entreTandas') {
          return { estado: est, efectos: [{ tipo: 'voz', aviso: true,
            texto: 'La preparación está entre tandas. Pulsa Retomar cuando vayas a continuar.' }] };
        }
        return { estado: est, efectos: [{ tipo: 'voz', texto: textoVoz(est, est.indice) }] };
      default:
        return sinCambios;
    }
  }

  /**
   * Estima lo pendiente del paso actual sin descontar una pausa entre tandas.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado de la sesión.
   * @param {number} ahora - Instante de la consulta en milisegundos Unix.
   * @returns {number} Milisegundos pendientes; cero si espera confirmación.
   >>> cocinaRestanteMs(estado, Date.now())
   */
  function cocinaRestanteMs(est, ahora) {
    const paso = est.receta.pasos[est.indice];
    if (est.estado === 'corriendo') return Math.max(0, est.finMs - ahora);
    if (est.estado === 'pausado') return Math.max(0, est.restanteMs);
    if (est.estado === 'entreTandas') return duracionPaso(paso) * 1000 / est.velocidad;
    if (est.estado === 'esperandoManual') {
      return Math.max(0, paso.duracionEstimadaSeg * 1000 / est.velocidad - Math.max(0, ahora - est.inicioPasoMs));
    }
    return 0;
  }

  /**
   * Calcula el progreso de elaboración, excluyendo el tiempo fuera de cocina.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado de la sesión.
   * @param {number} ahora - Instante en milisegundos Unix.
   * @returns {number} Fracción completada, entre cero y uno.
   >>> cocinaProgreso(estado, Date.now())
   */
  function cocinaProgreso(est, ahora) {
    if (est.estado === 'terminado') return 1;
    const pasos = est.receta.pasos;
    const total = duracionTotal(est.receta);
    let previo = 0;
    for (let i = 0; i < est.indice; i++) previo += duracionPaso(pasos[i]);
    const dur = duracionPaso(pasos[est.indice]);
    const restanteVirt = cocinaRestanteMs(est, ahora) * est.velocidad / 1000;
    const trans = Math.min(dur, Math.max(0, dur - restanteVirt));
    return Math.min(1, (previo + trans) / total);
  }

  /**
   * Obtiene la hora de comer manteniendo completos los pasos posteriores.
   * En pausa indica la hora estimada si se continúa ahora.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Estado actual, incluso restaurado desde JSON.
   * @param {number} ahora - Instante actual en milisegundos Unix.
   * @returns {Date} Hora estimada o finalización real estable.
   >>> cocinaEta(estado, Date.now())
   */
  function cocinaEta(est, ahora) {
    if (est.estado === 'terminado') return new Date(est.finalizadoMs == null ? ahora : est.finalizadoMs);
    const pasos = est.receta.pasos;
    let ms = cocinaRestanteMs(est, ahora);
    for (let i = est.indice + 1; i < pasos.length; i++) ms += duracionPaso(pasos[i]) * 1000 / est.velocidad;
    return new Date(ahora + ms);
  }

  /**
   * Recalcula la línea temporal con horas reales y duraciones futuras completas.
   * Los pasos saltados tienen fechas nulas; ninguna hora pasada se inventa.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} est - Sesión con historial numérico serializable.
   * @param {number} ahora - Instante en milisegundos Unix.
   * @returns {Object} inicio, fin, pasos, desfaseMs y condicional (si se retoma ahora).
   >>> cocinaHorario(estado, Date.now()).pasos[estado.indice].fin
   */
  function cocinaHorario(est, ahora) {
    const historial = est.historial || [];
    const entreTandas = est.estado === 'entreTandas';
    const terminado = est.estado === 'terminado';
    let cursor = ahora + cocinaRestanteMs(est, ahora);
    const pasos = est.receta.pasos.map((paso, i) => {
      if (i < est.indice || terminado) {
        const registro = historial.find((dato) => dato.indice === i && dato.id === paso.id);
        return registro
          ? { inicio: new Date(registro.inicioMs), fin: new Date(registro.finMs), real: true, actual: false, omitido: false }
          : { inicio: null, fin: null, real: false, actual: false, omitido: true };
      }
      if (i === est.indice) {
        return {
          inicio: new Date(entreTandas ? ahora : est.inicioPasoMs), fin: new Date(cursor),
          real: false, actual: !entreTandas, omitido: false
        };
      }
      const inicio = new Date(cursor);
      cursor += duracionPaso(paso) * 1000 / est.velocidad;
      return { inicio, fin: new Date(cursor), real: false, actual: false, omitido: false };
    });
    const fin = cocinaEta(est, ahora);
    const inicio = est.inicioCocinaMs == null ? est.inicioPasoMs : est.inicioCocinaMs;
    return {
      inicio: new Date(inicio), fin, pasos,
      desfaseMs: est.finPrevistoInicialMs == null ? 0 : fin.getTime() - est.finPrevistoInicialMs,
      condicional: entreTandas || est.estado === 'pausado'
    };
  }

  const api = { ORDEN_SECCIONES, redondear, escalarValor, formatearNumero, formatearCantidad, escalarIngrediente,
    agruparPorSeccion, duracionPaso, duracionTotal, calcularHorario, formatoHora, formatoDuracion,
    formatoDuracionVoz, formatoReloj, aLatin1, validarReceta, cocinaInicial, cocinaReducir,
    cocinaProgreso, cocinaEta, cocinaRestanteMs, cocinaHorario };
  raiz.Nucleo = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

