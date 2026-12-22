import * as T from "three";
import { createPlanets, worlds } from "../planets";
import type { Body, Flight } from "../flight/model";
import { group, Model, texture } from "./model";
import type { Room } from "./room";

const radians = Math.PI / 180;
const up = new T.Vector3(0, 1, 0);
// Bearings clockwise from the bow. Each deck radiates from one lift shaft.
// The adjoining captain's room already faces starboard in bridge coordinates.
const bearing: Record<Room, number> = { bridge: 0, workroom: -143, quarters: 84, lounge: -5 };
type Maps = ReturnType<typeof createPlanets>;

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
function sunlight(maps: Maps) {
  const star = new T.Group();
  const tint = new T.Color();
  const disc = new T.Mesh(maps.globe.geometry, new T.ShaderMaterial({
    uniforms: { tint: { value: tint }, noise: { value: maps.moon.material.map } },
    vertexShader: `
      varying vec2 coord;
      varying vec3 n, eye;
      void main() {
        coord = uv;
        n = normalMatrix * normal;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec3 n, eye;
      uniform sampler2D noise;
      uniform vec3 tint;
      void main() {
        float mu = max(0., dot(normalize(n), normalize(eye)));
        float field = texture2D(noise, coord).r;
        // Distort the small convection cells with the large-scale field.
        vec2 flow = coord * 6. + field * .24;
        float grain = texture2D(noise, abs(fract(flow) * 2. - 1.)).r;
        float heat = smoothstep(.15, .85, field * .38 + grain * .62);
        vec3 color = mix(tint * tint, tint, .26 + .74 * heat);
        color = mix(color, vec3(1.), .45 * heat);
        color *= (.72 + .63 * pow(mu, .48)) * (.76 + .5 * heat);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  star.add(disc);
  const corona = texture(768, 768, c => {
    c.translate(384, 384);
    const glow = c.createRadialGradient(0, 0, 40, 0, 0, 384);
    for (const [d, color] of [[0, "#fff"], [0.015, "#ffffff6e"], [0.06, "#ffffff32"],
      [0.16, "#ffffff13"], [0.4, "#ffffff08"], [1, "#ffffff00"]] as const) glow.addColorStop(d, color);
    c.fillStyle = glow;
    c.fillRect(-384, -384, 768, 768);
    c.globalCompositeOperation = "lighter";
    const ray = c.createLinearGradient(39, 0, 278, 0);
    ray.addColorStop(0, "#ffffff0b"); ray.addColorStop(1, "#ffffff00");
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
  const halo = new T.Mesh(new T.PlaneGeometry(19.2, 19.2),
    new T.MeshBasicMaterial({ map: corona, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  star.add(halo);
  const face = new T.Vector3(0, 0, 1), eye = new T.Vector3();
  return {
    root: star,
    update(body: Body, time: number, distance: number) {
      tint.set(body.color);
      disc.rotation.y = time * .01;
      halo.material.color.copy(tint);
      halo.quaternion.setFromUnitVectors(face, eye.copy(star.position).negate().normalize());
      // The tangent to a sphere under a close approach lies in front of
      // its equator. Keep the corona's inner edge on that apparent limb.
      halo.scale.setScalar(1 / Math.sqrt(Math.max(.01, 1 - (body.radius / distance) ** 2)));
    },
  };
}

function installation() {
  const model = new Model();
  const body = group(model.root, 0, 0, 0);
  body.scale.setScalar(1 / 3.65);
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
  for (let i = 0; i < 6; i++) drum(1.29 + i * .09, .33, .03, frame);
  model.strip(body, 0xff9058, 0, 3.26, 0, 0.08, 0.11, 0.08);
  // Berthing arms, lamp strips and approach lights around the lower hub.
  for (let i = 0; i < 6; i++) {
    const arm = group(body, 0, -1.32, 0);
    arm.rotation.y = Math.PI * i / 3;
    model.box(arm, frame, 0, 0, .49, .19, .17, .38);
    model.box(arm, shell, 0, 0, .7, .36, .3, .27, .04);
    model.box(arm, frame, 0, 0, .84, .23, .21, .03);
    model.strip(arm, 0x7bffe2, 0, .123, .84, .2, .02, .02);
    model.strip(arm, 0xffb269, 0, -.12, .84, .1, .018, .02);
  }
  for (let i = 0; i < 24; i++) {
    const section = group(body, 0, 0, 0);
    section.rotation.y = i * Math.PI / 12;
    model.strip(section, 0xffeebe, 0, 0.26, 1.47, 0.17, 0.055, 0.04);
    if (i % 4 === 0) {
      model.box(section, frame, 0, 0.43, 0.97, 0.14, 0.15, 1);
      model.box(section, frame, 0, 0.09, 0.97, 0.14, 0.15, 1);
      model.strip(section, 0xa0f5ff, 0, 0, 1.17, .026, .02, .41);
    }
    if (i % 2 === 0) model.box(section, shell, 0, 0.44, 1.29, 0.27, 0.12, 0.24, .02);
  }
  model.box(body, shell, 0, -0.56, 0, 6.6, 0.09, 0.09);
  for (const s of [-1, 1]) {
    model.box(body, frame, s * 2.43, -0.56, 0, 1.6, 2.35, 0.055);
    // The rear of each solar wing carries a central bus and paired braces.
    model.box(body, shell, s * 2.43, -.56, -.06, 1.57, .053, .05);
    model.box(body, 0x919baf, s * 2.43, -.56, -.06, .06, 2.34, .048);
    for (const sign of [-1, 1]) {
      const brace = group(body, s * 2.05, -.56 + sign * .55, -.06);
      brace.rotation.z = -.56 * s * sign;
      model.box(brace, 0x919baf, 0, 0, 0, .047, 1.31, .054);
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 6; j++) {
        const x = s * (1.93 + i * .5), y = .43 - j * .395;
        model.box(body, 0x527ab1, x, y, .03, .46, .34, .024);
        model.box(body, 0x91aaca, x, y, .046, .45, .013, .009);
      }
    }
    model.strip(body, 0x93eeff, s * 3.24, -0.56, 0, 0.055, 0.12, 0.08);
    model.box(body, shell, s * 0.42, -0.88, 0, 0.32, 0.55, 0.4);
  }
  const root = model.bake();
  root.rotation.set(0.26, 0.28, -0.22, "ZXY");
  // Keep bridge lamps and the cabin dimmer out of the station's lighting.
  const sun = new T.Vector3();
  for (const mesh of root.children) {
    if (!(mesh instanceof T.Mesh && mesh.material instanceof T.MeshLambertMaterial)) continue;
    mesh.material.dispose();
    mesh.material = new T.ShaderMaterial({
      vertexColors: true,
      uniforms: { sun: { value: sun } },
      vertexShader: `
        uniform vec3 sun;
        varying vec3 paint;
        void main() {
          vec3 n = normalize(mat3(modelMatrix) * normal);
          paint = color * (vec3(.18, .22, .32) + 1.17 * max(0., dot(n, sun)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec3 paint;
        void main() {
          gl_FragColor = vec4(paint, 1.);
          #include <colorspace_fragment>
        }`,
    });
  }
  return { root, sun };
}

// The sphere, relief textures, colour ramps and ring shadows are shared with
// orbital survey. Each world needs its own sunlight direction and spin.
function planet(maps: Maps, body: Body, primary: Body) {
  const root = new T.Group();
  const rock = body.surface === "rock";
  const daylight = primary.position.clone().sub(body.position).normalize();
  const sun = new T.Vector3();
  const ringAxis = new T.Vector3();
  const color = new T.Color(body.color);
  const survey = worlds.find(w => w.name === body.name);
  const palette = survey ? survey.colors.map(c => new T.Color(c)) :
    [color.clone().multiplyScalar(.12), color, color.clone().lerp(new T.Color(0xfff0e6), .76)];
  const ground = new T.ShaderMaterial({
    uniforms: {
      terrain: { value: rock ? maps.moon.material.map : maps.globe.material.uniforms.terrain.value },
      sun: { value: sun }, palette: { value: palette }, rock: { value: rock },
      ringAxis: { value: ringAxis },
      haze: { value: body.kind === "moon" ? 0 : 1 },
    },
    vertexShader: `
      varying vec2 coord;
      varying vec3 surface, eye;
      void main() {
        coord = uv;
        surface = mat3(modelMatrix) * normal;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec3 surface, eye;
      uniform sampler2D terrain;
      uniform vec3 sun, palette[3], ringAxis;
      uniform bool rock;
      uniform float haze;
      void main() {
        float h = texture2D(terrain, coord).r;
        vec3 n = normalize(surface);
        float rim = 1. - clamp(dot(mat3(viewMatrix) * n, normalize(eye)), 0., 1.);
        if (rock) {
          vec3 p = n * (1. + .0025 * h);
          n = normalize(cross(dFdx(p), dFdy(p)));
        }
        float diffuse = max(0., dot(n, sun));
        // Find where a ray toward the star meets the ring plane.
        float angle = dot(sun, ringAxis);
        if (abs(angle) > .001) {
          float along = -dot(n, ringAxis) / angle;
          float r = length(n + sun * along);
          float shadow = smoothstep(1.24, 1.41, r) * (1. - smoothstep(1.84, 1.96, r));
          if (along > 0. && abs(r - 1.705) > .024) diffuse *= 1. - .66 * shadow;
        }
        vec3 base = mix(palette[0], palette[1], smoothstep(.15, .56, h));
        base = mix(base, palette[2], smoothstep(.53, .84, h));
        vec3 color = base * (.017 + 1.28 * pow(diffuse, .65)) + vec3(.002,.006,.015);
        color += mix(palette[1], vec3(1.), .42) * pow(rim, 4.) * (.08 + diffuse) * haze;
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const globe = new T.Mesh(maps.globe.geometry, ground);
  root.add(globe);
  root.rotation.set(body.surface === "ice" ? -.42 : .335, 0, -.188, "ZXY");
  if (body.rings) {
    const ring = maps.rings.clone();
    ring.material = maps.rings.material.clone();
    ring.material.uniforms.sun.value = sun;
    root.add(ring);
  }
  // A translucent shell wraps the limb even if the ship approaches at an
  // oblique angle. The glow falls away on the night side.
  if (body.kind !== "moon") {
    const shell = new T.Mesh(maps.globe.geometry, new T.ShaderMaterial({
      side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      uniforms: { sun: { value: sun }, tint: { value: color } },
      vertexShader: `
        varying vec3 n, eye;
        void main() {
          n = mat3(modelMatrix) * normal;
          vec4 p = modelViewMatrix * vec4(position, 1.);
          eye = -p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec3 n, eye;
        uniform vec3 tint, sun;
        void main() {
          vec3 normal = normalize(n);
          float depth = -dot(mat3(viewMatrix) * normal, normalize(eye));
          float light = .1 + .9 * max(0., dot(sun, normal));
          gl_FragColor = vec4(tint, pow(clamp(depth * 3.5, 0., 1.), 4.) * .45 * light);
          #include <colorspace_fragment>
        }`,
    }));
    shell.scale.setScalar(1.034);
    root.add(shell);
  }
  return {
    root,
    update(time: number, orientation: T.Quaternion) {
      sun.copy(daylight).applyQuaternion(orientation);
      if (body.rings) ringAxis.copy(up).applyQuaternion(root.quaternion).applyQuaternion(orientation);
      globe.rotation.y = body.radius % (Math.PI * 2) + time * (rock ? .006 : .013);
    },
    dispose() {
      for (const child of root.children) if (child instanceof T.Mesh) child.material.dispose();
    },
  };
}

// Preserve the apparent diameter and direction of each body by compressing
// its centre distance and radius together. The deck stays inside the nearest
// permitted approach and the background beyond the most distant planet.
function project(root: T.Group, body: Body, position: T.Vector3) {
  const delta = root.position.subVectors(body.position, position);
  const distance = Math.max(body.radius, delta.length());
  const scale = 270 / distance + 470 / (distance + 1100);
  delta.multiplyScalar(scale);
  root.scale.setScalar(body.radius * scale);
  return distance;
}

export function createOrbit(invalidate: () => void) {
  const sky = new T.Group();
  const stars = starfield();
  const maps = createPlanets(invalidate);
  const star = sunlight(maps);
  const station = installation();
  const local = new T.Group();
  const rotation = new T.Quaternion();
  sky.add(nebula(), stars, star.root, station.root, local);
  let current: Flight["system"] | undefined;
  let planets: { body: Body; view: ReturnType<typeof planet> }[] = [];

  function clearWorlds() {
    for (const { view } of planets) view.dispose();
    planets = [];
    local.clear();
  }

  return {
    sky,
    update(room: Room, position: T.Vector3, time: number, flight: Flight) {
      const primary = flight.system.bodies[0];
      const t = time * .001;
      if (current !== flight.system) {
        clearWorlds();
        current = flight.system;
        for (const body of current.bodies) {
          if (body.kind !== "planet" && body.kind !== "moon") continue;
          const view = planet(maps, body, primary);
          local.add(view.root);
          planets.push({ body, view });
        }
      }
      // Reverse the hull's attitude, then rotate from the bow into the
      // room's local frame. A player's head turn is already in the camera.
      sky.position.copy(position);
      rotation.setFromAxisAngle(up, bearing[room] * radians);
      sky.quaternion.copy(flight.attitude).invert().premultiply(rotation);
      star.update(primary, t, project(star.root, primary, flight.position));
      const port = current.bodies.find(body => body.kind === "station");
      station.root.visible = !!port;
      if (port) {
        project(station.root, port, flight.position);
        station.sun.subVectors(primary.position, port.position).normalize().applyQuaternion(sky.quaternion);
      }
      for (const { body, view } of planets) {
        project(view.root, body, flight.position);
        view.update(t, sky.quaternion);
      }
    },
    dispose() {
      clearWorlds();
      sky.remove(stars);
      stars.geometry.dispose();
      stars.material.dispose();
      maps.dispose();
    },
  };
}
