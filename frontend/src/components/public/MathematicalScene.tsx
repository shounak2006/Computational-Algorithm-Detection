import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";

type MathematicalSceneProps = {
  fallback: ReactNode;
};

type SceneResources = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  surface: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  particles: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  rings: THREE.Group;
  animationFrame: number;
};

function createSurfaceGeometry(time: number): THREE.BufferGeometry {
  const columns = 100;
  const rows = 72;
  const positions = new Float32Array((columns + 1) * (rows + 1) * 3);
  const indices: number[] = [];

  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      const v = row / rows;
      const x = (u - 0.5) * 5.6;
      const z = (v - 0.5) * 4.5;

      const wave =
        Math.sin(x * 1.25 + time) *
        Math.cos(z * 1.15 - time * 0.35) *
        0.42;

      const centralRise =
        Math.exp(-(x * x + z * z) * 0.22) * 0.72;

      const index = (row * (columns + 1) + column) * 3;

      positions[index] = x;
      positions[index + 1] = wave + centralRise;
      positions[index + 2] = z;
    }
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = row * (columns + 1) + column;
      const b = a + 1;
      const c = a + columns + 1;
      const d = c + 1;

      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);

  return geometry;
}

function updateSurface(
  geometry: THREE.BufferGeometry,
  time: number,
): void {
  const position = geometry.getAttribute("position") as THREE.BufferAttribute;
  const columns = 100;
  const rows = 72;

  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const index = row * (columns + 1) + column;
      const x = (column / columns - 0.5) * 5.6;
      const z = (row / rows - 0.5) * 4.5;

      const wave =
        Math.sin(x * 1.25 + time) *
        Math.cos(z * 1.15 - time * 0.35) *
        0.42;

      const centralRise =
        Math.exp(-(x * x + z * z) * 0.22) * 0.72;

      position.setY(index, wave + centralRise);
    }
  }

  position.needsUpdate = true;
}

function createParticles(): THREE.Points<
  THREE.BufferGeometry,
  THREE.PointsMaterial
> {
  const count = 520;
  const positions = new Float32Array(count * 3);

  for (let index = 0; index < count; index += 1) {
    const angle = index * 2.399963;
    const radius = 0.6 + (index % 37) / 37 * 2.8;

    positions[index * 3] = Math.cos(angle) * radius;
    positions[index * 3 + 1] = Math.sin(angle * 1.7) * 0.7;
    positions[index * 3 + 2] = Math.sin(angle) * radius * 0.72;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3),
  );

  const material = new THREE.PointsMaterial({
    color: 0x8ceee0,
    size: 0.018,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    sizeAttenuation: true,
  });

  return new THREE.Points(geometry, material);
}

function createRings(): THREE.Group {
  const group = new THREE.Group();

  const ringDefinitions = [
    { radius: 1.5, color: 0x69e4d2, opacity: 0.38 },
    { radius: 2.05, color: 0x9d91ff, opacity: 0.3 },
    { radius: 2.65, color: 0x70cde9, opacity: 0.2 },
  ];

  for (const definition of ringDefinitions) {
    const geometry = new THREE.TorusGeometry(
      definition.radius,
      0.006,
      8,
      180,
    );

    const material = new THREE.MeshBasicMaterial({
      color: definition.color,
      transparent: true,
      opacity: definition.opacity,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(geometry, material);
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);
  }

  group.rotation.x = 0.35;
  group.rotation.z = -0.25;

  return group;
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
      child.geometry.dispose();

      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      for (const material of materials) {
        material.dispose();
      }
    }
  });
}

