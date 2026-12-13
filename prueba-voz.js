(function(){
'use strict';
const $=id=>document.getElementById(id);
let alternativa=null;
const frase='Hola. Vamos a cocinar sin complicarnos. Pon el fuego al cinco y echa una cucharada de aceite.';
const eventos=[];
function informe(texto){
 eventos.push(texto);if(eventos.length>12)eventos.shift();
 const voces=window.VozEspanola.espanolas(window.speechSynthesis?.getVoices()||[]);
 $('informe-prueba').value=navigator.userAgent+'\nVoces españolas: '+(voces.map(v=>v.name+' ['+v.lang+']').join(', ')||'ninguna enumerada')+'\n'+eventos.join('\n');
 $('resultado-prueba').textContent=texto;
}
const lector=window.VozEspanola.crear(window.speechSynthesis,window.SpeechSynthesisUtterance,informe);
function listar(){const valor=$('voz-prueba').value;const voces=lector.listar();$('voz-prueba').replaceChildren(new Option('Español · automática',''),...voces.map(v=>new Option(v.name+' · '+v.lang,v.voiceURI)));if(voces.some(v=>v.voiceURI===valor))$('voz-prueba').value=valor;}
function parar(){lector.callar();if(alternativa){window.speechSynthesis.cancel();alternativa=null;}$('sonido-prueba').pause();}
$('probar-voz').onclick=()=>{parar();lector.seleccionar($('voz-prueba').value);lector.decir(frase);};
$('voz-sistema').onclick=()=>{
 parar();if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){informe('Este navegador no ofrece lectura.');return;}
 const u=new SpeechSynthesisUtterance(frase);alternativa=u;u.lang='es-ES';u.volume=1;u.rate=0.95;
 u.onstart=()=>informe('Voz alternativa: el navegador indica que ha empezado. ¿La oyes?');
 u.onend=()=>{if(alternativa===u){alternativa=null;informe('Voz alternativa: el navegador indica que ha terminado.');}};
 u.onerror=e=>{if(alternativa===u){alternativa=null;informe('Voz alternativa: '+e.error);}};
 window.speechSynthesis.speak(u);
};
$('parar-prueba').onclick=()=>{parar();informe('Prueba parada.');};
$('sonido-prueba').onplaying=()=>{lector.callar();if(alternativa){window.speechSynthesis.cancel();alternativa=null;}informe('Las tres notas están reproduciéndose. ¿Las oyes?');};
$('sonido-prueba').onended=()=>informe('Las tres notas han terminado.');
$('sonido-prueba').onerror=()=>informe('No se pudo cargar el archivo de sonido. Recarga la página.');
window.speechSynthesis?.addEventListener('voiceschanged',listar);listar();informe('Todo listo. Prueba primero las tres notas.');
})();
