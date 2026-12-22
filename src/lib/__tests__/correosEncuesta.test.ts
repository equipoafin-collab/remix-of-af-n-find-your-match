import { describe, expect, it } from "vitest";
import {
  correoLunes, correoMiResultado, correoPista, correoResultado, correosQueTocan, ENTREGA_CONFIGURADA, enlaceBaja, enlaceBajaResultados, masVotadas, pct, SIN_RESPUESTAS, titularGanador,
  type ResultadoEncuesta, type ResultadoGrupo,
} from "../correosEncuesta";

const grupo = (extra: Partial<ResultadoGrupo> = {}): ResultadoGrupo => ({ suficientes: true, porcentajes: [50, 30, 20], mas_votadas: [1], creen_del_otro: [75, 25, 0], aciertos_pct: 25, ...extra });
const vacio: ResultadoGrupo = { suficientes: false, porcentajes: null, mas_votadas: null, creen_del_otro: null, aciertos_pct: null };
const resultado = (ganador: ResultadoEncuesta["ganador"], chicas = grupo(), chicos = grupo({ mas_votadas: [2], aciertos_pct: 50 })): ResultadoEncuesta => ({ minimo: 30, chicas, chicos, ganador });
const datos = { nombre: "Marta Ruiz", pregunta: "¿Se paga a medias en la primera cita?", opciones: ["Sí", "Paga quien invita", "Por turnos"], bajaToken: "3f2b1c4d-aaaa-4bbb-8ccc-1234567890ab" };

describe("resultado de la semana", () => {
  it("gana el grupo con más aciertos, y si empatan es empate", () => {
    expect(titularGanador(resultado("chicas"))).toBe("Esta semana ganan ellas");
    expect(titularGanador(resultado("chicos"))).toBe("Esta semana ganan ellos");
    expect(titularGanador(resultado("empate"))).toContain("Empate");
  });
  it("sin suficientes respuestas no se declara ganador", () => {
    expect(titularGanador(resultado(null, grupo({ aciertos_pct: null }), vacio))).toBe(SIN_RESPUESTAS);
    expect(titularGanador(null)).toBe(SIN_RESPUESTAS);
    expect(masVotadas(vacio, datos.opciones)).toBeNull();
  });
  it("si la opción más votada empata, se nombran todas las empatadas", () => {
    expect(masVotadas(grupo({ mas_votadas: [1, 2] }), datos.opciones)).toBe("«Sí» y «Paga quien invita» (empate)");
    expect(masVotadas(grupo(), datos.opciones)).toBe("«Sí»");
  });
  it("los porcentajes se escriben en español", () => {
    expect(pct(62)).toBe("62 %");
    expect(pct(66.7)).toBe("66,7 %");
  });
});

