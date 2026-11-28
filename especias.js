// Guía culinaria: cantidades iniciales orientativas para cuatro raciones.
(function(root){
'use strict';
const grupos=[
 {id:'carnes',nombre:'Carnes rojas y cerdo',intro:'Los sabores tostados y la grasa admiten aromas intensos. Elige una hierba y una especia como punto de partida.',receta:'solomillo-de-cerdo-al-horno',especias:[
 ['Pimienta negra','Su picor cálido realza los sabores del dorado sin cambiar el carácter de la carne.','¼ de cucharadita recién molida.','Antes de un asado; en una plancha muy fuerte, mejor al final para no quemarla.'],
 ['Romero · hierba','Su aroma resinoso combina con cordero, cerdo y patatas asadas; resulta potente, así que conviene moderarlo.','1 ramita pequeña o ½ cucharadita seca.','Desde el principio del asado o guiso; retira la ramita antes de servir.'],
 ['Tomillo · hierba','Aporta notas de monte más suaves que el romero y acompaña bien ternera, cerdo y setas.','½ cucharadita seca o 2 ramitas.','En el sofrito o al empezar el asado.'],
 ['Pimentón ahumado','Da color, dulzor y una nota ahumada que encaja con cerdo y adobos.','½ cucharadita.','Mezclado con aceite para adobar; en sofritos, con el fuego bajo o retirado, seguido enseguida del líquido.']
 ]},
 {id:'aves',nombre:'Pollo, pavo y conejo',intro:'Las carnes suaves agradecen aromas frescos o cálidos que no oculten su sabor.',receta:'pollo-al-horno-con-romero',especias:[
 ['Tomillo · hierba','Acompaña el sabor delicado del pollo y el pavo y combina con limón, cebolla y patata.','½ cucharadita seca.','En el aliño antes de hornear o al comienzo de un guiso.'],
 ['Pimentón dulce','Aporta color y un fondo ligeramente dulce, especialmente útil en pollo asado.','1 cucharadita.','En el aliño con aceite; evita dejarlo solo sobre una superficie muy caliente.'],
 ['Comino','Su aroma terroso da profundidad a pinchos, pollo especiado y rellenos de carne.','¼ de cucharadita molida.','En el adobo o brevemente en el sofrito antes de añadir tomate o caldo.'],
 ['Curry · mezcla','Reúne aromas cálidos y especiados para dar personalidad a carnes suaves. La intensidad cambia según la mezcla.','½–1 cucharadita; comprueba si contiene sal o picante.','En el sofrito a fuego suave, removiendo, y después incorpora el líquido.']
 ]},
 {id:'pescados',nombre:'Pescados y mariscos',intro:'En lubina, merluza y dorada convienen cantidades pequeñas; salmón y sardinas admiten sabores más intensos.',receta:'lubina-al-horno',especias:[
 ['Eneldo · hierba','Sus notas frescas y ligeramente anisadas acompañan especialmente al salmón y a las salsas de yogur.','1 cucharada fresca picada o ½ cucharadita seca.','Fresco al servir; seco en el aliño o durante una cocción corta.'],
 ['Perejil · hierba','Aporta frescor vegetal a merluza, lubina, almejas y gambas, sin tapar su sabor.','1–2 cucharadas frescas picadas.','Al final; en salsa verde también puede añadirse parte durante la cocción.'],
 ['Hinojo en semillas','Su aroma anisado combina con pescado al horno, especialmente acompañado de cítricos.','¼ de cucharadita, ligeramente machacada.','En el aliño antes de hornear; empieza con poco para no dominar el pescado.'],
 ['Azafrán','Aporta un aroma floral y cálido a caldos, arroces marineros y guisos de pescado.','10–15 hebras.','Infusiona en un poco de caldo caliente y añade ese líquido durante la cocción.']
 ]},
 {id:'sopas',nombre:'Sopas, caldos y cremas',intro:'En un caldo interesa construir un fondo aromático; en una crema, destacar su ingrediente principal.',receta:'crema-de-calabaza',especias:[
 ['Laurel · hierba','Aporta un fondo vegetal y ligeramente balsámico a caldos y sopas de cocción lenta.','1 hoja para aproximadamente 1 litro.','Al principio de la cocción; retírala antes de triturar o servir.'],
 ['Nuez moscada','Su calidez acompaña cremas de patata, coliflor, puerro y preparaciones con leche.','Una pizca recién rallada.','Al final, prueba y ajusta: en exceso domina y amarga.'],
 ['Jengibre molido','Su picor cálido contrasta con el dulzor de zanahoria y calabaza.','¼ de cucharadita.','En el sofrito, justo antes del caldo. No equivale en cantidad al jengibre fresco.'],
 ['Pimienta negra','Da contraste a cremas suaves y añade profundidad a los caldos.','Una pizca molida o 4–6 granos para un caldo que se vaya a colar.','Los granos al principio; molida, al ajustar el sabor al final.']
 ]},
 {id:'verduras',nombre:'Verduras y patatas',intro:'El horno intensifica el dulzor de las verduras; las especias pueden equilibrarlo o reforzarlo.',receta:'zanahorias-al-horno-con-comino',especias:[
 ['Comino','Su carácter terroso contrasta con el dulzor de zanahoria, calabaza y boniato.','½ cucharadita molida.','Mezclado con aceite antes del horno o al empezar un salteado suave.'],
 ['Pimentón dulce','Da color y sabor redondo a patatas, coliflor y verduras asadas.','½–1 cucharadita.','Mezclado con aceite; si haces un refrito, añade fuera del fuego para evitar que se queme.'],
 ['Orégano · hierba','Su aroma intenso combina con la acidez y el dulzor del tomate y con la berenjena.','½ cucharadita seca.','En una salsa de tomate durante la cocción o en el aliño antes del horno.'],
 ['Nuez moscada','Redondea el sabor de espinacas, brócoli y coliflor, especialmente con bechamel.','Una pizca.','Rallada al final de la salsa o antes de gratinar.']
 ]},
 {id:'legumbres',nombre:'Legumbres',intro:'Las legumbres admiten sabores profundos. Estas combinaciones aportan interés sin depender de embutidos.',receta:'espinacas-con-garbanzos',especias:[
 ['Comino','Refuerza el carácter terroso de garbanzos y lentejas; funciona muy bien con tomate.','½ cucharadita molida.','En el sofrito, brevemente, antes de añadir líquido.'],
 ['Pimentón dulce o ahumado','Aporta color y un fondo cálido a alubias, lentejas y garbanzos. El ahumado recuerda a los guisos tradicionales.','½–1 cucharadita.','Con el fuego bajo o apagado; remueve y añade enseguida caldo o tomate.'],
 ['Laurel · hierba','Construye un aroma de fondo que acompaña guisos largos sin necesidad de picante.','1 hoja.','Al principio; retira antes de servir.'],
 ['Cilantro en semillas','Tiene notas cítricas diferentes de las hojas frescas y aligera el perfil aromático de un guiso especiado.','½ cucharadita machacada o molida.','En el sofrito, con comino si quieres, y después el caldo.']
 ]},
 {id:'arroces',nombre:'Arroces y pasta',intro:'Escoge el aroma según la salsa o el caldo. Un arroz suave necesita menos especias que uno de verduras especiado.',receta:'arroz-de-verduras',especias:[
 ['Azafrán','Da aroma propio, además de color, a paellas, arroces caldosos y risottos.','10–20 hebras.','Infusionado en caldo caliente antes de añadirlo al arroz.'],
 ['Cúrcuma','Aporta color amarillo y un sabor terroso suave; no sustituye el aroma del azafrán.','¼ de cucharadita.','En el sofrito o el caldo de arroces especiados.'],
 ['Albahaca · hierba','Su frescor acompaña tomate, mozzarella y pasta con salsas ligeras.','Un puñado pequeño de hojas frescas.','Justo al final, rasgadas o picadas, para conservar su aroma.'],
 ['Orégano · hierba','Aporta un aroma mediterráneo reconocible a pasta con tomate y verduras asadas.','½ cucharadita seca.','En la salsa durante la cocción, probando antes de añadir más.']
 ]},
 {id:'postres',nombre:'Postres y fruta',intro:'Las especias aportan aroma: no endulzan por sí solas, aunque pueden reforzar la percepción de dulzor.',receta:'manzana-asada-con-canela',especias:[
 ['Canela','Su aroma cálido combina con manzana, pera, avena y arroz con leche.','½ cucharadita molida o 1 rama pequeña.','Molida en masas o sobre fruta; en rama durante una infusión, retirándola al final.'],
 ['Vainilla','Sus notas dulces y florales acompañan lácteos, natillas, bizcochos y chocolate.','½ cucharadita de extracto, ajustando a su concentración.','En masas antes del horno o al final de una crema, siguiendo las indicaciones del producto.'],
 ['Cardamomo','Aporta notas cítricas y florales a arroz con leche, compotas y masas.','Semillas de 2 vainas, machacadas.','Infusiona en el líquido y cuela; en masas, usa las semillas finamente molidas.'],
 ['Clavo','Su aroma penetrante da carácter a compotas y peras, pero domina con facilidad.','1 clavo entero.','Durante la cocción de la fruta; retira antes de servir o triturar.']
 ]}
];
root.GUIA_ESPECIAS=grupos;
if(typeof module==='object'&&module.exports)module.exports=grupos;
})(typeof window!=='undefined'?window:globalThis);
