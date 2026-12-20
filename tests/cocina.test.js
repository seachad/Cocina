'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nucleo.js');
const arroz = require('../recetas.js')[0];

const T0 = 1_000_000_000_000;
const tipos = (ef) => ef.map((e) => e.tipo);
const R = (est, tipo, ahora) => N.cocinaReducir(est, { tipo, ahora });
const iniciar = (vel) => N.cocinaInicial(arroz, T0, vel || 1).estado;

test('inicial: paso 0 corriendo con efectos campana y voz', () => {
  const r = N.cocinaInicial(arroz, T0, 1);
  assert.equal(r.estado.estado, 'corriendo');
  assert.equal(r.estado.indice, 0);
  assert.equal(r.estado.finMs, T0 + 120000);
  assert.deepEqual(tipos(r.efectos), ['campana', 'voz']);
  assert.ok(r.efectos[1].texto.startsWith('Paso 1 de 18. Remoja las ñoras.'));
  assert.ok(r.efectos[1].texto.endsWith('Tiempo: 2 minutos.'));
});

test('TICK antes de tiempo no avanza; tic en los últimos 10 s, uno por segundo, agudo en ≤3', () => {
  let est = iniciar();
  let r = R(est, 'TICK', T0 + 60000);
  assert.deepEqual(r.efectos, []);
  assert.equal(r.estado.indice, 0);
  // recorre los últimos 11 segundos de 250 en 250 ms
  const tics = [];
  for (let t = T0 + 108000; t < T0 + 120000; t += 250) {
    r = R(est, 'TICK', t);
    est = r.estado;
    r.efectos.forEach((e) => tics.push(e));
  }
  assert.equal(tics.length, 10);
  assert.ok(tics.every((e) => e.tipo === 'tic'));
  assert.deepEqual(tics.map((e) => e.agudo), [false, false, false, false, false, false, false, true, true, true]);
});

test('TICK al vencer: efecto fin + avanza al paso 1 con finMs = ahora + 240000', () => {
  const est = iniciar();
  const ahora = T0 + 120000;
  const r = R(est, 'TICK', ahora);
  assert.equal(r.estado.indice, 1);
  assert.equal(r.estado.finMs, ahora + 240000);
  assert.deepEqual(tipos(r.efectos), ['fin', 'campana', 'voz']);
});

test('TICK tras 10 minutos de ausencia avanza solo un paso', () => {
  const est = iniciar();
  const ahora = T0 + 600000;
  const r = R(est, 'TICK', ahora);
  assert.equal(r.estado.indice, 1);
  assert.equal(r.estado.finMs, ahora + 240000);
});

test('paso manual: esperandoManual, TICK no avanza, HECHO avanza', () => {
  let est = iniciar();
  est = R(est, 'SIGUIENTE', T0).estado;
  est = R(est, 'SIGUIENTE', T0).estado;
  est = R(est, 'SIGUIENTE', T0).estado; // índice 3 = cortar-bogavante
  assert.equal(est.indice, 3);
  assert.equal(est.estado, 'esperandoManual');
  assert.equal(est.finMs, null);
  const r = R(est, 'TICK', T0 + 99999999);
  assert.equal(r.estado.indice, 3);
  assert.deepEqual(r.efectos, []);
  const h = R(r.estado, 'HECHO', T0 + 1000);
  assert.equal(h.estado.indice, 4);
  assert.equal(h.estado.estado, 'corriendo');
});

test('PAUSAR/REANUDAR conserva el tiempo restante', () => {
  let est = iniciar();
  let r = R(est, 'PAUSAR', T0 + 20000);
  assert.equal(r.estado.estado, 'pausado');
  assert.equal(r.estado.restanteMs, 100000);
  assert.deepEqual(tipos(r.efectos), ['callar']);
  // un TICK en pausa no hace nada
  assert.deepEqual(R(r.estado, 'TICK', T0 + 500000).efectos, []);
  r = R(r.estado, 'REANUDAR', T0 + 50000);
  assert.equal(r.estado.estado, 'corriendo');
  assert.equal(r.estado.finMs, T0 + 150000);
});

test('ANTERIOR reinicia el paso previo; en el paso 0 se queda en 0', () => {
  let est = iniciar();
  let r = R(est, 'ANTERIOR', T0 + 5000);
  assert.equal(r.estado.indice, 0);
  assert.equal(r.estado.finMs, T0 + 5000 + 120000);
  est = R(est, 'SIGUIENTE', T0 + 1000).estado;
  assert.equal(est.indice, 1);
  r = R(est, 'ANTERIOR', T0 + 2000);
  assert.equal(r.estado.indice, 0);
  assert.equal(r.estado.finMs, T0 + 2000 + 120000);
});

