import * as T from "three";
import { amber, cyan, graphite, ivory, pearl } from "./finishes";
import type { ObjectInfo } from "./inventory";
import { decal, group, Model, texture } from "./model";
import type { Room } from "./room";
import { angleDelta } from "./path";
import { imaniGait, imaniRoutine } from "./routine";

const { footfall, bodyMotion } = imaniGait;

const navy = 0x172840, seam = 0x314b62, jacket = 0x137b8c, accent = 0x26b5b2;
const skin = 0xa96243, blush = 0x8d4b34, lip = 0x733328, hair = 0x25191f, gold = 0xf7b64d;
const tau = 2 * Math.PI;

// Elliptical cross-sections [height, half-width, half-depth, forward offset].
// These profiles define the silhouette of the uniform and the face. Each
// joint is baked separately so motion never requires rebuilding a mesh.
function form(m: Model, color: number, sections: [number, number, number, number?][]) {
  const vertices: number[] = [], triangles: number[] = [];
  const n = 20;
  for (const [y, width, depth, z = 0] of sections) {
    for (let i = 0; i < n; i++) {
      const a = tau * i / n;
      vertices.push(width * Math.sin(a), y, z + depth * Math.cos(a));
    }
  }
  const last = (sections.length - 1) * n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let row = 0; row < last; row += n) {
      const a = row + i, b = row + j;
      triangles.push(a, b, a + n, b, b + n, a + n);
    }
    if (i && j) triangles.push(0, j, i, last, last + i, last + j);
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  shape.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  shape.setIndex(triangles);
  shape.computeVertexNormals();
  m.part(m.root, color, 0, 0, 0, shape);
}

function oval(m: Model, color: number, x: number, y: number, z: number,
  rx: number, ry: number, rz: number, parent: T.Group = m.root) {
  const mesh = m.part(parent, color, x, y, z, new T.SphereGeometry(1, 12, 8));
  mesh.scale.set(rx, ry, rz);
  return mesh;
}

function portrait() {
  const m = new Model(), eyes = new Model();
  form(m, skin, [
    [0.023, 0.022, 0.031, 0.038], [0.033, 0.042, 0.052, 0.03],
    [0.062, 0.066, 0.07, 0.023], [0.093, 0.082, 0.082, 0.012],
    [0.111, 0.091, 0.085, 0.008], [0.141, 0.094, 0.087, 0.004],
    [0.17, 0.096, 0.093], [0.211, 0.09, 0.092, -0.007],
    [0.245, 0.067, 0.063, -0.007], [0.258, 0.026, 0.029],
  ]);
  form(m, skin, [
    [0.087, 0.013, 0.009, 0.093], [0.095, 0.018, 0.015, 0.094],
    [0.103, 0.014, 0.015, 0.096], [0.145, 0.008, 0.009, 0.086],
  ]);
  oval(m, 0xa74b40, 0, 0.059, 0.092, 0.021, 0.006, 0.006);
  oval(m, lip, 0, 0.066, 0.092, 0.025, 0.004, 0.006);
  for (const s of [-1, 1]) {
    oval(m, skin, s * 0.092, 0.112, -0.001, 0.014, 0.026, 0.012);
    oval(m, blush, s * 0.014, 0.096, 0.094, 0.009, 0.006, 0.009);
    m.part(m.root, gold, s * 0.097, 0.083, 0.006, new T.TorusGeometry(0.009, 0.0024, 6, 14));
    const eye = group(eyes.root, s * 0.038, 0, 0.083);
    eye.rotation.y = s * 0.4;
    oval(eyes, ivory, 0, 0, 0, 0.019, 0.009, 0.004, eye);
    oval(eyes, hair, -s * 0.002, 0.001, 0.003, 0.008, 0.0088, 0.0036, eye);
    oval(eyes, ivory, -0.003, 0.004, 0.0068, 0.0019, 0.0019, 0.0009, eye);
    oval(eyes, hair, 0, 0.0078, 0.001, 0.021, 0.002, 0.003, eye).rotation.z = s * 0.066;
    oval(m, hair, s * 0.041, 0.151, 0.083, 0.022, 0.0046, 0.003)
      .rotation.set(0, s * 0.48, -s * 0.072, "YXZ");
  }
  // Swept curls and a high puff held by a gold clasp.
  oval(m, hair, 0, 0.16, -0.043, 0.102, 0.108, 0.082);
  oval(m, hair, 0, 0.223, -0.006, 0.104, 0.071, 0.109);
  m.part(m.root, gold, 0, 0.271, -0.069, new T.CylinderGeometry(0.071, 0.074, 0.03, 16)).rotation.x = -0.54;
  oval(m, hair, 0, 0.318, -0.098, 0.084, 0.067, 0.081);
  for (let i = 0; i < 14; i++) {
    const a = tau * i / 14, x = Math.sin(a), z = Math.cos(a);
    oval(m, i % 3 ? hair : 0x32212a, x * 0.08, 0.161 + z * 0.055, z * 0.081 - 0.009,
      0.028, 0.045, 0.027).rotation.x = -0.44;
    oval(m, i % 2 ? 0x301f26 : hair, x * 0.062, 0.316 + 0.012 * Math.cos(a * 3), z * 0.061 - 0.099,
      0.031, 0.041, 0.033);
  }
  const head = m.bake(), lids = eyes.bake();
  lids.position.y = 0.127;
  head.add(lids);
  return { head, lids };
}

