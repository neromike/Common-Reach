import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const worlds = [
  {
    name: "Caelus",
    kind: "Gas giant",
    radius: "58,230 km",
    day: "10 h 42 m",
    moons: 32,
    colors: [0x073052, 0x38a9b8, 0xfff1d4],
  },
  {
    name: "Vesper",
    kind: "Rocky planet",
    radius: "4,187 km",
    day: "31 h 18 m",
    moons: 1,
    colors: [0x41192b, 0xce5740, 0xffdc9f],
  },
  {
    name: "Nivalis",
    kind: "Ice giant",
    radius: "24,622 km",
    day: "16 h 06 m",
    moons: 14,
    colors: [0x211865, 0x7877ee, 0xe6fbff],
  },
];

function stars() {
  const canvas = document.querySelector<HTMLCanvasElement>("#stars")!;
  const ctx = canvas.getContext("2d")!;
  const w = (canvas.width = innerWidth * 1.5);
  const h = (canvas.height = innerHeight * 1.5);
  const glow = ctx.createRadialGradient(
    w * 0.48,
    h * 0.4,
    0,
    w * 0.48,
    h * 0.4,
    w * 0.65,
  );
  glow.addColorStop(0, "#123144");
  glow.addColorStop(0.55, "#091524");
  glow.addColorStop(1, "#02050d");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 850; i++) {
    const x = Math.random() * w,
      y = Math.random() * h;
    const size = 0.35 + Math.random() ** 6 * 1.45;
    ctx.globalAlpha = 0.15 + Math.random() * 0.8;
    ctx.fillStyle = i % 4 ? "#dcefff" : "#9ad6ff";
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    if (size > 1.77) {
      ctx.fillRect(x - 5, y - 0.4, 10, 0.8);
      ctx.fillRect(x - 0.4, y - 5, 0.8, 10);
    }
  }
}

export function createScene(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 8;
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.55;
  controls.maxZoom = 3;
  controls.rotateSpeed = 0.55;
  const system = new T.Group();
  system.rotation.set(0.27, 0, 0.34, "ZXY");
  scene.add(system);
  let dirty = true;
  function invalidate() {
    dirty = true;
  }
  controls.addEventListener("change", invalidate);
  const loader = new T.TextureLoader(new T.LoadingManager(invalidate));
  const storms = loader.load(import.meta.env.BASE_URL + "storms.webp");
  const stone = loader.load(import.meta.env.BASE_URL + "stone.webp");
  const sphere = new T.SphereGeometry(1, 128, 96);
  const sun = new T.Vector3(-0.72, 0.65, 0.26).normalize();
  const material = new T.ShaderMaterial({
    uniforms: {
      terrain: { value: storms },
      sun: { value: sun },
      palette: { value: worlds[0].colors.map((c) => new T.Color(c)) },
    },
    vertexShader: `
      varying vec2 coord;
      varying vec3 surface;
      void main(){
        coord=uv;
        surface=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D terrain;
      uniform vec3 sun, palette[3];
      varying vec2 coord;
      varying vec3 surface;
      void main(){
        vec3 n=normalize(surface);
        float light=dot(n,sun);
        float rim=1.-max(0.,(mat3(viewMatrix)*n).z);
        float t=texture2D(terrain,coord).r;
        vec3 base=mix(palette[0],palette[1],smoothstep(.15,.56,t));
        base=mix(base,palette[2],smoothstep(.53,.84,t));
        vec3 color=base*(.008+1.28*pow(max(0.,light),.65));
        color+=vec3(.002,.006,.015);
        color+=mix(palette[1],vec3(1.),.42)*pow(rim,4.)*(.08+max(0.,light));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const globe = new T.Mesh(sphere, material);
  system.add(globe);
  const rings = new T.Mesh(
    new T.RingGeometry(1.22, 1.97, 512),
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { sun: { value: sun } },
      vertexShader: `
      varying vec3 pos;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
      fragmentShader: `
      uniform vec3 sun;
      varying vec3 pos;
      void main(){
        float r=length(pos);
        float grain=fract(sin(floor(r*820.)*67.15)*4352.);
        float a=.52+.13*sin(135.*r)+.08*sin(r*343.)+.28*grain;
        a*=smoothstep(1.22,1.47,r)*(1.-smoothstep(1.83,1.97,r));
        if(r>1.68 && r<1.73 || r>1.82 && r<1.83) a*=.07;
        if(abs(r-1.95)<.002 || abs(r-1.31)<.003) a=.48;
        float shade=smoothstep(.94,1.04,length(pos-sun*min(0.,dot(pos,sun))));
        vec3 c=mix(vec3(.26,.43,.52),vec3(.94,.82,.65),smoothstep(1.38,1.65,r));
        gl_FragColor=vec4(c*(.048+shade),a);
        #include <colorspace_fragment>
      }`,
    }),
  );
  rings.rotation.x = -Math.PI / 2;
  system.add(rings);
  const moon = new T.Mesh(
    sphere,
    new T.MeshStandardMaterial({
      map: stone,
      bumpMap: stone,
      bumpScale: 0.009,
      color: 0xd6dae2,
    }),
  );
  moon.scale.setScalar(0.126);
  moon.position.set(1.29, 0.99, -0.68);
  const light = new T.DirectionalLight(0xfff5e7, 3);
  light.position.copy(sun);
  scene.add(moon, light, new T.AmbientLight(0x839cc7, 0.14));
  function resize() {
    invalidate();
    stars();
    const w = innerWidth,
      h = innerHeight;
    const compact = w / h < 1;
    const radius = Math.min(h * 0.332, w * (compact ? 0.246 : 0.193));
    const dx = compact ? 0 : 0.062 * w;
    const dy = compact ? -0.095 * h : -0.024 * h;
    camera.left = (-w / 2 - dx) / radius;
    camera.right = (w / 2 - dx) / radius;
    camera.top = (h / 2 + dy) / radius;
    camera.bottom = (-h / 2 + dy) / radius;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);
  let previous = 0;
  let spinning = true;
  renderer.setAnimationLoop((time) => {
    if (spinning) globe.rotation.y += Math.min(time - previous, 100) * 0.000055;
    previous = time;
    controls.update();
    if (!dirty && !spinning) return;
    dirty = false;
    renderer.render(scene, camera);
  });
  return {
    select(index: number) {
      invalidate();
      rings.visible = index === 0;
      material.uniforms.terrain.value = index === 1 ? stone : storms;
      material.uniforms.palette.value = worlds[index].colors.map(
        (c) => new T.Color(c),
      );
      globe.rotation.y = index * 2;
      controls.reset();
    },
    spin(on: boolean) {
      spinning = on;
    },
    zoom(amount: number) {
      invalidate();
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * amount,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
    },
    reset() {
      controls.reset();
    },
    orbit(horizontal: number, vertical: number) {
      controls.rotateLeft(horizontal);
      controls.rotateUp(vertical);
    },
  };
}