test('MAS_TIEMPO suma 60 s (corriendo y pausado)', () => {
  const est = iniciar();
  const r = R(est, 'MAS_TIEMPO', T0 + 1000);
  assert.equal(r.estado.finMs, est.finMs + 60000);
  const p = R(est, 'PAUSAR', T0 + 1000).estado;
  const r2 = R(p, 'MAS_TIEMPO', T0 + 2000);
  assert.equal(r2.estado.restanteMs, p.restanteMs + 60000);
});

test('MAS_TIEMPO en pausado reinicia ultimoTic si el restante supera 10 s y amplía durTotalMs', () => {
  let est = iniciar();
  est = R(est, 'TICK', T0 + 111000).estado; // ultimoTic = 9
  assert.equal(est.ultimoTic, 9);
  est = R(est, 'PAUSAR', T0 + 111000).estado; // restante 9000
  const r = R(est, 'MAS_TIEMPO', T0 + 112000);
  assert.equal(r.estado.restanteMs, 69000);
  assert.equal(r.estado.ultimoTic, 11);
  assert.equal(r.estado.durTotalMs, 180000);
});

test('SIGUIENTE en el último paso → terminado con fanfarria', () => {
  let est = iniciar();
  for (let i = 0; i < 17; i++) est = R(est, 'SIGUIENTE', T0).estado;
  assert.equal(est.indice, 17);
  const r = R(est, 'SIGUIENTE', T0);
  assert.equal(r.estado.estado, 'terminado');
  assert.ok(tipos(r.efectos).includes('fanfarria'));
  assert.equal(r.efectos.find((e) => e.tipo === 'voz').texto, 'Listo. ¡Que aproveche!');
  assert.equal(N.cocinaProgreso(r.estado, T0), 1);
});

test('velocidad 30 divide las duraciones', () => {
  const r = N.cocinaInicial(arroz, T0, 30);
  assert.equal(r.estado.finMs, T0 + 4000);
  const mas = R(r.estado, 'MAS_TIEMPO', T0);
  assert.equal(mas.estado.finMs, T0 + 4000 + 2000);
});

test('cocinaProgreso crece de 0 a 1 y cocinaEta en el inicio = ahora + 4470 s', () => {
  let est = iniciar();
  assert.equal(N.cocinaProgreso(est, T0), 0);
  assert.equal(N.cocinaEta(est, T0).getTime(), T0 + 4470000);
  let anterior = 0;
  for (let i = 0; i < 17; i++) {
    est = R(est, 'SIGUIENTE', T0 + i).estado;
    const p = N.cocinaProgreso(est, T0 + i);
    assert.ok(p > anterior && p < 1);
    anterior = p;
  }
  // mitad del primer paso
  const e0 = iniciar();
  assert.ok(Math.abs(N.cocinaProgreso(e0, T0 + 60000) - 60 / 4470) < 1e-9);
  assert.equal(N.cocinaEta(e0, T0 + 60000).getTime(), T0 + 60000 + 4410000);
});


const recetaTandas = {
  pasos: [
    { id: 'preparar', titulo: 'Prepara las verduras', voz: 'Corta las verduras.', duracionSeg: null, duracionEstimadaSeg: 60 },
    { id: 'sofrito', titulo: 'Termina el sofrito', voz: 'Cocina hasta que esté listo.', duracionSeg: 120 },
    { id: 'arroz', titulo: 'Cuece el arroz', voz: 'Añade el arroz y cuece.', duracionSeg: 300 },
    { id: 'reposo', titulo: 'Deja reposar', voz: 'Espera un minuto.', duracionSeg: 60 }
  ]
};