function uniform() {
  const m = new Model();
  form(m, navy, [[-0.057, 0.13, 0.091], [0.002, 0.164, 0.115], [0.115, 0.139, 0.101]]);
  form(m, jacket, [
    [0.069, 0.166, 0.124], [0.21, 0.136, 0.094], [0.32, 0.159, 0.115],
    [0.416, 0.186, 0.12], [0.483, 0.2, 0.103], [0.518, 0.151, 0.081], [0.537, 0.081, 0.065],
  ]);
  form(m, navy, [[0.073, 0.171, 0.128], [0.116, 0.162, 0.119]]);
  m.box(m.root, pearl, 0, 0.094, 0.126, 0.06, 0.034, 0.01, 0.004);
  m.box(m.root, graphite, -0.145, 0.067, 0.072, 0.062, 0.108, 0.064, 0.018);
  m.strip(m.root, amber, -0.145, 0.086, 0.105, 0.028, 0.005, 0.003);
  form(m, skin, [[0.51, 0.065, 0.062], [0.624, 0.053, 0.049]]);
  form(m, navy, [[0.505, 0.088, 0.082], [0.56, 0.077, 0.07]]);
  form(m, ivory, [[0.542, 0.083, 0.073], [0.551, 0.081, 0.073]]);
  // Shoulder panels wrap around to the back. The insignia repeats on
  // the collar and on the reverse so it reads in either direction.
  for (const s of [-1, 1]) {
    oval(m, ivory, s * 0.145, 0.46, 0, 0.104, 0.074, 0.104).rotation.z = -s * 0.115;
    m.box(m.root, accent, s * 0.089, 0.419, -0.104, 0.184, 0.018, 0.012).rotation.z = s * 0.218;
    m.box(m.root, ivory, s * 0.026, 0.381, -0.12, 0.057, 0.014, 0.009).rotation.z = s * 0.56;
    m.box(m.root, navy, s * 0.036, 0.479, 0.098, 0.021, 0.105, 0.015).rotation.z = -s * 0.623;
  }
  const badge = texture(256, 104, c => {
    c.fillStyle = "#102839"; c.fillRect(0, 0, 256, 104);
    c.fillStyle = "#a6faff"; c.fillRect(0, 0, 13, 104);
    c.fillStyle = "white"; c.font = "bold 47px monospace"; c.fillText("I. VALE", 34, 50);
    c.font = "24px monospace"; c.fillText("SURVEY ANALYST", 34, 85);
  });
  decal(m.root, badge, 0.074, 0.371, 0.115, 0.104, 0.042).rotation.y = 0.29;
  m.part(m.root, gold, -0.086, 0.365, 0.111, new T.TorusGeometry(0.02, 0.004, 6, 16));
  m.strip(m.root, cyan, -0.086, 0.365, 0.117, 0.056, 0.005, 0.005).rotation.z = 0.51;
  return m.bake();
}