describe("correos de la encuesta", () => {
  const abre = "2027-02-22T08:00:00Z"; // lunes 09:00 en Madrid
  const cierra = "2027-02-28T19:00:00Z"; // domingo 20:00 en Madrid
  const semana = { abre_at: abre, cierra_at: cierra };

  it("están desactivados hasta que haya un dominio de envío", () => {
    expect(ENTREGA_CONFIGURADA).toBe(false);
  });
  it("el aviso toca desde el lunes a las 09:00 y la pista desde el miércoles a las 10:00, solo si está aprobada", () => {
    expect(correosQueTocan(new Date("2027-02-22T07:59:00Z"), semana, true)).toEqual([]);
    expect(correosQueTocan(new Date(abre), semana, true)).toEqual(["lunes"]);
    expect(correosQueTocan(new Date("2027-02-24T08:59:00Z"), semana, true)).toEqual(["lunes"]);
    expect(correosQueTocan(new Date("2027-02-24T09:00:00Z"), semana, true)).toEqual(["lunes", "pista"]);
    expect(correosQueTocan(new Date("2027-02-24T09:00:00Z"), semana, false)).toEqual(["lunes"]);
  });
  it("el resultado toca al cierre del domingo a las 20:00, no antes", () => {
    expect(correosQueTocan(new Date("2027-02-28T18:59:00Z"), semana, true)).toEqual(["lunes", "pista"]);
    expect(correosQueTocan(new Date(cierra), semana, true)).toEqual(["resultado"]);
    expect(correosQueTocan(new Date("2027-03-02T19:00:00Z"), semana, true)).toEqual([]);
  });
  it("cada correo lleva su botón, el nombre de la persona y la baja en un clic", () => {
    const lunes = correoLunes(datos);
    const pista = correoPista({ ...datos, pista: "Ellas van más finas esta semana" });
    const final = correoResultado({ ...datos, resultado: resultado("chicas") });
    for (const correo of [lunes, pista, final]) {
      expect(correo.html).toContain("Hola, Marta:");
      expect(correo.html).toContain(enlaceBaja(datos.bajaToken));
      expect(correo.texto).toContain(enlaceBaja(datos.bajaToken));
      expect(correo.html).toContain("https://afinafin.lovable.app/encuesta");
    }
    expect(lunes.html).toContain(">Votar</a>");
    expect(pista.html).toContain(">Votar</a>");
    expect(pista.html).toContain("Ellas van más finas esta semana");
    expect(final.html).toContain(">Ver resultado</a>");
    expect(final.asunto).toBe("Ellas contra ellos: esta semana ganan ellas");
  });
  it("el correo del resultado no enseña nada de un grupo con pocas respuestas", () => {
    const correo = correoResultado({ ...datos, resultado: resultado(null, grupo({ aciertos_pct: null }), vacio) });
    expect(correo.html).toContain(SIN_RESPUESTAS);
    expect(correo.html).toContain("De ellos: aún no hay suficientes respuestas.");
    expect(correo.html).not.toMatch(/Acertaron/);
    expect(correo.html).not.toMatch(/\d+(,\d)? %/);
  });
  it("el texto que escribe el equipo no puede romper el correo", () => {
    expect(correoPista({ ...datos, pista: "<b>Ojo</b> & cuidado" }).html).toContain("&lt;b&gt;Ojo&lt;/b&gt; &amp; cuidado");
  });
});