export function MathematicalScene({
  fallback,
}: MathematicalSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    let resources: SceneResources | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let readyFrame = 0;
    let disposed = false;
    let reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let pointerX = 0;
    let pointerY = 0;
    let currentPointerX = 0;
    let currentPointerY = 0;
    let elapsed = 0;
    let previousTime = 0;

    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;

      if (resources) {
        window.cancelAnimationFrame(resources.animationFrame);
        resources.animationFrame = 0;
        previousTime = 0;
        renderFrame(performance.now());
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const bounds = container.getBoundingClientRect();

      pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.7;
      pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.4;
    };

    const handlePointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };

    const renderFrame = (timestamp: number) => {
      if (!resources || disposed) {
        return;
      }

      const delta = previousTime
        ? Math.min((timestamp - previousTime) / 1000, 0.05)
        : 0;

      previousTime = timestamp;

      if (!reducedMotion) {
        elapsed += delta;
      }

      currentPointerX += (pointerX - currentPointerX) * 0.035;
      currentPointerY += (pointerY - currentPointerY) * 0.035;

      updateSurface(resources.surface.geometry, elapsed);

      resources.surface.rotation.y = currentPointerX * 0.2;
      resources.surface.rotation.x = currentPointerY * 0.12;

      resources.particles.rotation.y = elapsed * 0.035;
      resources.rings.rotation.y = elapsed * 0.055;
      resources.rings.rotation.x = 0.35 + currentPointerY * 0.12;

      resources.renderer.render(resources.scene, resources.camera);

      if (!reducedMotion) {
        resources.animationFrame = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();

      if (resources) {
        window.cancelAnimationFrame(resources.animationFrame);
        resources.animationFrame = 0;
      }

      setReady(false);
    };

    const cleanup = () => {
      disposed = true;

      window.cancelAnimationFrame(readyFrame);
      readyFrame = 0;

      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }

      if (resources) {
        window.cancelAnimationFrame(resources.animationFrame);

        disposeObject(resources.surface);
        disposeObject(resources.particles);
        disposeObject(resources.rings);

        resources.renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
        resources.renderer.dispose();
        resources.renderer.domElement.remove();
        resources = null;
      }

      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      motionQuery.removeEventListener("change", handleMotionChange);
    };

    try {
      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(0, 3.6, 8.6);
      camera.lookAt(0, 0.1, 0);

      const surfaceGeometry = createSurfaceGeometry(0);

      const surfaceMaterial = new THREE.MeshBasicMaterial({
        color: 0x71e2d5,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });

      const surface = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
      surface.position.y = -0.25;
      scene.add(surface);

      const particles = createParticles();
      scene.add(particles);

      const rings = createRings();
      rings.position.y = 0.15;
      scene.add(rings);


      const canvas = renderer.domElement;
      canvas.setAttribute("aria-hidden", "true");
      canvas.className = "pm-three-canvas";
      canvas.addEventListener("webglcontextlost", handleContextLost);
      container.appendChild(canvas);

      resources = {
        renderer,
        scene,
        camera,
        surface,
        particles,
        rings,
        animationFrame: 0,
      };

      const resize = () => {
        if (!resources || disposed) {
          return;
        }

        const width = Math.max(container.clientWidth, 1);
        const height = Math.max(container.clientHeight, 1);

        resources.camera.aspect = width / height;
        resources.camera.updateProjectionMatrix();
        resources.renderer.setSize(width, height, false);
        resources.renderer.render(resources.scene, resources.camera);
      };

      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);

      container.addEventListener("pointermove", handlePointerMove);
      container.addEventListener("pointerleave", handlePointerLeave);
      motionQuery.addEventListener("change", handleMotionChange);

      resize();
      renderFrame(performance.now());

      readyFrame = window.requestAnimationFrame(() => {
        if (!disposed) {
          setReady(true);
        }
      });

      return cleanup;
    } catch {
      cleanup();
      return cleanup;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="pm-three-scene"
      data-ready={ready}
      role="img"
      aria-label="Abstract mathematical network visualization with an animated three-dimensional surface"
    >
      <div className="pm-three-fallback" aria-hidden="true">
        {fallback}
      </div>
    </div>
  );
}