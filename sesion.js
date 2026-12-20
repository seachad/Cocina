// sesion.js — instantáneas de cocina validadas, sin acceso al almacenamiento.
/**
 * Expone las funciones puras de persistencia en navegador y Node.js.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {Object} raiz - Objeto global donde se publica SesionCocina.
 >>> SesionCocina.restaurar(datos, receta, Date.now())
 */
(function (raiz) {
  'use strict';

  const VERSION = 1;
  const MAX_FECHA = 8640000000000000;
  const TOLERANCIA_RELOJ_MS = 300000;
  const ESTADOS = ['corriendo', 'pausado', 'esperandoManual', 'esperandoConfirmacion', 'entreTandas'];
  const CAMPOS = [
    'velocidad', 'indice', 'estado', 'finMs', 'restanteMs', 'inicioPasoMs',
    'ultimoTic', 'pausadoDesde', 'durTotalMs', 'inicioCocinaMs',
    'finPrevistoInicialMs', 'finalizadoMs', 'confirmarPasos',
    'pausaTrasPasoId', 'pausaTandaMs', 'tandaRetomadaMs'
  ];

  /**
   * Distingue un registro de valores escalares y arrays.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {*} valor - Dato que se quiere comprobar.
   * @returns {boolean} Si puede contener los campos de una instantánea.
   >>> esRegistro({ version: 1 })
   */
  function esRegistro(valor) {
    return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
  }

  /**
   * Comprueba que una marca de tiempo es una fecha numérica válida.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {*} valor - Marca de tiempo en milisegundos Unix.
   * @returns {boolean} Si está dentro del rango de Date y no es negativa.
   >>> esFecha(Date.now())
   */
  function esFecha(valor) {
    return Number.isFinite(valor) && valor >= 0 && valor <= MAX_FECHA;
  }

  /**
   * Valida la configuración que la interfaz necesita recuperar sin coerciones.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} config - Comensales, modalidad y hora prevista de vuelta.
   * @returns {boolean} Si todos los valores tienen el tipo y rango admitidos.
   >>> configValida({ comensales: 4, enTandas: true, vueltaMs: null })
   */
  function configValida(config) {
    return esRegistro(config) && Number.isInteger(config.comensales) &&
      config.comensales >= 1 && config.comensales <= 12 &&
      typeof config.enTandas === 'boolean' &&
      (config.vueltaMs === null || esFecha(config.vueltaMs));
  }

  /**
   * Describe la estructura temporal actual para detectar recetas incompatibles.
   * Es una comparación de datos, no una firma criptográfica.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} receta - Receta vigente con identificador y pasos únicos.
   * @returns {string|null} Descripción estable o null si la receta no es válida.
   >>> firmaReceta(receta)
   */
  function firmaReceta(receta) {
    if (!esRegistro(receta) || typeof receta.id !== 'string' ||
        !/^[a-z0-9-]+$/.test(receta.id) || !Array.isArray(receta.pasos) ||
        receta.pasos.length === 0 || receta.pasos.length > 500) return null;
    const ids = new Set();
    const forma = [];
    for (const paso of receta.pasos) {
      if (!esRegistro(paso) || typeof paso.id !== 'string' || !paso.id || ids.has(paso.id) ||
          !['preparacion', 'ejecucion'].includes(paso.fase)) return null;
      const fijo = Number.isFinite(paso.duracionSeg) && paso.duracionSeg > 0;
      const manual = paso.duracionSeg === null && Number.isFinite(paso.duracionEstimadaSeg) && paso.duracionEstimadaSeg > 0;
      if (!fijo && !manual) return null;
      ids.add(paso.id);
      forma.push([paso.id, paso.fase, paso.duracionSeg, paso.duracionEstimadaSeg == null ? null : paso.duracionEstimadaSeg]);
    }
    return JSON.stringify(forma);
  }

  /**
   * Copia exclusivamente los campos del motor y sus registros numéricos.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} estado - Estado del motor o estado recibido de JSON.
   * @returns {Object} Copia independiente sin receta ni campos arbitrarios.
   >>> copiarEstado(estado).historial
   */
  function copiarEstado(estado) {
    const copia = {};
    for (const campo of CAMPOS) copia[campo] = estado[campo];
    copia.historial = estado.historial.map((registro) => ({
      indice: registro.indice, id: registro.id, inicioMs: registro.inicioMs, finMs: registro.finMs
    }));
    return copia;
  }

  /**
   * Comprueba índices, relojes, modalidad y coherencia del historial guardado.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} estado - Campos del motor sin la receta.
   * @param {Object} receta - Receta vigente que se va a asociar al estado.
   * @param {Object} config - Configuración ya validada de la interfaz.
   * @param {number} guardadaMs - Instante en que se guardó la instantánea.
   * @returns {boolean} Si la sesión puede continuar sin reparar ni inventar tiempos.
   >>> estadoValido(datos.estado, receta, datos.config, datos.guardadaMs)
   */
  function estadoValido(estado, receta, config, guardadaMs) {
    if (!esRegistro(estado) || !ESTADOS.includes(estado.estado) ||
        !Number.isInteger(estado.indice) || estado.indice < 0 || estado.indice >= receta.pasos.length ||
        !Number.isFinite(estado.velocidad) || estado.velocidad <= 0 || estado.velocidad > 1000 ||
        typeof estado.confirmarPasos !== 'boolean' ||
        !Number.isInteger(estado.ultimoTic) || estado.ultimoTic < 1 || estado.ultimoTic > 11 ||
        !esFecha(estado.inicioCocinaMs) || estado.inicioCocinaMs > guardadaMs ||
        !esFecha(estado.finPrevistoInicialMs) || estado.finPrevistoInicialMs < estado.inicioCocinaMs ||
        estado.finalizadoMs !== null || !Array.isArray(estado.historial) ||
        estado.historial.length > estado.indice) return false;

    const pausaId = estado.pausaTrasPasoId;
    const checkpoint = pausaId === null ? -1 : receta.pasos.findIndex((paso) => paso.id === pausaId);
    if ((pausaId !== null && (typeof pausaId !== 'string' || checkpoint < 0 || checkpoint >= receta.pasos.length - 1)) ||
        config.enTandas !== (pausaId !== null)) return false;
    for (const campo of ['pausaTandaMs', 'tandaRetomadaMs']) {
      if (estado[campo] !== null && (!esFecha(estado[campo]) ||
          estado[campo] < estado.inicioCocinaMs || estado[campo] > guardadaMs)) return false;
    }
    if (estado.pausaTandaMs !== null && pausaId === null) return false;
    if (estado.tandaRetomadaMs !== null && (estado.pausaTandaMs === null || estado.tandaRetomadaMs < estado.pausaTandaMs)) return false;

    let indiceAnterior = -1;
    let finAnterior = estado.inicioCocinaMs;
    for (const registro of estado.historial) {
      if (!esRegistro(registro) || !Number.isInteger(registro.indice) ||
          registro.indice <= indiceAnterior || registro.indice >= estado.indice ||
          registro.id !== receta.pasos[registro.indice]?.id ||
          !esFecha(registro.inicioMs) || !esFecha(registro.finMs) ||
          registro.inicioMs < finAnterior || registro.finMs < registro.inicioMs ||
          registro.finMs > guardadaMs) return false;
      indiceAnterior = registro.indice;
      finAnterior = registro.finMs;
    }

    if (estado.estado === 'entreTandas') {
      const ultimo = estado.historial[estado.historial.length - 1];
      return checkpoint === estado.indice - 1 && estado.pausaTandaMs !== null &&
        estado.tandaRetomadaMs === null && ultimo?.indice === checkpoint &&
        ultimo.finMs === estado.pausaTandaMs && estado.inicioPasoMs === null &&
        estado.finMs === null && estado.restanteMs === null &&
        estado.durTotalMs === null && estado.pausadoDesde === null;
    }

    if (!esFecha(estado.inicioPasoMs) || estado.inicioPasoMs < finAnterior || estado.inicioPasoMs > guardadaMs) return false;
    const paso = receta.pasos[estado.indice];
    if (estado.estado === 'esperandoManual') {
      return paso.duracionSeg === null && estado.finMs === null &&
        estado.restanteMs === null && estado.durTotalMs === null && estado.pausadoDesde === null;
    }

    const duracionBaseMs = paso.duracionSeg * 1000 / estado.velocidad;
    if (!(paso.duracionSeg > 0) || !Number.isFinite(estado.durTotalMs) ||
        estado.durTotalMs < duracionBaseMs || estado.durTotalMs > MAX_FECHA) return false;
    if (estado.estado === 'pausado') {
      return estado.finMs === null && Number.isFinite(estado.restanteMs) &&
        estado.restanteMs >= 0 && estado.restanteMs <= estado.durTotalMs &&
        esFecha(estado.pausadoDesde) && estado.pausadoDesde >= estado.inicioPasoMs && estado.pausadoDesde <= guardadaMs;
    }
    if (!esFecha(estado.finMs) || estado.finMs < estado.inicioPasoMs ||
        estado.finMs > guardadaMs + estado.durTotalMs + TOLERANCIA_RELOJ_MS ||
        estado.restanteMs !== null || estado.pausadoDesde !== null) return false;
    return estado.estado !== 'esperandoConfirmacion' ||
      (estado.confirmarPasos && estado.finMs <= guardadaMs);
  }

  /**
   * Restaura únicamente una sesión compatible, usando siempre la receta vigente.
   * No reinicia relojes vencidos ni retoma automáticamente una tanda.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} datos - Instantánea obtenida del almacenamiento y parseada de JSON.
   * @param {Object} receta - Receta actual, incluidas las adaptaciones elegidas.
   * @param {number} ahora - Hora actual para descartar marcas futuras incoherentes.
   * @returns {Object|null} Estado del motor con receta, o null si no puede recuperarse.
   >>> SesionCocina.restaurar(JSON.parse(textoGuardado), receta, Date.now())
   */
  function restaurar(datos, receta, ahora) {
    try {
      if (!esRegistro(datos) || datos.version !== VERSION || !esFecha(ahora) ||
          !esFecha(datos.guardadaMs) || datos.guardadaMs > ahora + TOLERANCIA_RELOJ_MS ||
          !configValida(datos.config)) return null;
      const firma = firmaReceta(receta);
      if (firma === null || datos.recetaId !== receta.id || datos.firmaPasos !== firma ||
          !estadoValido(datos.estado, receta, datos.config, datos.guardadaMs)) return null;
      return Object.assign(copiarEstado(datos.estado), { receta });
    } catch (error) {
      return null;
    }
  }

  /**
   * Prepara una instantánea independiente sin duplicar la receta completa.
   * Generado por ChatGPT. Owner: Seachad - (FGV).
   * @param {Object} estado - Sesión activa del motor, con su receta actual.
   * @param {Object} config - comensales, enTandas y vueltaMs que se conservarán.
   * @param {number} ahora - Instante de guardado en milisegundos Unix.
   * @returns {Object|null} Instantánea lista para JSON o null si el estado no es retomable.
   >>> SesionCocina.empaquetar(estado, { comensales: 4, enTandas: false, vueltaMs: null }, Date.now())
   */
  function empaquetar(estado, config, ahora) {
    try {
      if (!esRegistro(estado) || !configValida(config)) return null;
      const datos = {
        version: VERSION,
        recetaId: estado.receta.id,
        config: { comensales: config.comensales, enTandas: config.enTandas, vueltaMs: config.vueltaMs },
        guardadaMs: ahora,
        firmaPasos: firmaReceta(estado.receta),
        estado: copiarEstado(estado)
      };
      return restaurar(datos, estado.receta, ahora) ? datos : null;
    } catch (error) {
      return null;
    }
  }

  const api = { empaquetar, restaurar };
  raiz.SesionCocina = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
