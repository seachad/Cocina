'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nucleo.js');
const S = require('../sesion.js');

const T0 = 1800000000000;
const receta = {
  id: 'arroz-de-prueba', nombre: 'Arroz de prueba',
  pasos: [
    { id: 'preparar', fase: 'preparacion', titulo: 'Prepara las verduras', voz: 'Corta las verduras.', duracionSeg: null, duracionEstimadaSeg: 60 },
    { id: 'sofrito', fase: 'ejecucion', titulo: 'Termina el sofrito', voz: 'Cocina hasta que esté listo.', duracionSeg: 120 },
    { id: 'arroz', fase: 'ejecucion', titulo: 'Cuece el arroz', voz: 'Añade el arroz y cuece.', duracionSeg: 300 },
    { id: 'reposo', fase: 'ejecucion', titulo: 'Deja reposar', voz: 'Espera un minuto.', duracionSeg: 60 }
  ]
};
const config = { comensales: 4, enTandas: false, vueltaMs: null };

/**
 * Genera un estado inicial confirmado para los escenarios de persistencia.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {Object} opciones - Opciones adicionales de índice y tandas.
 * @returns {Object} Estado inicial del motor.
 >>> inicial({ desdeIndice: 1 })
 */
function inicial(opciones) {
  return N.cocinaInicial(receta, T0, 1, { confirmarPasos: true, ...opciones }).estado;
}

/**
 * Simula el transporte JSON de una instantánea del almacenamiento.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {Object} valor - Dato serializable que se quiere copiar.
 * @returns {Object} Copia sin referencias compartidas.
 >>> porJSON({ version: 1 })
 */
function porJSON(valor) {
  return JSON.parse(JSON.stringify(valor));
}

/**
 * Ejecuta una acción del motor en un instante controlado.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {Object} estado - Estado previo del motor.
 * @param {string} tipo - Acción que se desea ejecutar.
 * @param {number} ahora - Instante simulado en milisegundos Unix.
 * @returns {Object} Estado resultante.
 >>> actuar(estado, 'HECHO', T0 + 60000)
 */
function actuar(estado, tipo, ahora) {
  return N.cocinaReducir(estado, { tipo, ahora }).estado;
}

test('guarda sin receta y restaura el paso manual, las fechas y la configuración sin cambiarlos', () => {
  const estado = inicial();
  const datos = S.empaquetar(estado, config, T0 + 20000);
  assert.equal(datos.version, 1);
  assert.equal(datos.recetaId, receta.id);
  assert.equal(datos.estado.receta, undefined);
  assert.equal(JSON.stringify(datos).includes('Corta las verduras'), false);
  assert.deepEqual(datos.config, config);
  assert.notEqual(datos.config, config);
  const copia = porJSON(datos);
  const restaurado = S.restaurar(copia, receta, T0 + 7200000);
  assert.deepEqual(restaurado, estado);
  assert.equal(restaurado.receta, receta);
  assert.equal(restaurado.estado, 'esperandoManual');
  assert.equal(restaurado.inicioPasoMs, T0);
  assert.deepEqual(copia, datos, 'restaurar no modifica la instantánea');
  assert.equal(N.cocinaEta(restaurado, T0 + 7200000).getTime(), T0 + 7680000);
});

test('tras dos horas de suspensión conserva el deadline vencido y el primer TICK espera confirmación', () => {
  const estado = inicial({ desdeIndice: 1 });
  const datos = porJSON(S.empaquetar(estado, config, T0 + 20000));
  const restaurado = S.restaurar(datos, receta, T0 + 7200000);
  assert.equal(restaurado.estado, 'corriendo');
  assert.equal(restaurado.finMs, T0 + 120000);
  assert.equal(restaurado.finPrevistoInicialMs, estado.finPrevistoInicialMs);
  const tick = N.cocinaReducir(restaurado, { tipo: 'TICK', ahora: T0 + 7200000 });
  assert.equal(tick.estado.indice, 1);
  assert.equal(tick.estado.estado, 'esperandoConfirmacion');
  assert.equal(tick.efectos.filter((efecto) => efecto.tipo === 'fin').length, 1);
  assert.deepEqual(N.cocinaReducir(tick.estado, { tipo: 'TICK', ahora: T0 + 7201000 }).efectos, []);
});

test('restaurar una confirmación pendiente no vuelve a emitir la alerta', () => {
  const vencido = actuar(inicial({ desdeIndice: 1 }), 'TICK', T0 + 120000);
  const datos = porJSON(S.empaquetar(vencido, config, T0 + 121000));
  const restaurado = S.restaurar(datos, receta, T0 + 3600000);
  assert.equal(restaurado.estado, 'esperandoConfirmacion');
  assert.equal(restaurado.finMs, vencido.finMs);
  assert.deepEqual(N.cocinaReducir(restaurado, { tipo: 'TICK', ahora: T0 + 3600000 }).efectos, []);
});

