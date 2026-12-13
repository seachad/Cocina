(function(root){
'use strict';
function espanolas(voces){return voces.filter(v=>/^es(?:[-_]|$)/i.test(v.lang));}
function elegir(voces,preferida){
 const disponibles=espanolas(voces);
 return disponibles.find(v=>v.voiceURI===preferida)||disponibles.find(v=>/^es[-_]ES$/i.test(v.lang))||disponibles[0]||null;
}
function crear(sintesis,Utterance,estado=()=>{}){
 let preferida='',pendiente=null,espera=0,retraso=0,actual=null;
 function cancelar(){clearTimeout(espera);clearTimeout(retraso);pendiente=null;actual=null;if(sintesis)sintesis.cancel();}
 function emitir(texto){
  const voz=elegir(sintesis.getVoices(),preferida);
  if(!voz){pendiente=texto;estado('Buscando una voz en español…');clearTimeout(espera);espera=setTimeout(()=>{pendiente=null;estado('No hay una voz española disponible. Activa una voz en español en tu dispositivo o navegador y pulsa «Probar voz».');},2000);return;}
  pendiente=null;clearTimeout(espera);
  const lectura=texto.replace(/unidad\(es\)/g,'unidades').replace(/\(s\)/g,'s').replace(/(\d)\/10/g,'$1 sobre diez').replace(/\bml\b/g,'mililitros').replace(/\bkg\b/g,'kilogramos').replace(/\bg\b/g,'gramos').replace(/°C/g,'grados Celsius');
  const u=new Utterance(lectura);actual=u;u.voice=voz;u.lang=voz.lang.replace('_','-');u.rate=0.95;u.pitch=1;
  u.onerror=()=>{actual=null;estado('No se pudo reproducir la voz española. Prueba otra voz de la lista.');};
  u.onend=()=>{actual=null;};
  estado('Voz: '+voz.name+' · '+u.lang);sintesis.speak(u);
 }
 function actualizar(){if(!sintesis)return;if(pendiente&&elegir(sintesis.getVoices(),preferida))emitir(pendiente);}
 if(sintesis&&sintesis.addEventListener)sintesis.addEventListener('voiceschanged',actualizar);
 return {
  listar:()=>sintesis?espanolas(sintesis.getVoices()):[],
  seleccionar:id=>{preferida=id||'';},
  decir(texto,ms=0){cancelar();if(!sintesis||!Utterance){estado('Este navegador no ofrece lectura en voz alta.');return;}retraso=setTimeout(()=>emitir(texto),ms);},
  callar:cancelar
 };
}
const api={elegir,espanolas,crear};root.VozEspanola=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