describe("correo de resultado de «Lee la mente» para quien jugó", () => {
  const r = resultado("chicas", grupo({ porcentajes: [30, 60, 10], mas_votadas: [2] }), grupo({ porcentajes: [63, 25, 12], mas_votadas: [1] }));
  const chica = { genero: "chica", respuesta: 2, prediccion_chicos: 1, prediccion_chicas: null, acierto_chicos: true };

  it("lleva la pregunta, su respuesta, su predicción, el acierto, los porcentajes de cada grupo y el botón para seguir jugando", () => {
    const c = correoMiResultado({ ...datos, nombre: null, resultado: r, voto: chica });
    expect(c.asunto).toBe("Lee la mente: ¡has acertado!");
    for (const cuerpo of [c.html, c.texto]) {
      expect(cuerpo).toContain(datos.pregunta);
      expect(cuerpo).toContain("Tú respondiste «Paga quien invita».");
      expect(cuerpo).toContain("Creíste que ellos dirían «Sí».");
      expect(cuerpo).toContain("Lo más votado por ellos fue «Sí»: ¡has acertado!");
      expect(cuerpo).toContain("https://afinafin.lovable.app/encuesta");
    }
    expect(c.html).toContain("Paga quien invita: <strong>60 %</strong>");
    expect(c.html).toContain("Sí: <strong>63 %</strong>");
    expect(c.texto).toContain("Ellas: Sí 30 % · Paga quien invita 60 % · Por turnos 10 %");
    expect(c.texto).toContain("Ellos: Sí 63 % · Paga quien invita 25 % · Por turnos 12 %");
    expect(c.html).toContain(">Jugar la siguiente pregunta</a>");
  });
  it("dice cuándo no se acierta, y un chico ve su predicción sobre ellas", () => {
    const c = correoMiResultado({ ...datos, resultado: r, voto: { genero: "chico", respuesta: 1, prediccion_chicos: null, prediccion_chicas: 3, acierto_chicas: false } });
    expect(c.asunto).toBe("Lee la mente: esta vez no has acertado");
    expect(c.texto).toContain("Creíste que ellas dirían «Por turnos». Lo más votado por ellas fue «Paga quien invita»: esta vez no has acertado.");
    expect(c.texto).toContain("Hola, Marta:");
  });
  it("no menciona el test ni lleva publicidad, y su baja es solo la de los resultados", () => {
    const c = correoMiResultado({ ...datos, resultado: r, voto: chica });
    expect(`${c.html}${c.texto}`).not.toMatch(/DISC|test|precio|plan|novedades/i);
    expect(c.texto).toContain(enlaceBajaResultados(datos.bajaToken));
    expect(c.html).toContain(`/baja?t=${datos.bajaToken}&amp;de=resultados`);
    expect(enlaceBajaResultados(datos.bajaToken)).not.toBe(enlaceBaja(datos.bajaToken));
  });
  it("con un grupo por debajo del mínimo no enseña sus cifras ni dice si se acertó", () => {
    const c = correoMiResultado({ ...datos, resultado: resultado(null, grupo({ porcentajes: [30, 60, 10], aciertos_pct: null }), vacio), voto: { ...chica, acierto_chicos: null } });
    expect(c.asunto).toBe("Lee la mente: ya está el resultado de tu pregunta");
    expect(c.texto).toContain("Aún no hay suficientes respuestas de ellos para saber si has acertado.");
    expect(c.texto).toContain(`Ellos: ${SIN_RESPUESTAS}`);
    expect(c.texto).toContain("Ellas: Sí 30 %");
    expect(c.html).not.toContain("63 %");
  });
  it("los correos semanales conservan su pie y su baja", () => {
    const c = correoLunes(datos);
    expect(c.html).toContain("Recibes este correo porque aceptaste recibir las encuestas semanales");
    expect(c.html).toContain(">Darme de baja</a>");
  });
});

describe("reto semanal de tres preguntas", () => {
  it("cuenta cuántas ha acertado de tres y lo dice en un solo correo con las tres preguntas", async () => {
    const { correoMiReto, aciertosDelReto } = await import("@/lib/correosEncuesta");
    const g = (mas: number[]) => ({ suficientes: true, porcentajes: [50, 30, 20], creen_del_otro: [40, 40, 20], mas_votadas: mas, aciertos_pct: 40 });
    const r = { ganador: null, chicas: g([1]), chicos: g([1]) } as never;
    const voto = (acierto: boolean) => ({ genero: "chica", respuesta: 2, prediccion_chicos: acierto ? 1 : 3, prediccion_chicas: null, acierto_chicos: acierto });
    const preguntas = [
      { pregunta: "Uno", opciones: ["a", "b", "c"], resultado: r, voto: voto(true) },
      { pregunta: "Dos", opciones: ["a", "b", "c"], resultado: r, voto: voto(false) },
      { pregunta: "Tres", opciones: ["a", "b", "c"], resultado: r, voto: voto(true) },
    ];
    expect(aciertosDelReto(preguntas)).toEqual({ aciertos: 2, sabidas: 3, total: 3 });
    const c = correoMiReto({ nombre: null, bajaToken: "t", preguntas });
    expect(c.asunto).toContain("has acertado 2 de 3");
    for (const q of ["Pregunta 1 de 3: Uno", "Pregunta 2 de 3: Dos", "Pregunta 3 de 3: Tres"]) expect(c.texto).toContain(q);
    expect(c.html).not.toMatch(/DISC/);
  });
});
