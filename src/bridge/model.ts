import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function texture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function group(parent: T.Object3D, x: number, y: number, z: number) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function decal(parent: T.Object3D, map: T.Texture, x: number, y: number,
  z: number, w: number, h: number) {
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
  );
  plane.position.set(x, y, z);
  parent.add(plane);
  return plane;
}

// Assemble parts in local coordinates, then bake the static colored surfaces
// into two draw calls. Textures and interactive anchors remain independent.
export class Model {
  readonly root = new T.Group();
  private hull = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x3e4c5e, shininess: 48 });
  private luminous = new T.MeshBasicMaterial({ vertexColors: true });
  private glow = texture(128, 128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.32, "#ffffff66");
    gradient.addColorStop(1, "#ffffff00");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
  });

  part(parent: T.Object3D, color: number, x: number, y: number, z: number,
    geometry: T.BufferGeometry, lit = false) {
    const mesh = new T.Mesh(geometry, lit ? this.luminous : this.hull);
    const rgb = new T.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  box(parent: T.Object3D, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, bevel = 0) {
    const geometry = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d);
    return this.part(parent, color, x, y, z, geometry);
  }

  strip(parent: T.Object3D, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number) {
    return this.part(parent, color, x, y, z, new T.BoxGeometry(w, h, d), true);
  }

  pool(parent: T.Object3D, color: number, opacity: number, x: number, y: number, z: number,
    w: number, h: number) {
    const plane = decal(parent, this.glow, x, y, z, w, h);
    Object.assign(plane.material, { transparent: true, opacity, depthWrite: false });
    if (color) plane.material.blending = T.AdditiveBlending;
    plane.material.color.setHex(color);
    return plane;
  }

  bake() {
    this.root.updateMatrixWorld();
    for (const material of [this.hull, this.luminous]) {
      const parts: T.Mesh[] = [];
      this.root.traverse((obj) => {
        if (obj instanceof T.Mesh && obj.material === material) parts.push(obj);
      });
      if (!parts.length) continue;
      const geometry = mergeGeometries(parts.map((mesh) => {
        mesh.removeFromParent();
        const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
        return geo.applyMatrix4(mesh.matrixWorld);
      }));
      this.root.add(new T.Mesh(geometry, material));
    }
    return this.root;
  }
}