function arm(side: number) {
  const upper = new Model(), lower = new Model();
  oval(upper, ivory, 0, -0.035, 0, 0.067, 0.094, 0.072);
  form(upper, jacket, [[-0.308, 0.045, 0.047], [-0.137, 0.059, 0.064], [-0.053, 0.065, 0.07]]);
  form(upper, navy, [[-0.132, 0.062, 0.066], [-0.08, 0.067, 0.072]]);
  form(upper, gold, [[-0.109, 0.067, 0.071], [-0.099, 0.067, 0.072]]);
  oval(lower, navy, 0, 0, 0, 0.048, 0.048, 0.048);
  form(lower, jacket, [[-0.243, 0.035, 0.034], [-0.096, 0.051, 0.054], [-0.016, 0.047, 0.051]]);
  form(lower, navy, [[-0.25, 0.039, 0.038], [-0.191, 0.043, 0.044]]);
  form(lower, accent, [[-0.205, 0.044, 0.045], [-0.193, 0.045, 0.046]]);
  if (side > 0) {
    lower.box(lower.root, graphite, 0.041, -0.219, 0, 0.014, 0.066, 0.058, 0.005);
    lower.strip(lower.root, cyan, 0.049, -0.219, 0, 0.006, 0.034, 0.038);
  }
  oval(lower, skin, 0, -0.285, 0, 0.028, 0.061, 0.041);
  oval(lower, skin, -side * 0.02, -0.294, 0.034, 0.015, 0.037, 0.014).rotation.x = 0.28;
  for (let i = 0; i < 4; i++) {
    oval(lower, skin, -side * 0.005, -0.34, 0.024 - i * 0.016, 0.014, i === 3 ? 0.027 : 0.037, 0.01)
      .rotation.z = -side * 0.21;
  }
  const shoulder = upper.bake(), elbow = lower.bake();
  elbow.position.y = -0.299;
  shoulder.add(elbow);
  shoulder.position.set(side * 0.211, 0.473, 0);
  return { shoulder, elbow };
}

const femur = 0.43, shin = 0.42;
function leg(side: number) {
  const thigh = new Model(), calf = new Model(), boot = new Model();
  form(thigh, navy, [[-femur, 0.057, 0.065], [-0.3, 0.071, 0.081], [-0.109, 0.09, 0.104], [0.045, 0.083, 0.09]]);
  thigh.box(thigh.root, seam, side * 0.073, -0.199, 0, 0.027, 0.149, 0.109, 0.012);
  thigh.box(thigh.root, accent, side * 0.088, -0.142, 0, 0.006, 0.012, 0.077);
  oval(calf, seam, 0, 0, 0, 0.059, 0.075, 0.069);
  form(calf, navy, [[-shin, 0.044, 0.047], [-0.129, 0.067, 0.073, -0.016], [-0.01, 0.057, 0.062]]);
  form(calf, graphite, [[-shin, 0.058, 0.066], [-0.237, 0.067, 0.074, -0.009]]);
  form(calf, seam, [[-0.271, 0.069, 0.078, -0.009], [-0.243, 0.069, 0.078, -0.009]]);
  calf.box(calf.root, pearl, 0, -0.282, 0.065, 0.047, 0.014, 0.009);
  boot.box(boot.root, graphite, 0, -0.062, 0.054, 0.123, 0.047, 0.25, 0.022);
  oval(boot, seam, 0, -0.029, 0.068, 0.061, 0.047, 0.113);
  oval(boot, graphite, 0, 0, 0.005, 0.06, 0.071, 0.077);
  boot.box(boot.root, amber, 0, -0.043, -0.066, 0.072, 0.014, 0.011);
  const hip = thigh.bake(), knee = calf.bake(), ankle = boot.bake();
  knee.position.y = -femur;
  ankle.position.y = -shin;
  knee.add(ankle);
  hip.add(knee);
  hip.position.x = side * 0.087;
  return { hip, knee, ankle };
}

