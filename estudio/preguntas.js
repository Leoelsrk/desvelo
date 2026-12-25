// Preguntas y reglas del estudio. Las usan la página de quien encuesta y el panel. Si cambias el orden de las opciones, cambia también «version»: las respuestas se guardan por posición.
window.ESTUDIO = {
  version: 1, meta: 57, pago: 3500, minutos: 5, demo: 90, letras: 15,
  pasos: [
    { id: 'antes', t: 'Antes de partir', lee: 'Hola. Estamos probando una idea para las salidas nocturnas y nos sirve tu opinión sincera, buena o mala. Son unos 10 minutos, no anotamos tu nombre y puedes parar cuando quieras. ¿Participas?', pre: [
      { id: 'acepta', t: '¿Aceptó participar?', ops: ['Sí', 'No'], corta: [1] },
      { id: 'mayor', t: '¿Tienes 18 años o más?', ops: ['Sí', 'No'], corta: [1] },
      { id: 'ultima', t: '¿Cuándo fuiste por última vez a una discoteca o pub bailable?', ops: ['Este mes', 'Hace 2 o 3 meses', 'Hace más de 3 meses', 'Nunca voy'], corta: [2, 3] }] },
    { id: 'persona', t: 'Sobre la persona', pre: [
      { id: 'edad', t: '¿Qué edad tienes?', ops: ['18 a 21', '22 a 25', '26 a 30', '31 a 40', '41 o más'] },
      { id: 'genero', t: '¿Con qué género te identificas?', ops: ['Mujer', 'Hombre', 'Otro', 'Prefiero no decir'] },
      { id: 'sale', t: '¿Con quién sales casi siempre?', ops: ['Sola o solo', 'Con mi pareja', 'Con 1 o 2 amistades', 'En un grupo más grande'] },
      { id: 'conocer', t: 'Cuando sales, ¿te interesa conocer gente nueva?', ops: ['Sí, para algo romántico', 'Sí, para hacer amistades', 'Depende de la noche', 'No, salgo con los míos'] }] },
    { id: 'noche', t: 'Su última salida', nota: 'Todavía no muestres la app. Deja que cuente con calma.', pre: [
      { id: 'molesto', t: 'Cuéntame de la última vez que saliste. ¿Qué fue lo más molesto?', texto: 1 },
      { id: 'paso', t: '¿Algo de esto te pasó esa noche?', varias: 1, ops: ['Mucha fila para entrar', 'Mucha fila en la barra', 'Quise hablarle a alguien y no me atreví', 'Alguien me incomodó', 'No encontramos mesa', 'Costó juntar al grupo', 'Nada de esto'], sola: 6 },
      { id: 'barra', t: '¿Cuánto esperaste en la barra la vez que más?', ops: ['Menos de 5 minutos', 'Entre 5 y 15', 'Entre 15 y 30', 'Más de 30', 'No pedí nada'] },
      { id: 'citas', t: '¿Has usado apps de citas?', ops: ['Sí, ahora', 'Antes, ya no', 'Nunca'] }] },
    { id: 'app', t: 'Muestra la app', demo: 1, nota: 'Pásale el teléfono y pídele cada cosa. No expliques ni vendas: mira dónde duda y anótalo. Los botones de la franja de arriba, como el escaneo de la puerta, los tocas tú.', pre: [
      { id: 'h1', t: 'Abre tu entrada para mostrarla en la puerta', corto: 'Abrir la entrada', tarea: 1 }, { id: 'h2', t: 'Sácate la foto en el espejo mágico', corto: 'Usar el espejo mágico', tarea: 1 }, { id: 'h3', t: 'Mira quién está y dale like a alguien', corto: 'Dar un like', tarea: 1 }, { id: 'h4', t: 'Pide algo en la barra sin hacer fila', corto: 'Pedir en la barra', tarea: 1 }, { id: 'h5', t: 'Busca cómo pedir ayuda si algo te incomoda', corto: 'Pedir ayuda', tarea: 1 },
      { id: 'traba', t: '¿Dónde dudó o se trabó? ¿Qué comentó mientras la usaba?', texto: 1 }] },
    { id: 'opina', t: 'Su opinión', pre: [
      { id: 'explica', t: 'Con tus palabras, ¿para qué sirve esta app?', texto: 1 },
      { id: 'entendio', t: 'Según tú, ¿entendió para qué sirve?', tuya: 1, ops: ['Sí, clarito', 'Más o menos', 'No'] },
      { id: 'mejor', t: '¿Qué fue lo que más te sirvió?', ops: ['Entrar con código', 'La foto del espejo', 'Conocer gente', 'Pedir sin fila', 'Reservar mesa', 'Nada'] },
      { id: 'usaria', t: 'Si el local de tu próxima salida la tuviera, ¿la usarías?', escala: ['Seguro que no', 'Seguro que sí'] },
      { id: 'elige', t: '¿Elegirías un local por tener esta app?', ops: ['Sí', 'Tal vez', 'No'] }] },
    { id: 'dudas', t: 'Dudas y confianza', pre: [
      { id: 'segura', t: 'Con esta app, ¿te sentirías más o menos segura o seguro al salir?', ops: ['Más', 'Igual', 'Menos'] },
      { id: 'frena', t: '¿Qué te haría no usarla?', varias: 1, ops: ['Que me vean desconocidos', 'Que usen mal mi foto', 'Dar mis datos', 'Que me molesten', 'Gastar de más', 'Que nadie la use', 'Prefiero no usar el teléfono al salir', 'Nada'], sola: 7 },
      { id: 'cambia', t: '¿Qué le cambiarías o le falta?', texto: 1 }] },
    { id: 'cierre', t: 'Para terminar', pre: [
      { id: 'avisar', t: '¿Quieres que te avisemos cuando un local la tenga?', ops: ['Sí', 'No'] },
      { id: 'contacto', t: 'WhatsApp o Instagram', contacto: 1, opcional: 1, lee: 'Si me dejas tu contacto, el equipo de Desvelo lo usa solo para dos cosas: confirmar que esta conversación ocurrió y avisarte si me dijiste que sí. No se comparte, no queda en mi teléfono y se borra al terminar el estudio. Es opcional y puedes pedir que lo borren antes.' },
      { id: 'permiso', t: '¿Aceptó dejar su contacto para eso?', ops: ['Sí', 'No'], si: 'contacto' },
      { id: 'animo', t: '¿Cuánto interés mostró al usar la app?', tuya: 1, escala: ['Nada', 'Mucho'] },
      { id: 'lugar', t: '¿Dónde fue la encuesta?', tuya: 1, ops: ['Universidad o instituto', 'Cerca de un local', 'Plaza o café', 'Una casa', 'Otro lugar'] },
      { id: 'conocida', t: '¿Conocías a esta persona?', tuya: 1, ops: ['No', 'De vista', 'Es amistad o familia'] },
      { id: 'frase', t: 'Anota una frase suya, tal como la dijo', tuya: 1, texto: 1, opcional: 1 }] },
  ],
};
{
  const E = window.ESTUDIO, todas = E.pasos.flatMap((p) => p.pre); E.TAREA = ['Lo hizo sin ayuda', 'Con ayuda', 'No pudo']; E.todas = todas;
  E.ops = (q) => (q.tarea ? E.TAREA : q.ops);
  E.aplica = (q, r) => !q.si || !!(r[q.si] ?? '').trim();
  E.falta = (q, r) => E.aplica(q, r) && !q.opcional && (q.texto ? (r[q.id] ?? '').trim().length < E.letras : q.varias ? !(r[q.id] ?? []).length : r[q.id] == null);
  E.corta = (r) => todas.find((q) => q.corta?.includes(r[q.id]));
  /** Lo que se revisa solo. Grave: no cuenta para pago. Lo demás es para mirar con atención. */
  E.revisa = (e, otras = []) => {
    const a = [], r = e.r, dice = (grave, t) => a.push({ grave, t }), min = (e.fin - e.ini) / 60000, faltan = todas.filter((q) => E.falta(q, r)).length; if (E.corta(r)) dice(true, 'La persona no cumple las condiciones'); if (faltan) dice(true, `Faltan ${faltan} respuestas`); if (r.contacto && r.permiso !== 0) dice(true, 'Trae un contacto sin permiso');
    if (min < E.minutos) dice(true, `Duró ${Math.max(0, Math.round(min))} minutos y el mínimo es ${E.minutos}`); if ((e.demo || 0) < E.demo) dice(true, `La app se mostró ${Math.round(e.demo || 0)} segundos y el mínimo es ${E.demo}`); if (r.conocida === 2) dice(true, 'Es amistad o familia de quien encuestó');
    const n = (t) => (t ?? '').toLowerCase().replace(/\s+/g, ' ').trim(); for (const o of otras) { if (o.id === e.id) continue; if (o.quien === e.quien && o.ini < e.fin && e.ini < o.fin) dice(true, 'Se cruza en horario con otra encuesta suya'); if (todas.some((q) => q.texto && n(r[q.id]).length > 24 && n(r[q.id]) === n(o.r[q.id]))) dice(true, 'Repite un texto de otra encuesta'); if (n(r.contacto).length > 4 && n(r.contacto) === n(o.r.contacto)) dice(true, 'El contacto ya aparece en otra encuesta'); }
    if (!(r.contacto ?? '').trim()) dice(false, 'No dejó contacto, así que no se puede confirmar'); return a.filter((x, i) => a.findIndex((y) => y.t === x.t) === i);
  };
  // Código que viaja por WhatsApp: datos en base64 más un número de control, para notar si llegó cortado o cambiado.
  const suma = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  E.escribe = (e) => { const b = new TextEncoder().encode(JSON.stringify(e)); let s = ''; for (const x of b) s += String.fromCharCode(x); const c = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `DSV${E.version}.${c}.${suma(c)}`; };
  E.lee = (texto) => { const ok = [], malos = []; for (const m of texto.matchAll(/DSV(\d+)\.([\w-]+)(?:\.([a-z0-9]+))?/g)) { try { if (suma(m[2]) !== m[3]) throw 0; const e = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); if (!/^[a-z0-9]{8,20}$/.test(e.id) || typeof e.quien !== 'string' || !e.r || !(e.fin > e.ini)) throw 0; ok.push({ id: e.id, quien: e.quien.slice(0, 30), ini: +e.ini, fin: +e.fin, demo: +e.demo || 0, r: limpia(e.r) }); } catch { malos.push(m[0].slice(0, 18)); } } return { ok, malos }; };
  /** Solo entran respuestas que existen en el cuestionario. */
  const limpia = (r) => Object.fromEntries(todas.flatMap((q) => { const v = r[q.id], n = q.escala ? 6 : E.ops(q)?.length, va = (x) => Number.isInteger(x) && x >= (q.escala ? 1 : 0) && x < n; if (q.texto || q.contacto) return typeof v === 'string' && v.trim() ? [[q.id, v.trim().slice(0, 600)]] : []; if (q.varias) return Array.isArray(v) ? [[q.id, [...new Set(v.filter(va))]]] : []; return va(v) ? [[q.id, v]] : []; }));
}
