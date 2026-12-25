(function(){
'use strict';
const $=id=>document.getElementById(id);
const frase='Hola. Vamos a cocinar sin complicarnos. Pon el fuego al cinco y echa una cucharada de aceite.';
const eventos=[];
/**
 * Muestra un informe local sin enviar datos del dispositivo.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {string} texto - Resultado comunicado por el lector o el audio de prueba.
 >>> informe('Prueba parada.')
 */
function informe(texto){
 eventos.push(texto);if(eventos.length>12)eventos.shift();
 const voces=lector.listar();
 $('informe-prueba').value=navigator.userAgent+'\nVoces españolas: '+(voces.map(v=>v.name+' ['+v.lang+']').join(', ')||'ninguna enumerada')+'\n'+eventos.join('\n');
 $('resultado-prueba').textContent=texto;
}
const lector=window.VozEspanola.crear(window.speechSynthesis,window.SpeechSynthesisUtterance,informe);
/**
 * Actualiza las voces y conserva la selección del sistema durante las pruebas.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @returns {void} Actualiza el selector de la página de ayuda.
 >>> listar()
 */
function listar(){const valor=$('voz-prueba').value;const voces=lector.listar();$('voz-prueba').replaceChildren(new Option('Español · automática',''),new Option('Español · voz del sistema',window.VozEspanola.SISTEMA),...voces.map(v=>new Option(v.name+' · '+v.lang,v.voiceURI)));if(valor===window.VozEspanola.SISTEMA||voces.some(v=>v.voiceURI===valor))$('voz-prueba').value=valor;}
/**
 * Detiene voz y sonido antes de una nueva prueba.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @returns {void} Cancela la lectura y pausa el archivo de sonido.
 >>> parar()
 */
function parar(){lector.callar();$('sonido-prueba').pause();}
$('probar-voz').onclick=()=>{parar();lector.seleccionar($('voz-prueba').value);lector.decir(frase);};
$('voz-sistema').onclick=()=>{
 parar();$('voz-prueba').value=window.VozEspanola.SISTEMA;
 lector.seleccionar(window.VozEspanola.SISTEMA);lector.decir(frase);
};
$('parar-prueba').onclick=()=>{parar();informe('Prueba parada.');};
$('sonido-prueba').onplaying=()=>{lector.callar();informe('Las tres notas están reproduciéndose. ¿Las oyes?');};
$('sonido-prueba').onended=()=>informe('Las tres notas han terminado.');
$('sonido-prueba').onerror=()=>informe('No se pudo cargar el archivo de sonido. Recarga la página.');
window.speechSynthesis?.addEventListener('voiceschanged',listar);listar();informe('Todo listo. Prueba primero las tres notas.');
})();
