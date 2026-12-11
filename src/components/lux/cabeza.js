import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * La cabeza de Lux, a contraluz.
 *
 * Una cabeza redonda de porcelana blanca con un visor de vidrio negro curvo; los
 * ojos y la boca son luz dentro del visor. Detras hay un sol: la cabeza lo tapa,
 * el borde se enciende (luz de contorno) y la sombra cae hacia adelante, como en
 * una foto a contraluz. La antena termina en una esfera roja (el mismo rojo de
 * los pines del mapa), que brilla cuando Lux habla.
 *
 * `crearCabeza(contenedor, { voz, reducido, escala })` dibuja en un canvas
 * dentro de `contenedor` y devuelve `destruir()`. `voz()` da el volumen de la
 * voz de Lux de 0 a 1 (la boca y la antena lo siguen). `estado()` dice que hace:
 * 'reposo', 'escuchando' (un aro de luz late alrededor y los ojos se abren),
 * 'pensando' (los ojos se vuelven tres puntos que se encienden en fila) o
 * 'hablando'.
 *
 * El encuadre sale del tamano del contenedor: en la burbuja (chica) la cabeza
 * va de cerca; en el panel se ve entera, con el sol y la sombra.
 *
 * Con `reducido` (prefers-reduced-motion) no flota, no gira ni parpadea: solo
 * la boca. Si el navegador no tiene WebGL, devuelve null y queda sin cabeza.
 */

const ROJO = 0xd9102b;
const PORCELANA = 0xeeeeec;
const FORMA = new THREE.Vector3(1.08, 1, 1); // un poco mas ancha que alta, como la de antes

// Punto de la superficie de la cabeza a una longitud/latitud (radianes) y radio.
const punto = (lon, lat, r = 1, v = new THREE.Vector3()) =>
  v.set(Math.sin(lon) * Math.cos(lat) * r * FORMA.x, Math.sin(lat) * r * FORMA.y, Math.cos(lon) * Math.cos(lat) * r * FORMA.z);

