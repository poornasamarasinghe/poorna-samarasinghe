'use client';

import { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Projected {
  x: number;
  y: number;
  z: number;
  scale: number;
}

const PHI = (1 + Math.sqrt(5)) / 2;

const RAW_VERTICES: Vec3[] = [
  { x: -1, y: PHI, z: 0 },
  { x: 1, y: PHI, z: 0 },
  { x: -1, y: -PHI, z: 0 },
  { x: 1, y: -PHI, z: 0 },
  { x: 0, y: -1, z: PHI },
  { x: 0, y: 1, z: PHI },
  { x: 0, y: -1, z: -PHI },
  { x: 0, y: 1, z: -PHI },
  { x: PHI, y: 0, z: -1 },
  { x: PHI, y: 0, z: 1 },
  { x: -PHI, y: 0, z: -1 },
  { x: -PHI, y: 0, z: 1 },
].map((v) => {
  const len = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / len, y: v.y / len, z: v.z / len };
});

const ICOSAHEDRON_FACES: [number, number, number][] = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
];

const rotateVec = (p: Vec3, rx: number, ry: number, rz: number): Vec3 => {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = p.y * cx - p.z * sx;
  const z1 = p.y * sx + p.z * cx;

  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = p.x * cy + z1 * sy;
  const z2 = -p.x * sy + z1 * cy;

  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return {
    x: x2 * cz - y1 * sz,
    y: x2 * sz + y1 * cz,
    z: z2,
  };
};

const sub = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});

const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