test('avance confirmado: un aviso al vencer, sin saltar pasos aunque la pestaña vuelva tarde', () => {
  const inicial = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true, desdeIndice: 1 }).estado;
  const vencido = R(inicial, 'TICK', T0 + 600000);
  assert.equal(vencido.estado.estado, 'esperandoConfirmacion');
  assert.equal(vencido.estado.indice, 1);
  assert.equal(vencido.estado.finMs, T0 + 120000);
  assert.deepEqual(tipos(vencido.efectos), ['fin', 'voz']);
  assert.equal(vencido.efectos[1].aviso, true);
  const repetido = R(vencido.estado, 'TICK', T0 + 660000);
  assert.equal(repetido.estado, vencido.estado);
  assert.deepEqual(repetido.efectos, []);
  const horario = N.cocinaHorario(repetido.estado, T0 + 660000);
  assert.equal(horario.pasos[2].inicio.getTime(), T0 + 660000);
  assert.equal(horario.pasos[2].fin.getTime() - horario.pasos[2].inicio.getTime(), 300000);
  assert.equal(horario.fin.getTime(), T0 + 1020000);
  const siguiente = R(repetido.estado, 'HECHO', T0 + 660000).estado;
  assert.equal(siguiente.indice, 2);
  assert.equal(siguiente.finMs, T0 + 960000);
  assert.equal(inicial.estado, 'corriendo', 'el estado de entrada no se modifica');
});

test('paso manual largo: desplaza el horario completo sin descontar tiempo del sofrito ni del arroz', () => {
  const inicial = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true }).estado;
  assert.equal(inicial.finPrevistoInicialMs, T0 + 540000);
  const tarde = T0 + 150000;
  const horario = N.cocinaHorario(inicial, tarde);
  assert.equal(horario.fin.getTime(), T0 + 630000);
  assert.equal(horario.desfaseMs, 90000);
  assert.equal(horario.pasos[1].inicio.getTime(), tarde);
  assert.equal(horario.pasos[1].fin.getTime(), tarde + 120000);
  assert.equal(horario.pasos[2].fin.getTime() - horario.pasos[2].inicio.getTime(), 300000);
  const siguiente = R(inicial, 'HECHO', tarde).estado;
  assert.equal(N.cocinaEta(siguiente, tarde).getTime(), horario.fin.getTime());
  assert.deepEqual(siguiente.historial, [{ indice: 0, id: 'preparar', inicioMs: T0, finMs: tarde }]);
  const recalculado = N.cocinaHorario(siguiente, tarde + 60000);
  assert.equal(recalculado.fin.getTime(), horario.fin.getTime(), 'el retraso se aplica una sola vez');
  assert.equal(recalculado.pasos[0].real, true);
  assert.equal(recalculado.pasos[0].fin.getTime(), tarde);
});

test('añadir un minuto después de vencer concede un minuto completo desde ahora', () => {
  const inicial = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true, desdeIndice: 1 }).estado;
  const tarde = T0 + 600000;
  for (const est of [inicial, R(inicial, 'TICK', tarde).estado]) {
    const ampliado = R(est, 'MAS_TIEMPO', tarde).estado;
    assert.equal(ampliado.estado, 'corriendo');
    assert.equal(ampliado.finMs, tarde + 60000);
    assert.equal(N.cocinaRestanteMs(ampliado, tarde), 60000);
    assert.equal(N.cocinaEta(ampliado, tarde).getTime(), tarde + 420000);
    assert.deepEqual(R(ampliado, 'TICK', tarde + 1000).efectos, []);
  }
});

test('una pausa larga conserva el resto del paso y desplaza todas las horas pendientes', () => {
  const inicial = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true, desdeIndice: 1 }).estado;
  const pausado = R(inicial, 'PAUSAR', T0 + 20000).estado;
  const ahora = T0 + 7200000;
  const horario = N.cocinaHorario(pausado, ahora);
  assert.equal(horario.condicional, true);
  assert.equal(N.cocinaRestanteMs(pausado, ahora), 100000);
  assert.equal(horario.fin.getTime(), ahora + 460000);
  const retomado = R(pausado, 'REANUDAR', ahora).estado;
  assert.equal(retomado.finMs, ahora + 100000);
  assert.equal(N.cocinaHorario(retomado, ahora).condicional, false);
  assert.equal(N.cocinaEta(retomado, ahora + 60000).getTime(), horario.fin.getTime());
});

