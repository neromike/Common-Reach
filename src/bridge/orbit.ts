import * as T from "three";
import { createPlanets } from "../planets";
import { lift } from "./locations";
import { group, Model, texture } from "./model";
import { rooms, type Room } from "./room";

const radians = Math.PI / 180;
const up = new T.Vector3(0, 1, 0);
// Bearings clockwise from the bow. Each deck radiates from one lift shaft.
// The adjoining captain's room already faces starboard in bridge coordinates.
const bearing: Record<Room, number> = { bridge: 0, workroom: -143, quarters: 84, lounge: -5 };
function sightline(azimuth: number, elevation: number) {
  return new T.Vector3().setFromSphericalCoords(1, (90 - elevation) * radians, (180 - azimuth) * radians);
}

function seeded(seed: number) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// A periodic, warped cloud band avoids a seam at the back of the sphere.
// Its low-frequency dust is separate from the sharp points of light.
function nebula() {
  const noise = Float32Array.from({ length: 256 * 256 }, seeded(836));
  const layer = (x: number, y: number, period = 256) => {
    const sample = (u: number, v: number) => noise[(u & (period - 1)) + ((v & 255) << 8)];
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    return (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v)
      + (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v;
  };
  const sky = texture(1024, 512, c => {
    const image = c.createImageData(1024, 512);
    const pixels = image.data;
    for (let x = 0; x < 1024; x++) {
      const phase = x * Math.PI / 512;
      const mid = 247 + 47 * Math.cos(phase) - 22 * Math.sin(phase * 3);
      const lilac = 0.5 + 0.5 * Math.sin(phase * 7);
      for (let y = 0; y < 512; y++) {
        const i = (y * 1024 + x) * 4;
        const broad = layer(x / 16, y / 26, 64);
        const fine = layer(x / 4, y / 9) * 0.6 + layer(x, y / 2) * 0.4;
        const warp = 74 * (broad - 0.5) + 25 * (fine - 0.5);
        const d = (y - mid + warp) / 52;
        const dust = Math.exp(-d * d) * (0.68 * broad + 0.32 * fine) ** 2;
        const filament = Math.exp(-d * d * 8) * Math.pow(fine, 3);
        pixels[i] = 2 + dust * (23 + 48 * lilac) + filament * 19;
        pixels[i + 1] = 6 + dust * (82 - 37 * lilac) + filament * 61;
        pixels[i + 2] = 17 + dust * 115 + filament * 84;
        pixels[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  sky.wrapS = T.RepeatWrapping;
  return new T.Mesh(new T.SphereGeometry(920, 48, 24),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide, depthWrite: false }));
}

function starfield() {
  const rand = seeded(1051);
  const stars = new T.BufferGeometry();
  const positions = [], light = [];
  for (let i = 0; i < 15360; i++) {
    const angle = rand() * 2 * Math.PI;
    const y = rand() * 2 - 1, r = Math.sqrt(1 - y * y);
    positions.push(850 * r * Math.sin(angle), 850 * y, 850 * r * Math.cos(angle));
    light.push(rand() ** 6, rand());
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  stars.setAttribute("flux", new T.Float32BufferAttribute(light, 2));
  const field = new T.Points(stars, new T.ShaderMaterial({
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: `
      attribute vec2 flux;
      varying vec2 star;
      void main() {
        star = flux;
        gl_PointSize = 1.6 + 5.6 * flux.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 star;
      void main() {
        float d = length(gl_PointCoord - vec2(.5)) * 2.;
        vec3 tint = mix(vec3(.42,.73,1.), vec3(1.,.78,.52), pow(star.y, 3.));
        float point = exp(-17. * d*d) + .19 * exp(-4. * d*d);
        gl_FragColor = vec4(tint * (.34 + star.x), point);
        #include <colorspace_fragment>
      }`,
  }));
  field.renderOrder = -2;
  return field;
}

// The disc has its own depth and silhouette. Add a soft crown and short
// streamers on a plane perpendicular to the distant star's direction.
function sunlight(direction: T.Vector3) {
  const star = new T.Group();
  star.position.copy(direction).multiplyScalar(650);
  star.lookAt(0, 0, 0);
  star.add(new T.Mesh(new T.SphereGeometry(21, 40, 24), new T.MeshBasicMaterial({ color: 0xfffadc })));
  const corona = texture(768, 768, c => {
    c.translate(384, 384);
    const glow = c.createRadialGradient(0, 0, 40, 0, 0, 384);
    for (const [d, color] of [[0, "#ffffed"], [0.04, "#fff6c3ec"], [0.09, "#ffcb72ac"],
      [0.22, "#ff944c58"], [0.46, "#de63352c"], [1, "#f9845000"]] as const) glow.addColorStop(d, color);
    c.fillStyle = glow;
    c.fillRect(-384, -384, 768, 768);
    c.globalCompositeOperation = "lighter";
    const ray = c.createLinearGradient(39, 0, 278, 0);
    ray.addColorStop(0, "#ffe9bd18"); ray.addColorStop(1, "#ffa16900");
    c.fillStyle = ray;
    const rand = seeded(397);
    for (let i = 0; i < 672; i++) {
      c.rotate(2.39996);
      c.save();
      c.scale(0.37 + 0.91 * rand() ** 6, 0.26 + rand() ** 2);
      c.beginPath(); c.moveTo(38, -3.7); c.lineTo(278, 0); c.lineTo(38, 3.7); c.fill();
      c.restore();
    }
  });
  const halo = new T.Mesh(new T.PlaneGeometry(324, 324),
    new T.MeshBasicMaterial({ map: corona, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  star.add(halo);
  return { star, halo };
}

function installation() {
  const model = new Model();
  const body = group(model.root, 0, 0, 0);
  const shell = 0xd5d0bd, frame = 0x293344;
  const drum = (y: number, radius: number, length: number, color: number) =>
    model.part(body, color, 0, y, 0, new T.CylinderGeometry(radius, radius, length, 32));
  drum(0, 0.26, 4.6, frame);
  drum(0.26, 0.42, 1.45, shell);
  drum(0.33, 0.55, 0.65, frame);
  drum(0.26, 1.45, 0.24, shell);
  drum(0.26, 1.47, 0.09, frame);
  drum(-1.32, 0.35, 0.6, shell);
  drum(1.53, 0.32, 0.74, shell);
  drum(2.56, 0.04, 1.42, shell);
  model.strip(body, 0xff9058, 0, 3.26, 0, 0.08, 0.11, 0.08);
  for (let i = 0; i < 24; i++) {
    const section = group(body, 0, 0, 0);
    section.rotation.y = i * Math.PI / 12;
    model.strip(section, 0xffeebe, 0, 0.26, 1.47, 0.17, 0.055, 0.04);
    if (i % 4 === 0) model.box(section, frame, 0, 0.43, 0.97, 0.14, 0.15, 1);
  }
  model.box(body, shell, 0, -0.56, 0, 6.6, 0.09, 0.09);
  for (const s of [-1, 1]) {
    model.box(body, frame, s * 2.43, -0.56, 0, 1.6, 2.35, 0.055);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 6; j++) {
        model.box(body, 0x527ab1, s * (1.93 + i * 0.5), 0.43 - j * 0.395, 0.03, 0.46, 0.34, 0.024);
      }
    }
    model.strip(body, 0x93eeff, s * 3.24, -0.56, 0, 0.055, 0.12, 0.08);
    model.box(body, shell, s * 0.42, -0.88, 0, 0.32, 0.55, 0.4);
  }
  return model.bake();
}

// The moon and Caelus share the same sun, independent of the lights inside
// each room. Reuse the survey sphere and relief map without changing its view.
function lunarSurface(stone: T.Texture | null, sun: T.Vector3) {
  return new T.ShaderMaterial({
    uniforms: { stone: { value: stone }, sun: { value: sun } },
    vertexShader: `
      varying vec2 coord;
      varying vec3 surface;
      void main() {
        coord = uv;
        surface = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec3 surface;
      uniform sampler2D stone;
      uniform vec3 sun;
      void main() {
        float h = texture2D(stone, coord).r;
        vec3 p = normalize(surface) * (1. + .005 * h);
        vec3 n = normalize(cross(dFdx(p), dFdy(p)));
        float diffuse = max(0., dot(n,sun));
        vec3 rock = mix(vec3(.11,.16,.24), vec3(.96,.87,.78), smoothstep(.13,.85,h));
        gl_FragColor = vec4(rock * (.018 + diffuse) + vec3(.002,.005,.015), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function createOrbit(invalidate: () => void) {
  const sky = new T.Group();
  const distant = group(sky, 0, 0, 0);
  const stars = starfield();
  const direction = sightline(-116, 7);
  const { star, halo } = sunlight(direction);
  const planets = createPlanets(invalidate);
  const { system, globe, sun } = planets;
  system.position.copy(sightline(11, 4.25)).multiplyScalar(360);
  system.scale.setScalar(44);
  system.rotation.set(0.335, 0, -0.188, "ZXY");
  const moon = new T.Mesh(planets.moon.geometry, lunarSurface(planets.moon.material.map, sun));
  moon.scale.setScalar(38);
  moon.position.copy(sightline(84, 4.4)).multiplyScalar(428);
  const atmosphere = new T.Sprite(new T.SpriteMaterial({
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    map: texture(256, 256, c => {
      const glow = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      glow.addColorStop(0.53, "#6ae1ff55");
      glow.addColorStop(0.58, "#4ecbff24");
      glow.addColorStop(1, "#358bff00");
      c.fillStyle = glow;
      c.fillRect(0, 0, 256, 256);
    }),
  }));
  atmosphere.position.copy(system.position);
  atmosphere.scale.set(168, 168, 1);
  distant.add(nebula(), stars, system, moon, star, atmosphere);

  const station = installation();
  station.scale.setScalar(1.62);
  sky.add(station);
  return {
    sky,
    update(room: Room, position: T.Vector3, time: number) {
      const t = time * 0.001, heading = bearing[room] * radians;
      // The nearby station stays in metres relative to the shared shaft.
      // Only astronomical distances are compressed and centred on the eye.
      sky.rotation.y = heading;
      sky.position.set(0, (Number(rooms[room].deck) - 1) * 5.8, lift.z + 1.45);
      distant.position.copy(position).sub(sky.position).applyAxisAngle(up, -heading);
      sun.copy(direction).applyAxisAngle(up, heading);
      // Absolute visual time keeps different views in sync across lift trips.
      // These slow, time-compressed rotations never advance a campaign turn.
      globe.rotation.y = t * 0.013;
      moon.rotation.set(0.18, t * 0.006, -0.16);
      halo.rotation.z = t * 0.005;
      station.position.set(-24 + 1.9 * Math.sin(t * 0.047), 9.2 + 1.2 * Math.sin(t * 0.064), -106 + Math.cos(t * 0.047));
      station.rotation.set(0.26, 0.28 + 0.26 * Math.sin(t * 0.041), -0.22, "ZXY");
    },
    dispose() {
      distant.remove(system, moon, stars);
      stars.geometry.dispose();
      stars.material.dispose();
      moon.material.dispose();
      planets.dispose();
    },
  };
}