test('una pausa corta mantiene exactamente el restante al recuperar la sesión', () => {
  const pausado = actuar(inicial({ desdeIndice: 1 }), 'PAUSAR', T0 + 30000);
  const datos = porJSON(S.empaquetar(pausado, config, T0 + 31000));
  const restaurado = S.restaurar(datos, receta, T0 + 3600000);
  assert.equal(restaurado.estado, 'pausado');
  assert.equal(restaurado.restanteMs, 90000);
  assert.equal(restaurado.pausadoDesde, T0 + 30000);
  const sigue = actuar(restaurado, 'REANUDAR', T0 + 3600000);
  assert.equal(sigue.finMs, T0 + 3690000);
});

test('entre tandas se recupera con historial y vuelta prevista; no se inicia sola', () => {
  let estado = inicial({ pausaTrasPasoId: 'sofrito' });
  estado = actuar(estado, 'HECHO', T0 + 60000);
  estado = actuar(estado, 'HECHO', T0 + 180000);
  const ajustes = { comensales: 7, enTandas: true, vueltaMs: T0 + 10800000 };
  const datos = porJSON(S.empaquetar(estado, ajustes, T0 + 181000));
  const restaurado = S.restaurar(datos, receta, T0 + 7200000);
  assert.equal(restaurado.estado, 'entreTandas');
  assert.equal(restaurado.inicioPasoMs, null);
  assert.equal(restaurado.pausaTandaMs, T0 + 180000);
  assert.deepEqual(datos.config, ajustes);
  assert.deepEqual(restaurado.historial, estado.historial);
  assert.equal(actuar(restaurado, 'TICK', T0 + 7200000), restaurado);
  assert.equal(actuar(restaurado, 'REANUDAR', T0 + 7200000), restaurado);
  const sigue = actuar(restaurado, 'RETOMAR_TANDA', T0 + 10800000);
  assert.equal(sigue.finMs, T0 + 11100000);
  const segundoGuardado = S.empaquetar(sigue, ajustes, T0 + 10810000);
  assert.ok(segundoGuardado);
  assert.equal(S.restaurar(segundoGuardado, receta, T0 + 10820000).tandaRetomadaMs, T0 + 10800000);
});

test('una receta actualizada conserva su texto vigente pero descarta cambios estructurales', () => {
  const datos = S.empaquetar(inicial({ desdeIndice: 1 }), config, T0);
  const editorial = porJSON(receta);
  editorial.pasos[1].titulo = 'Sofríe con cuidado';
  const restaurado = S.restaurar(datos, editorial, T0 + 1000);
  assert.equal(restaurado.receta, editorial);
  assert.equal(restaurado.receta.pasos[1].titulo, 'Sofríe con cuidado');
  const otra = porJSON(receta);
  otra.id = 'otra-receta';
  assert.equal(S.restaurar(datos, otra, T0), null);
  for (const cambiar of [
    (r) => { r.pasos[1].duracionSeg += 60; },
    (r) => { r.pasos[0].duracionEstimadaSeg += 60; },
    (r) => { r.pasos[0].id = 'nuevo-paso'; },
    (r) => { r.pasos.reverse(); },
    (r) => { r.pasos.pop(); },
    (r) => { r.pasos[1].fase = 'preparacion'; }
  ]) {
    const modificada = porJSON(receta);
    cambiar(modificada);
    assert.equal(S.restaurar(datos, modificada, T0), null);
  }
});

test('los datos corruptos, tipos incorrectos y relojes incoherentes se descartan sin lanzar errores', () => {
  const base = S.empaquetar(inicial({ desdeIndice: 1 }), config, T0 + 30000);
  for (const valor of [null, undefined, [], 1, 'texto', {}, { version: 2 }]) {
    assert.equal(S.restaurar(valor, receta, T0 + 60000), null);
  }
  const alteraciones = [
    (d) => { d.version = 2; },
    (d) => { d.recetaId = 'otra'; },
    (d) => { d.firmaPasos = '[]'; },
    (d) => { d.guardadaMs = NaN; },
    (d) => { d.guardadaMs = T0 + 3600000; },
    (d) => { d.config.comensales = '4'; },
    (d) => { d.config.comensales = 13; },
    (d) => { d.config.enTandas = 'false'; },
    (d) => { d.config.enTandas = true; },
    (d) => { d.config.vueltaMs = 'mañana'; },
    (d) => { d.estado.indice = -1; },
    (d) => { d.estado.indice = 8; },
    (d) => { d.estado.indice = 1.5; },
    (d) => { d.estado.velocidad = 0; },
    (d) => { d.estado.velocidad = 1001; },
    (d) => { d.estado.velocidad = Infinity; },
    (d) => { d.estado.estado = 'desconocido'; },
    (d) => { d.estado.estado = 'esperandoManual'; },
    (d) => { d.estado.estado = 'esperandoConfirmacion'; },
    (d) => { d.estado.finMs = '123'; },
    (d) => { d.estado.finMs = T0 - 1; },
    (d) => { d.estado.durTotalMs = 1; },
    (d) => { d.estado.inicioPasoMs = T0 + 3600000; },
    (d) => { d.estado.inicioCocinaMs = null; },
    (d) => { d.estado.finPrevistoInicialMs = T0 - 1; },
    (d) => { d.estado.finalizadoMs = T0; },
    (d) => { d.estado.ultimoTic = 99; },
    (d) => { d.estado.pausadoDesde = T0; },
    (d) => { d.estado.pausaTrasPasoId = 'inexistente'; },
    (d) => { d.estado.pausaTandaMs = T0; },
    (d) => { d.estado.historial = null; }
  ];
  for (const alterar of alteraciones) {
    const corrupto = porJSON(base);
    alterar(corrupto);
    assert.equal(S.restaurar(corrupto, receta, T0 + 60000), null, String(alterar));
  }
  assert.equal(S.restaurar(base, receta, Infinity), null);
});

