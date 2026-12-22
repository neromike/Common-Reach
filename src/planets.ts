import * as T from "three";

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

export function createPlanets(invalidate: () => void) {
  const system = new T.Group();
  system.rotation.set(0.27, 0, 0.34, "ZXY");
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
      varying vec3 surface, eye;
      void main(){
        coord=uv;
        surface=mat3(modelMatrix)*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=isOrthographic ? vec3(0.,0.,1.) : -p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D terrain;
      uniform vec3 sun, palette[3];
      varying vec2 coord;
      varying vec3 surface, eye;
      void main(){
        vec3 n=normalize(surface);
        float light=dot(n,sun);
        float rim=1.-max(0.,dot(mat3(viewMatrix)*n,normalize(eye)));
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
        // Evaluate shadows in planet radii even when the system is moved or scaled.
        pos=(mat3(modelMatrix)*position)/length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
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
  return {
    system,
    globe,
    rings,
    sun,
    moon,
    select(index: number) {
      invalidate();
      rings.visible = index === 0;
      material.uniforms.terrain.value = index === 1 ? stone : storms;
      material.uniforms.palette.value = worlds[index].colors.map(
        (c) => new T.Color(c),
      );
      globe.rotation.y = index * 2;
    },
    dispose() {
      storms.dispose();
      stone.dispose();
      sphere.dispose();
      rings.geometry.dispose();
      rings.material.dispose();
      material.dispose();
      moon.material.dispose();
    },
  };
}