// Parche curvo sobre la cabeza con forma de rectangulo redondeado (el visor).
function parche({ ancho, alto, radio, lat0 = 0, r }) {
  const g = new THREE.PlaneGeometry(ancho * 2, alto * 2, 72, 44);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const ix = ancho - radio;
  const iy = alto - radio;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    // Las esquinas se redondean llevando los puntos de afuera al borde.
    const dx = Math.abs(x) - ix;
    const dy = Math.abs(y) - iy;
    if (dx > 0 && dy > 0) {
      const d = Math.hypot(dx, dy);
      if (d > radio) {
        x = Math.sign(x) * (ix + (dx / d) * radio);
        y = Math.sign(y) * (iy + (dy / d) * radio);
      }
    }
    punto(x, y + lat0, r, v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Textura de brillo suave (para los halos de luz).
function textura() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.08)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearCabeza(contenedor, { voz = () => 0, estado = () => 'reposo', reducido = false, escala = 1 } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  contenedor.appendChild(renderer.domElement);

  const escena = new THREE.Scene();
  // Reflejos de un estudio blanco: la porcelana y el vidrio se ven reales.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;
  escena.environmentIntensity = 0.22;

  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  // Luz: el sol detras (contraluz) y una luz suave de frente para leer la cara.
  const sol = new THREE.DirectionalLight(0xffffff, 4.2);
  sol.position.set(-1.2, 3.2, -6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  sol.shadow.radius = 8;
  sol.shadow.bias = -0.0005;
  escena.add(sol);
  const frente = new THREE.DirectionalLight(0xffffff, 0.3);
  frente.position.set(3, 1.5, 6);
  escena.add(frente);
  escena.add(new THREE.HemisphereLight(0xffffff, 0x101010, 0.18));

  const brillo = textura();
  const halo = (color, opacidad) =>
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: brillo,
        color,
        transparent: true,
        opacity: opacidad,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );

  // El sol que la cabeza tapa: un disco de luz detras.
  const disco = halo(0xffffff, 0.7);
  disco.position.set(0, 0.25, -2.2);
  disco.scale.setScalar(5.2);
  escena.add(disco);

  const lux = new THREE.Group();
  const cabeza = new THREE.Group();
  lux.add(cabeza);
  escena.add(lux);

  // Craneo: porcelana mate con una capa de barniz.
  const porcelana = new THREE.MeshPhysicalMaterial({
    color: PORCELANA,
    roughness: 0.42,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
    sheen: 0.25,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffffff),
  });
  const craneo = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), porcelana);
  craneo.scale.copy(FORMA);
  craneo.castShadow = true;
  craneo.receiveShadow = true;
  cabeza.add(craneo);

  // Luz de contorno: el borde se enciende contra el sol (mas arriba que abajo).
  const contorno = new THREE.Mesh(
    new THREE.SphereGeometry(1.012, 96, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { fuerza: { value: 1.5 } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vV;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float fuerza; varying vec3 vN; varying vec3 vV;
        void main() {
          float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.2);
          float arriba = 0.35 + 0.65 * smoothstep(-0.4, 0.9, vN.y);
          gl_FragColor = vec4(vec3(1.0), f * arriba * fuerza);
        }`,
    }),
  );
  contorno.scale.copy(FORMA);
  cabeza.add(contorno);

  // Visor: un marco grafito y encima el vidrio negro, curvos como la cabeza.
  const LAT_VISOR = -0.06;
  const marco = new THREE.Mesh(
    parche({ ancho: 0.7, alto: 0.42, radio: 0.32, lat0: LAT_VISOR, r: 1.004 }),
    new THREE.MeshPhysicalMaterial({ color: 0x2b2b2b, roughness: 0.55, metalness: 0.2 }),
  );
  cabeza.add(marco);
  const vidrio = new THREE.Mesh(
    parche({ ancho: 0.66, alto: 0.38, radio: 0.3, lat0: LAT_VISOR, r: 1.016 }),
    new THREE.MeshPhysicalMaterial({ color: 0x030303, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 }),
  );
  cabeza.add(vidrio);
  // Reflejo del vidrio: una franja curva de luz arriba del visor.
  const reflejo = new THREE.Mesh(
    parche({ ancho: 0.5, alto: 0.045, radio: 0.044, lat0: LAT_VISOR + 0.27, r: 1.02 }),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }),
  );
  cabeza.add(reflejo);

  // Ojos: dos capsulas de luz blanca, con su halo.
  const luz = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const ojos = [-1, 1].map((lado) => {
    const g = new THREE.Group();
    const ojo = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.16, 8, 16), luz);
    g.add(ojo);
    const h = halo(0xffffff, 0.35);
    h.scale.setScalar(0.62);
    h.position.z = 0.02;
    g.add(h);
    g.userData = { lado, ojo };
    cabeza.add(g);
    return g;
  });

  // Pensando: tres puntos de luz en el visor, en lugar de los ojos.
  const puntos = [-1, 0, 1].map((i) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false }),
    );
    punto(i * 0.14, LAT_VISOR + 0.06, 1.03, m.position);
    m.visible = false;
    cabeza.add(m);
    return m;
  });

  // Escuchando: un aro de luz quieto alrededor de la cabeza y una onda que sale.
  const aro = (opacidad) =>
    new THREE.Mesh(
      new THREE.TorusGeometry(1.3, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: opacidad,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
  const aroFijo = aro(0);
  const onda = aro(0);
  aroFijo.visible = onda.visible = false;
  lux.add(aroFijo, onda);

  // Boca: barritas de luz que siguen la voz; callada es una linea fina.
  const BARRAS = 7;
  const geoBarra = new THREE.CapsuleGeometry(0.014, 0.02, 4, 8);
  const boca = Array.from({ length: BARRAS }, (_, i) => {
    const b = new THREE.Mesh(geoBarra, luz);
    const lon = (i - (BARRAS - 1) / 2) * 0.042;
    punto(lon, LAT_VISOR - 0.2, 1.03, b.position);
    b.lookAt(punto(lon, LAT_VISOR - 0.2, 2)); // la capsula queda vertical, de cara afuera
    cabeza.add(b);
    return b;
  });

  // Antena: base y vara de metal, esfera roja con su brillo.
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xd6d6d6, metalness: 1, roughness: 0.28 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.08, 40), metal);
  base.position.y = 0.985;
  cabeza.add(base);
  const vara = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.5, 20), metal);
  vara.position.y = 1.26;
  vara.castShadow = true;
  cabeza.add(vara);
  const rojo = new THREE.MeshPhysicalMaterial({
    color: ROJO,
    emissive: ROJO,
    emissiveIntensity: 0.4,
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const Y_BOLA = 1.58;
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.115, 40, 28), rojo);
  bola.position.y = Y_BOLA;
  bola.castShadow = true;
  cabeza.add(bola);
  const haloRojo = halo(ROJO, 0.35);
  haloRojo.scale.setScalar(0.6);
  haloRojo.position.y = Y_BOLA;
  cabeza.add(haloRojo);

  // Piso que solo recibe la sombra (cae hacia adelante, por el sol de atras).
  const PISO = -1.3;
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.38 }));
  piso.rotation.x = -Math.PI / 2;
  piso.position.y = PISO;
  piso.receiveShadow = true;
  escena.add(piso);

  // Encuadre: en la burbuja, de cerca; en el panel, entera con el sol.
  const medir = () => {
    const w = contenedor.clientWidth || 1;
    const h = contenedor.clientHeight || 1;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const chica = Math.min(w, h) < 140;
    const [abajo, arriba, llena] = chica ? [-1.22, 1.72, 0.94] : [PISO - 0.1, 1.85, 0.8];
    const alto = (arriba - abajo) / llena;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(alto / 2 / tan, (2.6 / llena / 2 / tan) / cam.aspect) / escala;
    const cy = (arriba + abajo) / 2;
    cam.position.set(0, cy + dist * 0.12, dist);
    cam.lookAt(0, cy, 0);
    cam.updateProjectionMatrix();
    piso.visible = !chica;
    disco.scale.setScalar(chica ? 4.2 : 5.2);
  };
  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(contenedor);

  let mx = 0;
  let my = 0;
  const alMover = (e) => {
    const r = contenedor.getBoundingClientRect();
    mx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 600));
    my = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 600));
  };
  if (!reducido) window.addEventListener('pointermove', alMover, { passive: true });

  // Solo se dibuja mientras se ve.
  let visible = true;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  });
  io.observe(contenedor);

  const reloj = new THREE.Clock();
  const tmp = new THREE.Vector3();
  let v = 0;
  let piensa = 0;
  let escucha = 0;
  let mira = { x: 0, y: 0 };
  let id = 0;
  const cuadro = () => {
    id = requestAnimationFrame(cuadro);
    if (!visible || document.hidden) return;
    const t = reloj.getElapsedTime();
    v += (Math.max(0, Math.min(1, voz())) - v) * 0.35;

    const e = estado();
    piensa += ((e === 'pensando' ? 1 : 0) - piensa) * 0.12;
    escucha += ((e === 'escuchando' ? 1 : 0) - escucha) * 0.1;
    let cierra = 0;
    if (!reducido) {
      cabeza.rotation.y += (mx * 0.4 + Math.sin(t * 0.5) * 0.04 - cabeza.rotation.y) * 0.07;
      cabeza.rotation.x += (my * 0.18 - cabeza.rotation.x) * 0.07;
      lux.position.y = Math.sin(t * 1.3) * 0.06;
      const ciclo = t % 4.2;
      cierra = ciclo < 0.15 ? Math.sin((ciclo / 0.15) * Math.PI) : 0;
      // Los ojos tambien miran dentro del visor.
      mira.x += (mx * 0.1 - mira.x) * 0.1;
      mira.y += (-my * 0.06 - mira.y) * 0.1;
    }
    for (const g of ojos) {
      const lon = g.userData.lado * 0.2 + mira.x;
      const lat = LAT_VISOR + 0.06 + mira.y;
      punto(lon, lat, 1.03, g.position);
      g.lookAt(cabeza.localToWorld(punto(lon, lat, 2, tmp)));
      // Escuchando se abren un poco; pensando se apagan y quedan los puntos.
      g.userData.ojo.scale.y = (1 - 0.92 * cierra) * (1 + 0.15 * escucha) * (1 - piensa) + 0.001;
      g.userData.ojo.scale.x = 1 - piensa + 0.001;
      g.visible = piensa < 0.97;
      g.children[1].material.opacity = 0.35 * (1 - piensa);
    }
    boca.forEach((b, i) => {
      const ola = 0.55 + 0.45 * Math.sin(t * 17 + i * 1.7) * Math.sin(t * 7.3 + i);
      const centro = 1 - Math.abs(i - (BARRAS - 1) / 2) / BARRAS;
      b.scale.y = 1 + v * 7 * ola * centro;
    });
    puntos.forEach((m, i) => {
      m.visible = piensa > 0.01;
      const ola = reducido ? 0.6 : Math.max(0, Math.sin(t * 5 - i * 0.9));
      m.material.opacity = piensa * (0.2 + 0.8 * ola);
    });
    aroFijo.visible = onda.visible = escucha > 0.01;
    if (aroFijo.visible) {
      const pulso = reducido ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6);
      aroFijo.material.opacity = escucha * (0.18 + 0.2 * pulso);
      const s = reducido ? 0 : (t * 0.55) % 1;
      onda.scale.setScalar(1 + s * 0.35);
      onda.material.opacity = escucha * (1 - s) * 0.4;
    }
    cabeza.rotation.z = piensa * (reducido ? 0 : 0.07);
    rojo.emissiveIntensity = 0.4 + v * 2.2;
    haloRojo.material.opacity = 0.3 + v * 0.6;
    bola.position.y = haloRojo.position.y = Y_BOLA + v * 0.05;
    renderer.render(escena, cam);
  };
  cuadro();

  return () => {
    cancelAnimationFrame(id);
    ro.disconnect();
    io.disconnect();
    window.removeEventListener('pointermove', alMover);
    escena.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose?.();
    });
    brillo.dispose();
    entorno.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