const normalize = (v: Vec3): Vec3 => {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function Scroll3DObject() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const ringSegments = 72;
    const ringA: Vec3[] = [];
    const ringB: Vec3[] = [];
    for (let i = 0; i < ringSegments; i++) {
      const a = (i / ringSegments) * Math.PI * 2;
      ringA.push({ x: Math.cos(a) * 1.48, y: 0, z: Math.sin(a) * 1.48 });
      ringB.push({
        x: Math.cos(a) * 1.72,
        y: Math.sin(a) * 1.72 * 0.82,
        z: Math.sin(a) * 1.72 * 0.57,
      });
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let targetScroll = 0;
    let smoothScroll = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;

    const updateScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };
    updateScroll();

    const onMouseMove = (e: MouseEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const lightDir = normalize({ x: -0.45, y: -0.65, z: -0.6 });
    const startTime = performance.now();
    let rafId = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden) return;

      const elapsed = (performance.now() - startTime) / 1000;
      smoothScroll = lerp(smoothScroll, targetScroll, 0.08);
      smoothPointerX = lerp(smoothPointerX, pointerX, 0.06);
      smoothPointerY = lerp(smoothPointerY, pointerY, 0.06);

      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      const isDesktop = width >= 768;
      // Keep sculpture gently tucked to peripheral stage so body text stays ultra clean
      const centerX = isDesktop
        ? width * (0.78 - Math.sin(smoothScroll * Math.PI) * 0.56)
        : width * 0.5;
      const centerY =
        height * (0.48 + Math.sin(smoothScroll * Math.PI * 2) * 0.1);

      const radius = isDesktop ? 135 : 78;
      const fov = isDesktop ? 620 : 440;
      const cameraZ = 480 - Math.sin(smoothScroll * Math.PI) * 90;

      const rx =
        smoothScroll * Math.PI * 2.5 + smoothPointerY * 0.22 + elapsed * 0.1;
      const ry =
        smoothScroll * Math.PI * 3.8 + smoothPointerX * 0.3 + elapsed * 0.16;
      const rz = smoothScroll * Math.PI * 1.2;

      const project = (v: Vec3): Projected => {
        const zDepth = Math.max(90, cameraZ + v.z);
        const scale = fov / zDepth;
        return {
          x: centerX + v.x * scale,
          y: centerY + v.y * scale,
          z: v.z,
          scale,
        };
      };

      // Subtle atmospheric halo behind the 3D crystal
      const halo = ctx.createRadialGradient(
        centerX,
        centerY,
        radius * 0.2,
        centerX,
        centerY,
        radius * 2.4
      );
      halo.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
      halo.addColorStop(0.5, 'rgba(168, 85, 247, 0.06)');
      halo.addColorStop(1, 'rgba(3, 7, 18, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Rotate and project outer gyroscopic rings
      const drawRing = (
        pts: Vec3[],
        rrx: number,
        rry: number,
        rrz: number,
        rgb: [number, number, number]
      ) => {
        const projected = pts.map((p) => {
          const rot = rotateVec(
            { x: p.x * radius, y: p.y * radius, z: p.z * radius },
            rrx,
            rry,
            rrz
          );
          return project(rot);
        });

        for (let i = 0; i < projected.length; i++) {
          const a = projected[i];
          const b = projected[(i + 1) % projected.length];
          const avgZ = (a.z + b.z) * 0.5;
          const depth = Math.min(1, Math.max(0.15, 1 - (avgZ + 220) / 440));
          ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(
            0.08 +
            depth * 0.28
          ).toFixed(3)})`;
          ctx.lineWidth = 0.8 + depth * 1.1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      };

      drawRing(
        ringA,
        rx * 0.7 + 0.55,
        ry * 0.9,
        rz * 0.5,
        [129, 140, 248]
      );
      drawRing(
        ringB,
        -rx * 0.55 + 1.1,
        ry * 0.65,
        -rz * 0.8,
        [217, 70, 239]
      );

      // Rotate icosahedron vertices (scroll-driven subtle faceted expansion)
      const expand = 1 + Math.sin(smoothScroll * Math.PI) * 0.14;
      const worldVerts = RAW_VERTICES.map((v) =>
        rotateVec(
          { x: v.x * radius * expand, y: v.y * radius * expand, z: v.z * radius * expand },
          rx,
          ry,
          rz
        )
      );
      const projVerts = worldVerts.map(project);

      // Compute depth & lighting for each triangular glass facet
      const faces = ICOSAHEDRON_FACES.map(([i0, i1, i2], idx) => {
        const v0 = worldVerts[i0];
        const v1 = worldVerts[i1];
        const v2 = worldVerts[i2];
        const p0 = projVerts[i0];
        const p1 = projVerts[i1];
        const p2 = projVerts[i2];

        const normal = normalize(cross(sub(v1, v0), sub(v2, v0)));
        const avgZ = (v0.z + v1.z + v2.z) / 3;
        const isFront = normal.z < 0;
        const diffuse = Math.max(
          0,
          normal.x * lightDir.x + normal.y * lightDir.y + normal.z * lightDir.z
        );

        return { p0, p1, p2, avgZ, isFront, diffuse, idx };
      });

      // Painter's algorithm: back-to-front
      faces.sort((a, b) => b.avgZ - a.avgZ);

      for (const face of faces) {
        const { p0, p1, p2, isFront, diffuse, idx } = face;
        const shift = (idx / faces.length + smoothScroll * 0.5) % 1;

        const baseR = Math.round(lerp(49, 126, shift));
        const baseG = Math.round(lerp(46, 34, shift));
        const baseB = Math.round(lerp(129, 206, shift));

        const fillAlpha = isFront ? 0.12 + diffuse * 0.24 : 0.04;
        const strokeAlpha = isFront ? 0.22 + diffuse * 0.38 : 0.07;

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();

        ctx.fillStyle = `rgba(${baseR}, ${baseG}, ${baseB}, ${fillAlpha.toFixed(
          3
        )})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(196, 181, 253, ${strokeAlpha.toFixed(3)})`;
        ctx.lineWidth = isFront ? 1.1 : 0.65;
        ctx.stroke();
      }
    };

    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[1] opacity-35 md:opacity-55"
    />
  );
}