const target = new T.Vector3(), axis = new T.Vector3(0, 1, 0);
const orientation = new T.Quaternion(), sole = new T.Euler();

// Solve the two links in the plane from hip to footprint. Keep the boot
// oriented independently of the pelvis, including on a planted pivot.
function step({ hip, knee, ankle }: ReturnType<typeof leg>, hips: T.Group,
  foot: ReturnType<typeof footfall>, root: T.Group) {
  target.set(foot.x - root.position.x, foot.y, foot.z - root.position.z)
    .applyAxisAngle(axis, -root.rotation.y).sub(hips.position)
    .applyQuaternion(orientation.copy(hips.quaternion).invert()).sub(hip.position);
  const bend = (target.lengthSq() - femur * femur - shin * shin) / (2 * femur * shin);
  knee.rotation.x = Math.acos(T.MathUtils.clamp(bend, -1, 1));
  const tilt = Math.atan2(shin * Math.sin(knee.rotation.x), femur + shin * Math.cos(knee.rotation.x));
  hip.rotation.set(-Math.atan2(target.z, Math.hypot(target.x, target.y)) - tilt,
    0, Math.atan2(target.x, -target.y), "ZXY");
  orientation.copy(hips.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert();
  ankle.quaternion.setFromEuler(sole.set(foot.pitch, foot.yaw - root.rotation.y, 0, "YXZ")).premultiply(orientation);
}

export function createCrew() {
  const root = new T.Group();
  root.name = "Imani Vale";
  root.visible = false;
  const shadow = new Model();
  shadow.pool(root, 0, 0.73, 0, 0.017, 0.032, 1.04, 0.872).rotation.x = -Math.PI / 2;
  const hips = group(root, 0, 0, 0);
  const torso = uniform();
  hips.add(torso);
  const { head, lids } = portrait();
  head.position.y = 0.565;
  torso.add(head);
  const limbs = [-1, 1].map(side => {
    const sleeve = arm(side), trouser = leg(side);
    hips.add(trouser.hip);
    torso.add(sleeve.shoulder);
    const contact = shadow.pool(root, 0, 0.7, 0, 0.018, 0, 0.344, 0.611);
    contact.rotation.order = "YXZ";
    contact.rotation.x = -Math.PI / 2;
    return { side, contact, ...sleeve, ...trouser };
  });
  const routine = imaniRoutine();
  const nearby: ObjectInfo[] = [];
  const imani: ObjectInfo = {
    id: "imani", crew: true, name: root.name, description: "Imani Vale, survey analyst. The gold ring on her jacket is the survey team's insignia.",
    x: 0, y: 0.904, z: 0, width: 0.605, height: 1.815, depth: 0.475,
  };
  let last = 0, paused = 0, blend = 0, facing = 0, talking = false;
  return {
    root, nearby,
    get destination() { return routine.destination; },
    talkTo(player?: T.Vector3) {
      talking = !!player;
      if (player) facing = Math.atan2(player.x - imani.x, player.z - imani.z);
    },
    requestedDeck(aboard: boolean) {
      return !talking && !blend ? routine.requestedDeck(aboard) : undefined;
    },
    ride(destination: Room) {
      if (root.visible) routine.ride(destination);
    },
    update(room: Room, timeMs: number, reduced = false, playerAtLift = false) {
      // Pause only the actor's clock, including the lift request. Return
      // to the exact same stride before continuing the routine.
      const dt = Math.max(0, timeMs - last);
      last = timeMs;
      if (talking || blend > 0) paused += dt;
      blend = reduced ? Number(talking) : T.MathUtils.clamp(blend + (talking ? dt : -dt) / 390, 0, 1);
      const rest = blend * blend * (3 - 2 * blend);
      const pose = routine.update(room, timeMs - paused, playerAtLift);
      const walkingYaw = pose.yaw;
      const turnToPlayer = angleDelta(walkingYaw, facing);
      pose.yaw += turnToPlayer * rest;
      pose.pace *= 1 - rest;
      root.visible = pose.room === room;
      if (!root.visible) {
        nearby.length = 0;
        return pose;
      }
      root.position.set(pose.x, pose.inCabin ? 0.009 : 0, pose.z);
      root.rotation.y = pose.yaw;
      imani.x = pose.x;
      imani.z = pose.z;
      imani.angle = pose.yaw;
      nearby[0] = imani;
      const t = reduced ? 0 : timeMs * 0.001;
      const motion = bodyMotion({ ...pose, yaw: walkingYaw });
      const sway = motion.sway * (1 - rest), swing = motion.swing * (1 - rest);
      const turn = motion.turn * (1 - rest);
      const height = T.MathUtils.lerp(motion.height, 0.923, rest);
      const feet = limbs.map(({ side }) => {
        const foot = footfall(pose.time, side);
        if (!rest) return foot;
        // Step into the listening stance one foot at a time.
        const first = side === (turnToPlayer >= 0 ? 1 : -1);
        const step = T.MathUtils.smoothstep(blend, first ? 0 : 0.5, first ? 0.5 : 1);
        foot.x = T.MathUtils.lerp(foot.x, pose.x + side * 0.114 * Math.cos(facing), step);
        foot.z = T.MathUtils.lerp(foot.z, pose.z - side * 0.114 * Math.sin(facing), step);
        foot.y = T.MathUtils.lerp(foot.y, 0.086, step) + 0.04 * Math.sin(Math.PI * step) ** 2;
        foot.yaw += angleDelta(foot.yaw, facing + side * 0.09) * step;
        foot.pitch *= 1 - step;
        return foot;
      });
      hips.rotation.set(0, -swing * 0.095, 0.035 * sway);
      hips.position.set(0.031 * sway, height, 0);
      // Lower the pelvis just enough to reach both contacts during long steps.
      for (const [i, { hip }] of limbs.entries()) {
        target.copy(hip.position).applyQuaternion(hips.quaternion);
        const dy = target.y;
        target.add(hips.position).applyAxisAngle(axis, pose.yaw).add(root.position);
        const reach = (femur + shin - 0.003) ** 2 - (feet[i].x - target.x) ** 2 - (feet[i].z - target.z) ** 2;
        hips.position.y = Math.min(hips.position.y, feet[i].y - dy + Math.sqrt(Math.max(0, reach)));
      }
      torso.rotation.set(0.048 * pose.pace, swing * 0.201 + 0.14 * turn, -0.063 * sway - 0.069 * turn * pose.pace);
      torso.scale.y = 1 + 0.004 * Math.sin(t * 2.4);
      head.rotation.y = 0.38 * turn - swing * 0.091 + (1 - pose.pace) * Math.sin(t * 1.45) * (0.14 - 0.11 * rest);
      head.rotation.x = -0.034 + Math.sin(t * 1.74) * 0.028 - 0.014 * sway * sway;
      head.rotation.z = 0.022 * sway;
      lids.scale.y = 1 - 0.935 * Math.max(0, 1 - Math.abs(t % 4.3 - 2.14) * 12);
      for (const [i, limb] of limbs.entries()) {
        const { side, shoulder, elbow, contact } = limb;
        const foot = feet[i];
        step(limb, hips, foot, root);
        contact.position.set(foot.x - pose.x + 0.047 * Math.sin(foot.yaw), 0.018,
          foot.z - pose.z + 0.047 * Math.cos(foot.yaw)).applyAxisAngle(axis, -pose.yaw);
        contact.rotation.y = foot.yaw - pose.yaw;
        contact.material.opacity = Math.max(0.12, 0.74 - (foot.y - 0.086) * 4.5);
        shoulder.rotation.set(0.091 + side * 0.345 * swing, 0, side * 0.126 - 0.039 * sway);
        elbow.rotation.set(-0.229 - 0.14 * pose.pace - 0.132 * side * (0.41 * sway - swing), 0, -side * 0.157);
      }
      return pose;
    },
  };
}
