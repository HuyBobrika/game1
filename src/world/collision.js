import { Box3, DoubleSide, Line3, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { PLAYER as P } from '../config.js';

const AROUND = [[0, 0], [0.18, 0], [-0.18, 0], [0, 0.18], [0, -0.18]];

export function createCollider(geometry) {
  const bvh = new MeshBVH(geometry);
  const seg = new Line3(), box = new Box3(), ray = new Ray();
  const a = new Vector3(), b = new Vector3();
  const cast = (p, dx, dz, up, step = P.step) => {
    ray.origin.set(p.x + dx, p.y + step + 0.01, p.z + dz);
    ray.direction.set(0, up, 0);
    return bvh.raycastFirst(ray, DoubleSide);
  };
  return {
    bvh,
    // выталкивает капсулу из стен только по горизонтали; низ капсулы поднят на высоту ступени
    push(p, height, step = P.step) {
      const r = P.radius;
      seg.start.set(p.x, p.y + step + r, p.z);
      seg.end.set(p.x, Math.max(p.y + height - r, seg.start.y), p.z);
      box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end).expandByScalar(r);
      bvh.shapecast({
        intersectsBounds: bounds => bounds.intersectsBox(box),
        intersectsTriangle: tri => {
          const d = tri.closestPointToSegment(seg, a, b);
          if (d >= r || d < 1e-6) return;
          b.sub(a).multiplyScalar((r - d) / d).setY(0);
          seg.start.add(b); seg.end.add(b);
        }
      });
      p.x = seg.start.x; p.z = seg.start.z;
    },
    floor(p, step) {
      let best = -Infinity;
      for (const [x, z] of AROUND) best = Math.max(best, cast(p, x, z, -1, step)?.point.y ?? -Infinity);
      return best;
    },
    ceiling(p) {
      let best = Infinity;
      for (const [x, z] of AROUND) best = Math.min(best, (cast(p, x, z, 1)?.point.y ?? Infinity) - p.y);
      return best;
    }
  };
}
