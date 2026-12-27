import * as THREE from 'three';

/**
 * Creates a smooth rounded-rectangle 2D shape centered at (0, 0).
 */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * Creates a beveled rounded monolith slab geometry (Chawan-style tactile stoneware feel).
 */
export function createRoundedSlabGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  bevelSize = 0.025
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/**
 * Creates a crisp rectangular hairline border LineLoop centered at (0, 0, z).
 */
export function createRectBorderLoop(
  width: number,
  height: number,
  color: number,
  opacity = 0.45,
  z = 0
): THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial> {
  const hw = width / 2;
  const hh = height / 2;
  const pts = [
    new THREE.Vector3(-hw, -hh, z),
    new THREE.Vector3(hw, -hh, z),
    new THREE.Vector3(hw, hh, z),
    new THREE.Vector3(-hw, hh, z),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  return new THREE.LineLoop(geo, mat);
}

/**
 * Generates deterministic pseudo-random numbers in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converts spherical lat/lon degrees to a 3D point on a sphere of given radius.
 */
export function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Creates a smooth elevated arc between two points on a sphere (BFCM globe data arcs).
 */
export function createGlobeArcCurve(
  a: THREE.Vector3,
  b: THREE.Vector3,
  globeRadius: number,
  altitude = 0.55
): THREE.QuadraticBezierCurve3 {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dist = a.distanceTo(b);
  mid.normalize().multiplyScalar(globeRadius + altitude + dist * 0.22);
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}

/**
 * Creates a subtle floating star/dust particle cloud centered at (0, 0, 0).
 */
export function createDustField(
  count: number,
  spread: [number, number, number],
  color: number,
  size = 0.08,
  opacity = 0.45,
  seed = 42
): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
  const rng = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * spread[0];
    positions[i * 3 + 1] = (rng() - 0.5) * spread[1];
    positions[i * 3 + 2] = (rng() - 0.5) * spread[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity,
    sizeAttenuation: true,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}