test('pausa entre tandas: no inicia el arroz y solo RETOMAR_TANDA continúa tras recargar', () => {
  const inicial = N.cocinaInicial(recetaTandas, T0, 1, {
    confirmarPasos: true, desdeIndice: 1, pausaTrasPasoId: 'sofrito'
  }).estado;
  const listo = R(inicial, 'TICK', T0 + 120000).estado;
  const pausa = R(listo, 'HECHO', T0 + 130000);
  assert.equal(pausa.estado.estado, 'entreTandas');
  assert.equal(pausa.estado.indice, 2);
  assert.equal(pausa.estado.inicioPasoMs, null);
  assert.equal(pausa.estado.finMs, null);
  assert.equal(pausa.estado.pausaTandaMs, T0 + 130000);
  assert.ok(!tipos(pausa.efectos).includes('campana'));
  assert.equal(pausa.efectos.find((e) => e.tipo === 'voz').aviso, true);
  const restaurado = JSON.parse(JSON.stringify(pausa.estado));
  const vuelta = T0 + 10800000;
  for (const accion of ['TICK', 'HECHO', 'SIGUIENTE', 'REANUDAR', 'REINICIAR_PASO', 'ANTERIOR']) {
    const quieto = R(restaurado, accion, vuelta);
    assert.equal(quieto.estado, restaurado);
    assert.deepEqual(quieto.efectos, []);
  }
  const horario = N.cocinaHorario(restaurado, vuelta);
  assert.equal(horario.condicional, true);
  assert.equal(horario.pasos[2].inicio.getTime(), vuelta);
  assert.equal(horario.fin.getTime(), vuelta + 360000);
  assert.equal(N.cocinaProgreso(restaurado, vuelta), 180 / 540);
  const retomado = R(restaurado, 'RETOMAR_TANDA', vuelta).estado;
  assert.equal(retomado.estado, 'corriendo');
  assert.equal(retomado.inicioPasoMs, vuelta);
  assert.equal(retomado.finMs, vuelta + 300000);
  assert.equal(retomado.tandaRetomadaMs, vuelta);
  assert.equal(N.cocinaEta(retomado, vuelta + 120000).getTime(), vuelta + 360000);
});

test('el historial real y la hora final permanecen estables después de terminar', () => {
  let est = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true }).estado;
  est = R(est, 'HECHO', T0 + 60000).estado;
  est = R(est, 'HECHO', T0 + 180000).estado;
  est = R(est, 'HECHO', T0 + 480000).estado;
  est = R(est, 'HECHO', T0 + 540000).estado;
  assert.equal(est.finalizadoMs, T0 + 540000);
  const restaurado = JSON.parse(JSON.stringify(est));
  const horario = N.cocinaHorario(restaurado, T0 + 3600000);
  assert.equal(N.cocinaEta(restaurado, T0 + 3600000).getTime(), T0 + 540000);
  assert.equal(horario.fin.getTime(), T0 + 540000);
  assert.equal(horario.desfaseMs, 0);
  assert.equal(horario.pasos.filter((p) => p.real).length, 4);
  assert.equal(horario.pasos[3].fin.getTime(), T0 + 540000);
  assert.deepEqual(R(restaurado, 'HECHO', T0 + 3600000).efectos, []);
});

test('empezar desde un paso calcula solo lo pendiente y no inventa horas de pasos saltados', () => {
  const est = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true, desdeIndice: 2 }).estado;
  assert.equal(est.indice, 2);
  assert.equal(est.finPrevistoInicialMs, T0 + 360000);
  const horario = N.cocinaHorario(est, T0);
  assert.equal(horario.desfaseMs, 0);
  assert.deepEqual(horario.pasos[0], { inicio: null, fin: null, real: false, actual: false, omitido: true });
  assert.equal(horario.pasos[2].inicio.getTime(), T0);
});

test('un checkpoint inexistente o sin tanda siguiente y un índice inválido se rechazan', () => {
  for (const pausaTrasPasoId of ['inexistente', 'reposo']) {
    assert.throws(() => N.cocinaInicial(recetaTandas, T0, 1, { pausaTrasPasoId }), RangeError);
  }
  for (const desdeIndice of [-1, 4, 1.5, '2']) {
    assert.throws(() => N.cocinaInicial(recetaTandas, T0, 1, { desdeIndice }), RangeError);
  }
});

test('volver a un paso descarta el historial que se repite y conserva la previsión original', () => {
  let est = N.cocinaInicial(recetaTandas, T0, 1, { confirmarPasos: true }).estado;
  est = R(est, 'HECHO', T0 + 60000).estado;
  est = R(est, 'HECHO', T0 + 180000).estado;
  const atras = R(est, 'ANTERIOR', T0 + 240000).estado;
  assert.equal(atras.indice, 1);
  assert.equal(atras.historial.length, 1);
  assert.equal(atras.historial[0].id, 'preparar');
  assert.equal(atras.finPrevistoInicialMs, T0 + 540000);
  assert.equal(N.cocinaEta(atras, T0 + 240000).getTime(), T0 + 720000);
});
