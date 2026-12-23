(() => {
  const { MAPA, CANCIONES, LUGARES, GENEROS, RITMOS } = window;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const movil = () => innerWidth <= 760;
  // Filtro de idioma de una canción: "es", "pt", "int" (mezcla lenguas de fuera, como inglés o francés)
  // "" (instrumental, solo sale en "Todos") o "nat" (lenguas nativas y criollas de América, las únicas con borde de cuentas).
  const DE_FUERA = /inglés|francés|catalán|italiano|alemán|chino|tuvano|japonés|coreano|árabe/i;
  const grupoDe = idioma => !idioma ? "es" : idioma === "Instrumental" ? "" : DE_FUERA.test(idioma) ? "int" : /portugués/i.test(idioma) ? "pt" : "nat";
  const canciones = CANCIONES.map(([titulo, artista, lugar, genero, videos, anio, idioma], i) =>
    ({ i, titulo, artista, lugar, genero: RITMOS[genero] ? "folclor" : genero, ritmo: RITMOS[genero], videos, anio, idioma, grupo: grupoDe(idioma) }));
  const enLengua = c => c.grupo ? `en ${c.idioma.toLowerCase()}` : "instrumental";
  const paises = topojson.feature(MAPA, MAPA.objects.p).features;
  const mundo = topojson.feature(window.MUNDO, window.MUNDO.objects.p).features;
  const espana = paises.find(p => p.properties.t === "e");
  const canarias = paises.find(p => p.properties.t === "k");

  const svg = d3.select("#mapa");
  const gMapa = svg.append("g");
  const gGuias = svg.append("g");
  const gPuntos = svg.append("g");
  const gTextos = svg.append("g");
  const defs = svg.append("defs");
  defs.append("clipPath").attr("id", "disco").attr("clipPathUnits", "objectBoundingBox")
    .append("circle").attr("cx", .5).attr("cy", .5).attr("r", .5);

  let filtro = null, T = d3.zoomIdentity, cache = new Map(), ancho, alto;
  const ANIOS = d3.extent(canciones, c => c.anio);
  let rango = [...ANIOS];
  const todosLosAnios = () => rango[0] === ANIOS[0] && rango[1] === ANIOS[1];
  const enRango = c => todosLosAnios() || c.anio >= rango[0] && c.anio <= rango[1];
  let idioma = "";                           // "" (todos) o el grupo de lenguas elegido
  const enIdioma = c => !idioma || c.grupo === idioma;
  const visibles = () => canciones.filter(c => (!filtro || c.genero === filtro) && enRango(c) && enIdioma(c));

  // ---------- Geografía ----------
  function dibujarMapa() {
    ancho = innerWidth; alto = innerHeight;
    const caja = movil() ? [[30, document.getElementById("panel").offsetHeight + 32], [ancho - 16, alto - 40]] : [[340, 24], [ancho - 40, alto - 24]];
    const proy = d3.geoAzimuthalEqualArea().rotate([72, 10]).fitExtent(caja, {
      type: "MultiPoint", coordinates: [[-117, 32.7], [-70, -55.5], [-34.8, -8], [-28, 18], [-56, 34]]
    });
    const s = proy.scale();
    const pEsp = proy([-39, 18]), pBx = proy([-57, 30.5]);
    const proyEsp = d3.geoAzimuthalEqualArea().rotate([3.2, -39.9]).scale(s * 1.75).translate(pEsp);
    const proyCan = d3.geoAzimuthalEqualArea().rotate([15.7, -28.3]).scale(s * 1.75).translate(proyEsp([-10.2, 34.9]));
    // Mapita del mundo, en el Pacífico, para artistas de otros países
    const am = movil() ? ancho * .4 : s * .47, xm = proy([-117, 32.7])[0] + am / 2 - (movil() ? 10 : 0), ym = proy([-90, movil() ? -40 : -34])[1];
    const proyMun = d3.geoEqualEarth().rotate([-11, 0]).precision(.05).fitWidth(am, { type: "Sphere" });
    const cm = proyMun.translate(), alM = d3.geoPath(proyMun).bounds({ type: "Sphere" })[1][1];
    proyMun.translate([cm[0] + xm - am / 2, cm[1] + ym - alM / 2]);
    const u = s / 600;                       // unidad para los adornos
    for (const l of Object.values(LUGARES))
      l.p = l.isla === "espana" ? proyEsp([l.lon, l.lat]) : l.isla === "canarias" ? proyCan([l.lon, l.lat]) : l.isla === "bronx" ? pBx : l.isla === "mundo" ? proyMun([l.lon, l.lat]) : proy([l.lon, l.lat]);

    gMapa.selectAll("*").remove();
    const camino = d3.geoPath(proy), caminoEsp = d3.geoPath(proyEsp);
    gMapa.append("g").selectAll("path").data(paises.filter(p => p !== espana && p !== canarias)).join("path")
      .attr("class", d => d.properties.t === "l" ? "pais" : "vecino").attr("d", camino);

    // España, dibujada aparte al lado del Caribe
    const b = caminoEsp.bounds(espana), ge = gMapa.append("g");
    olas(ge, [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2], (b[1][0] - b[0][0]) / 2 + 16 * u, u);
    ge.append("path").attr("class", "playa").attr("d", caminoEsp(espana)).attr("stroke-width", 13 * u);
    ge.append("path").attr("class", "pais").attr("d", caminoEsp(espana));
    const caminoCan = d3.geoPath(proyCan)(canarias);
    ge.append("path").attr("class", "playa").attr("d", caminoCan).attr("stroke-width", 7 * u);
    ge.append("path").attr("class", "pais").attr("d", caminoCan);
    palmera(ge, proyEsp([-7.6, 40.6]), u * 1.15, -1);
    palmera(ge, proyEsp([-0.6, 38.2]), u * .95, 1);

    const gm = gMapa.append("g"), caminoMun = d3.geoPath(proyMun);
    const conCancion = new Set(canciones.map(c => LUGARES[c.lugar].iso).filter(Boolean));
    gm.append("path").attr("class", "globo").attr("d", caminoMun({ type: "Sphere" }));
    gm.selectAll(null).data(mundo).join("path")
      .attr("class", d => conCancion.has(d.properties.iso) ? "pais" : "lejano").attr("d", caminoMun);

    // El Bronx, dibujado aparte
    const gb = gMapa.append("g"), R = 24 * u;
    olas(gb, pBx, R + 12 * u, u);
    gb.append("ellipse").attr("class", "playa").attr("cx", pBx[0]).attr("cy", pBx[1]).attr("rx", R * 1.5).attr("ry", R);
    gb.append("ellipse").attr("class", "pais").attr("cx", pBx[0]).attr("cy", pBx[1]).attr("rx", R * 1.25).attr("ry", R * .74);
    gb.append("path").attr("class", "adorno").attr("fill", "#17282a")
      .attr("transform", `translate(${pBx[0] - R * .5},${pBx[1] - R * .45}) scale(${u})`)
      .attr("d", "M0 0v-12h6v-7h5v-5h1v5h4v9h6v-5h5V0z");

    cache.clear();
    zoom.extent([[0, 0], [ancho, alto]]).translateExtent([[-ancho * .3, -alto * .3], [ancho * 1.3, alto * 1.3]]);
  }

  function olas(g, [x, y], r, u) {
    g.selectAll(null).data([[-1, -.45], [1, -.1], [-.8, .75], [.75, .8]]).join("path")
      .attr("class", "ola adorno").attr("stroke-width", 1.6 * u)
      .attr("transform", d => `translate(${x + d[0] * r - 9 * u},${y + d[1] * r * .8}) scale(${u})`)
      .attr("d", "M0 0q4.5-5 9 0t9 0").style("stroke-width", 1.8);
  }
  function palmera(g, [x, y], u, lado) {
    const p = g.append("g").attr("class", "adorno").attr("transform", `translate(${x},${y}) scale(${u * lado},${u})`);
    p.append("path").attr("d", "M0 0C1-8 3-14 7-20").attr("fill", "none").attr("stroke", "#8a5a34").attr("stroke-width", 2.6).attr("stroke-linecap", "round");
    p.append("path").attr("fill", "#2b9348")
      .attr("d", "M7-20C2-27-5-26-8-19-3-22 2-22 7-20ZM7-20C10-28 18-28 21-21 16-23 11-22 7-20ZM7-20C1-21-4-16-4-10-1-15 3-18 7-20ZM7-20C13-20 17-16 17-10 14-15 11-18 7-20ZM7-20C5-27 8-32 13-33 10-29 9-25 7-20Z");
  }

  // ---------- Reparto de los puntos ----------
  // Cada canción es un círculo que se queda lo más cerca posible de su ciudad sin
  // tapar a otras. Se calcula por niveles de zoom y se interpola entre ellos.
  const PASO = .25, ZMAX = 100;
  const radio = k => (movil() ? 7 : 9) + 17 * Math.min(1, Math.max(0, Math.log2(k) / 3.2));
  function nivel(n) {
    if (cache.has(n)) return cache.get(n);
    const k = 2 ** (n * PASO), r = radio(k), porLugar = {};
    const nodos = visibles().map(c => {
      const [ax, ay] = LUGARES[c.lugar].p, j = porLugar[c.lugar] = (porLugar[c.lugar] ?? -1) + 1;
      const a = j * 2.4, d = r * 1.1 * Math.sqrt(j);
      return { c, ax: ax * k, ay: ay * k, x: ax * k + d * Math.cos(a), y: ay * k + d * Math.sin(a) };
    });
    d3.forceSimulation(nodos).stop()
      .force("x", d3.forceX(d => d.ax).strength(.12)).force("y", d3.forceY(d => d.ay).strength(.12))
      .force("c", d3.forceCollide(r + 1.6).iterations(3)).tick(140);
    const pos = new Map(nodos.map(d => [d.c.i, [d.x - d.ax, d.y - d.ay]]));
    cache.set(n, pos);
    return pos;
  }
  function posicion(c, k) {
    const f = Math.max(0, Math.log2(k) / PASO), a = Math.floor(f), t = f - a;
    const p = nivel(a).get(c.i), q = t ? nivel(a + 1).get(c.i) : p, [x, y] = T.apply(LUGARES[c.lugar].p);
    return [x + p[0] * (1 - t) + q[0] * t, y + p[1] * (1 - t) + q[1] * t, x, y];
  }

  // ---------- Pintado ----------
  let puntos, guias;
  function crearPuntos() {
    const v = visibles();
    guias = gGuias.selectAll("line").data(v, c => c.i).join("line").attr("class", "guia");
    puntos = gPuntos.selectAll("g.punto").data(v, c => c.i).join(en => {
      const g = en.append("g").attr("class", "punto").attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", c => `${c.titulo}, ${c.artista}, ${LUGARES[c.lugar].ciudad}${c.idioma ? `, ${enLengua(c)}` : ""}`);
      g.append("circle").attr("class", "aro").attr("fill", c => GENEROS[c.genero].color);
      g.filter(c => c.grupo === "nat").append("circle").attr("class", "cuentas");
      g.filter(c => GENEROS[c.genero].centro).append("circle").attr("class", "centro").attr("fill", "#fff").attr("pointer-events", "none");
      g.on("pointerenter", (e, c) => { if (e.pointerType === "mouse") previsualizar(c); })
        .on("pointerleave", (e) => { if (e.pointerType === "mouse") soltar(); })
        .on("click", (e, c) => fijar(c))
        .on("keydown", (e, c) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fijar(c); } });
      return g;
    });
  }
  function pintar() {
    const k = T.k, r = radio(k), foto = r > 15, ri = r - 3;
    gMapa.attr("transform", T);
    const sitios = new Map(), cajas = [];
    puntos.each(function (c) {
      const [x, y, ax, ay] = c.xy = posicion(c, k);
      const g = d3.select(this).attr("transform", `translate(${x},${y})`);
      g.select(".aro").attr("r", r);
      if (c.grupo === "nat") {                        // borde de cuentas, siempre un número entero de ellas
        const R = r + 1, n = Math.round(2 * Math.PI * R / 5.2);
        g.select(".cuentas").attr("r", R).attr("pathLength", n).attr("stroke-dasharray", "0 1");
      }
      g.select(".centro").attr("r", foto ? 0 : r * .36);
      const cerca = x > -40 && y > -40 && x < ancho + 40 && y < alto + 40;
      if (foto && cerca) {
        let im = g.select("image");
        if (im.empty()) im = g.append("g").attr("clip-path", "url(#disco)").attr("pointer-events", "none")
          .append("image").attr("href", `https://i.ytimg.com/vi/${c.videos[0]}/mqdefault.jpg`)
          .attr("preserveAspectRatio", "xMidYMid slice");
        im.attr("x", -ri).attr("y", -ri).attr("width", ri * 2).attr("height", ri * 2);
      } else if (!foto) g.select("g").remove();
      cajas.push([x - r, y - r, x + r, y + r]);
      const s = sitios.get(c.lugar) || sitios.set(c.lugar, { n: 0, y: -1e9, x: 0, t: c.lugar === "bronx" ? "" : LUGARES[c.lugar].ciudad }).get(c.lugar);
      s.n++; s.x += x; s.y = Math.max(s.y, y + r);
    });
    guias.attr("x1", c => c.xy[2]).attr("y1", c => c.xy[3]).attr("x2", c => c.xy[0]).attr("y2", c => c.xy[1]);

    // Nombres: solo los que caben sin tapar puntos ni otros nombres
    const nombres = [], choca = b => cajas.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    for (const s of [...sitios.values()].sort((a, b) => b.n - a.n)) {
      if (!s.t) continue;              // El Bronx va sin rótulo; su nombre sale en la tarjeta
      const x = s.x / s.n, y = s.y + 15, w = s.t.length * 3.6 + 3, b = [x - w, y - 11, x + w, y + 3];
      if (!choca(b)) { cajas.push(b); nombres.push({ x, y, t: s.t }); }
    }
    gTextos.selectAll("text.ciudad").data(nombres, d => d.t).join("text").attr("class", "ciudad")
      .attr("x", d => d.x).attr("y", d => d.y).text(d => d.t);
    if (actual && !tarjeta.hidden) ubicar(actual);
  }

  // Los puntos se apartan de su ciudad para no taparse. Al acercarse hay que seguir
  // al punto que está bajo el cursor o los dedos, no a la coordenada, o se saldría de la vista.
  let guiado = null;
  const cercano = ([x, y], max) => {
    let mejor = null, dm = max;
    puntos.each(c => { const d = Math.hypot(c.xy[0] - x, c.xy[1] - y); if (d < dm) { dm = d; mejor = c; } });
    return mejor;
  };
  const seguir = (c, x, y) => {
    const p = posicion(c, T.k);
    T = new d3.ZoomTransform(T.k, T.x + x - p[0], T.y + y - p[1]);
  };
  const centro = e => { const p = d3.pointers(e, svg.node()); return [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; };
  const zoom = d3.zoom().scaleExtent([1, ZMAX]).on("zoom", e => {
    T = e.transform;
    const s = e.sourceEvent;
    if (s?.touches?.length === 2) {
      const m = centro(s);
      if (!guiado) { const c = cercano(m, 70); guiado = { c, dx: c && c.xy[0] - m[0], dy: c && c.xy[1] - m[1] }; }
      if (guiado.c) seguir(guiado.c, m[0] + guiado.dx, m[1] + guiado.dy);
    }
    pintar();
  }).on("end", () => { if (guiado) { guiado = null; svg.property("__zoom", T.k <= 1.01 ? T = d3.zoomIdentity : T); pintar(); } });
  svg.call(zoom).on("dblclick.zoom", null).on("wheel.zoom", e => {
    e.preventDefault();
    const [x, y] = d3.pointer(e, svg.node()), c = cercano([x, y], 45);
    const k = Math.max(1, Math.min(ZMAX, T.k * 2 ** (-e.deltaY * (e.deltaMode === 1 ? .05 : e.deltaMode ? 1 : .002) * (e.ctrlKey ? 10 : 1))));
    if (k === T.k) return;
    const [mx, my] = T.invert([x, y]), cx = c && c.xy[0], cy = c && c.xy[1];
    T = new d3.ZoomTransform(k, x - mx * k, y - my * k);
    if (c) seguir(c, cx, cy);
    // Al alejarse del todo, el mapa vuelve a su encuadre inicial
    if (k < 2 && e.deltaY > 0) T = new d3.ZoomTransform(k, T.x * (k - 1), T.y * (k - 1));
    svg.call(zoom.transform, T);
  });
  document.querySelectorAll("#zoom button").forEach(b => b.onclick = () => {
    const t = svg.transition().duration(quieto ? 0 : 450), z = +b.dataset.z;
    z ? t.call(zoom.scaleBy, z) : t.call(zoom.transform, d3.zoomIdentity);
  });

  // ---------- Filtros ----------
  const filtros = document.getElementById("filtros");
  const opciones = [[null, { nombre: "Todos", color: "#fff3d9" }], ...Object.entries(GENEROS)];
  const fondo = g => g.centro ? `radial-gradient(circle, #fff 34%, ${g.color} 40%)` : g.color;
  const proximos = document.getElementById("proximos");
  for (const [id, g] of opciones) {
    const n = id ? canciones.filter(c => c.genero === id).length : canciones.length;
    if (!n) {
      const s = document.createElement("span");
      s.innerHTML = `<i style="background:${fondo(g)}"></i>${g.nombre}`;
      proximos.append(s);
      continue;
    }
    const b = document.createElement("button");
    b.innerHTML = `<i style="background:${fondo(g)}"></i>${g.nombre} <small>${n}</small>`;
    b.onclick = () => { filtro = filtro === id ? null : id; cerrar(); filtrar(); };
    b.dataset.id = id ?? "";
    filtros.append(b);
  }
  document.getElementById("pendientes").hidden = !proximos.children.length;
  function filtrar() {
    cache.clear(); crearPuntos(); pintar();
    const v = visibles(), a = new Set(v.map(c => c.lugar)).size;
    document.getElementById("cuenta").textContent = v.length ?
      `${v.length} ${v.length === 1 ? "canción" : "canciones"} de ${a} ${a === 1 ? "lugar" : "lugares"}` :
      "Ninguna canción con estos filtros";
    for (const b of filtros.children) {
      const id = b.dataset.id, n = canciones.filter(c => (!id || c.genero === id) && enRango(c) && enIdioma(c)).length;
      b.setAttribute("aria-pressed", id === (filtro ?? ""));
      b.classList.toggle("vacio", !n);
      b.querySelector("small").textContent = n;
    }
  }

  const idiomas = document.querySelectorAll("#idiomas button");
  const marcarIdioma = () => idiomas.forEach(b => b.setAttribute("aria-pressed", b.dataset.idioma === idioma));
  idiomas.forEach(b => b.onclick = () => { idioma = b.dataset.idioma; marcarIdioma(); cerrar(); filtrar(); });
  marcarIdioma();

  // Rango de años: dos controles sobre la misma barra
  const desde = document.getElementById("desde"), hasta = document.getElementById("hasta");
  const barra = document.getElementById("barra"), reinicio = document.getElementById("reinicio");
  function pintarRango() {
    const [a, b] = rango, pct = x => (x - ANIOS[0]) / (ANIOS[1] - ANIOS[0]);
    desde.value = a; hasta.value = b;
    barra.style.setProperty("--a", pct(a)); barra.style.setProperty("--b", pct(b));
    desde.style.zIndex = pct(a) > .5 ? 2 : 1;      // si se juntan a la derecha, que se pueda volver
    document.getElementById("rango").textContent = a === b ? a : `${a} a ${b}`;
    reinicio.hidden = todosLosAnios();
  }
  let cuadro;
  function cambiarRango(r) {
    rango = r; pintarRango();
    cancelAnimationFrame(cuadro);
    cuadro = requestAnimationFrame(() => { cerrar(); filtrar(); });
  }
  for (const e of [desde, hasta]) { e.min = ANIOS[0]; e.max = ANIOS[1]; }
  desde.oninput = () => cambiarRango([Math.min(+desde.value, rango[1]), rango[1]]);
  hasta.oninput = () => cambiarRango([rango[0], Math.max(+hasta.value, rango[0])]);
  reinicio.onclick = () => { cambiarRango([...ANIOS]); desde.focus(); };
  pintarRango();

  // ---------- Preview del video ----------
  const tarjeta = document.getElementById("tarjeta"), video = document.getElementById("video");
  let actual = null, fijo = false, espera, origen = null;
  function reproducir(id, sonido) {
    video.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0` +
      (sonido ? "" : "&mute=1&controls=0");
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.allowFullscreen = true;
    f.title = "Video de YouTube";
    video.replaceChildren(f);
    ponerEnlaces(actual, id);
  }
  // Enlace directo si está en datos/enlaces.js; si no, la búsqueda de esa plataforma.
  function ponerEnlaces(c, id) {
    const e = window.ENLACES?.[c.videos[0]] ?? {};
    const q = encodeURIComponent(`${c.titulo.replace(/\(.*?\)/g, "").trim()} ${c.artista}`);
    const sitios = [
      ["YouTube", `https://www.youtube.com/watch?v=${id}`],
      ["YouTube Music", `https://music.youtube.com/watch?v=${id}`],
      ["Spotify", e.spotify ? `https://open.spotify.com/track/${e.spotify}` : `https://open.spotify.com/search/${q}`],
      ["Apple Music", e.apple ? `https://music.apple.com/co/album/${e.apple}` : `https://music.apple.com/co/search?term=${q}`],
      ["Deezer", e.deezer ? `https://www.deezer.com/track/${e.deezer}` : `https://www.deezer.com/search/${q}`]
    ];
    document.getElementById("enlaces").replaceChildren(...sitios.map(([nombre, url]) => {
      const a = document.createElement("a");
      a.textContent = nombre; a.href = url; a.target = "_blank"; a.rel = "noopener";
      return a;
    }));
  }
  function mostrar(c) {
    const l = LUGARES[c.lugar];
    actual = c;
    tarjeta.querySelector("h2").textContent = c.titulo;
    document.getElementById("artista").textContent = c.artista;
    document.getElementById("lugar").textContent = `${l.ciudad}, ${l.pais} · ${GENEROS[c.genero].nombre}${c.ritmo ? ` · ${c.ritmo}` : ""}${c.anio ? ` · ${c.anio}` : ""}${c.idioma ? ` · ${enLengua(c).replace(/^./, l => l.toUpperCase())}` : ""}`;
    const v = document.getElementById("versiones");
    v.replaceChildren(...(c.videos.length > 1 ? c.videos : []).map((id, n) => {
      const b = document.createElement("button");
      b.textContent = `Versión ${n + 1}`;
      b.setAttribute("aria-pressed", n === 0);
      b.onclick = () => { reproducir(id, true); for (const o of v.children) o.setAttribute("aria-pressed", o === b); };
      return b;
    }));
    video.replaceChildren();
    video.style.backgroundImage = `url(https://i.ytimg.com/vi/${c.videos[0]}/hqdefault.jpg)`;
    tarjeta.classList.toggle("previa", !fijo);
    tarjeta.hidden = false;
    puntos.classed("activo", d => d === c);
    ubicar(c);
  }
  function ubicar(c) {
    if (movil() || !c.xy) return;
    const w = tarjeta.offsetWidth, h = tarjeta.offsetHeight, m = radio(T.k) + 14;
    let x = c.xy[0] + m;
    if (x + w > ancho - 12) x = c.xy[0] - m - w;
    tarjeta.style.left = Math.max(12, Math.min(ancho - w - 12, x)) + "px";
    tarjeta.style.top = Math.max(12, Math.min(alto - h - 12, c.xy[1] - h / 2)) + "px";
  }
  function previsualizar(c) {
    if (fijo) return;
    clearTimeout(espera);
    espera = setTimeout(() => {
      mostrar(c);
      espera = setTimeout(() => reproducir(c.videos[0], false), 250);
    }, 120);
  }
  function soltar() { if (!fijo) cerrar(); }
  function fijar(c) {
    clearTimeout(espera);
    fijo = true; origen = document.activeElement;
    mostrar(c); reproducir(c.videos[0], true);
    document.getElementById("cerrar").focus({ preventScroll: true });
  }
  function cerrar() {
    clearTimeout(espera);
    const volver = fijo && origen;
    fijo = false; actual = null; origen = null;
    tarjeta.hidden = true; video.replaceChildren();
    puntos?.classed("activo", false);
    if (volver && volver.isConnected) volver.focus({ preventScroll: true });
  }
  document.getElementById("cerrar").onclick = cerrar;
  addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); });
  svg.on("click.cerrar", e => { if (e.target === svg.node() || e.target.closest("g") && !e.target.closest(".punto")) cerrar(); });

  let rt, prevW;
  function iniciar() { prevW = innerWidth; dibujarMapa(); filtrar(); }
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (innerWidth !== prevW || !movil()) { iniciar(); svg.call(zoom.transform, T); } }, 150);
  });
  iniciar();
})();