test('el historial exige pasos existentes, orden temporal y fin anterior al guardado', () => {
  const estado = actuar(inicial(), 'HECHO', T0 + 60000);
  const base = S.empaquetar(estado, config, T0 + 70000);
  for (const alterar of [
    (d) => { d.estado.historial[0].id = 'arroz'; },
    (d) => { d.estado.historial[0].indice = -1; },
    (d) => { d.estado.historial[0].finMs = T0 - 1; },
    (d) => { d.estado.historial[0].finMs = T0 + 80000; },
    (d) => { d.estado.historial[0].inicioMs = T0 - 1; },
    (d) => { d.estado.historial.push(porJSON(d.estado.historial[0])); }
  ]) {
    const datos = porJSON(base);
    alterar(datos);
    assert.equal(S.restaurar(datos, receta, T0 + 90000), null);
  }
  const restaurado = S.restaurar(base, receta, T0 + 90000);
  restaurado.historial[0].finMs += 1;
  assert.equal(base.estado.historial[0].finMs, T0 + 60000);
});

test('una pausa entre tandas requiere el checkpoint realmente completado', () => {
  const estado = actuar(inicial({ desdeIndice: 1, pausaTrasPasoId: 'sofrito' }), 'HECHO', T0 + 120000);
  const ajustes = { ...config, enTandas: true };
  const base = S.empaquetar(estado, ajustes, T0 + 121000);
  for (const alterar of [
    (d) => { d.estado.historial = []; },
    (d) => { d.estado.pausaTandaMs = null; },
    (d) => { d.estado.pausaTandaMs += 1; },
    (d) => { d.estado.finMs = T0 + 180000; },
    (d) => { d.estado.inicioPasoMs = T0 + 120000; },
    (d) => { d.estado.indice = 3; },
    (d) => { d.estado.tandaRetomadaMs = T0 + 120000; }
  ]) {
    const datos = porJSON(base);
    alterar(datos);
    assert.equal(S.restaurar(datos, receta, T0 + 3600000), null);
  }
});

test('las sesiones terminadas no se guardan ni se retoman', () => {
  const activo = inicial({ desdeIndice: 3 });
  const datos = S.empaquetar(activo, config, T0);
  const terminado = actuar(activo, 'HECHO', T0 + 60000);
  assert.equal(S.empaquetar(terminado, config, T0 + 60000), null);
  datos.estado.estado = 'terminado';
  datos.estado.finalizadoMs = T0 + 60000;
  assert.equal(S.restaurar(datos, receta, T0 + 120000), null);
});

test('campos ajenos y recetas incrustadas no sustituyen los datos vigentes', () => {
  const datos = S.empaquetar(inicial(), config, T0);
  datos.estado.receta = { id: 'no-es-la-receta' };
  datos.estado.campoAjeno = 'ignorado';
  const restaurado = S.restaurar(datos, receta, T0);
  assert.equal(restaurado.receta, receta);
  assert.equal(restaurado.campoAjeno, undefined);
  const siguiente = S.empaquetar(restaurado, datos.config, T0);
  assert.equal(siguiente.estado.receta, undefined);
  assert.equal(siguiente.estado.campoAjeno, undefined);
});

test('empaquetar devuelve null ante entradas no válidas y no accede a localStorage', () => {
  for (const estado of [null, {}, { receta }, { estado: 'terminado' }]) {
    assert.equal(S.empaquetar(estado, config, T0), null);
  }
  assert.equal(S.empaquetar(inicial(), { ...config, vueltaMs: undefined }, T0), null);
  assert.ok(S.empaquetar(inicial(), config, T0));
});
