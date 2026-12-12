"use client";
import { useEffect, useRef, useState } from "react";
import { PartArt } from "@/components/illustrations/part-art";

/** مشهد ثلاثي الأبعاد تفاعلي: هوب فرامل مع كاليبر وترس — يمكن تدويره بالسحب */
export function ThreeShowcase({ className }: { className?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      try {
        const THREE = await import("three");
        const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
        const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(host.clientWidth, host.clientHeight);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        host.appendChild(renderer.domElement);
        renderer.domElement.style.touchAction = "pan-y";

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;

        const camera = new THREE.PerspectiveCamera(35, host.clientWidth / host.clientHeight, 0.1, 100);
        camera.position.set(0, 1.6, 7.4);

        const key = new THREE.DirectionalLight(0xffffff, 1.6);
        key.position.set(4, 6, 5);
        scene.add(key);
        const rim = new THREE.PointLight(0xf2a33a, 30, 20);
        rim.position.set(-4, 1, -3);
        scene.add(rim);
        scene.add(new THREE.HemisphereLight(0xdde6f5, 0x0a1430, 0.6));

        const group = new THREE.Group();
        scene.add(group);

        const steel = new THREE.MeshStandardMaterial({ color: 0xd9dee8, metalness: 0.95, roughness: 0.28 });
        const darkSteel = new THREE.MeshStandardMaterial({ color: 0x5b6577, metalness: 0.9, roughness: 0.45 });
        const hole = new THREE.MeshStandardMaterial({ color: 0x151b26, metalness: 0.4, roughness: 0.8 });
        const gold = new THREE.MeshStandardMaterial({ color: 0xf2a33a, metalness: 0.55, roughness: 0.3 });

        // القرص
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 96), steel);
        disc.rotation.x = Math.PI / 2;
        group.add(disc);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.5, 64), darkSteel);
        hat.rotation.x = Math.PI / 2;
        hat.position.z = 0.2;
        group.add(hat);
        const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.52, 32), hole);
        bore.rotation.x = Math.PI / 2;
        bore.position.z = 0.22;
        group.add(bore);
        const holeGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.22, 16);
        for (let ring = 0; ring < 2; ring++) {
          const count = 18;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + ring * (Math.PI / count);
            const r = 1.18 + ring * 0.28;
            const h = new THREE.Mesh(holeGeo, hole);
            h.rotation.x = Math.PI / 2;
            h.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.005);
            group.add(h);
          }
        }
        const lugGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.52, 16);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const lug = new THREE.Mesh(lugGeo, hole);
          lug.rotation.x = Math.PI / 2;
          lug.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.23);
          group.add(lug);
        }

        // الكاليبر
        const caliper = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.5, 0.62, 6, 0.18), gold);
        caliper.position.set(1.55, 0.55, 0.08);
        caliper.rotation.z = -0.35;
        group.add(caliper);

        // الترس
        const shape = new THREE.Shape();
        const teeth = 16;
        const ro = 0.75;
        const ri = 0.6;
        for (let i = 0; i < teeth; i++) {
          const step = (Math.PI * 2) / teeth;
          const a = i * step;
          const pts = [
            [ri, a - step * 0.5],
            [ri, a - step * 0.25],
            [ro, a - step * 0.14],
            [ro, a + step * 0.14],
            [ri, a + step * 0.25],
          ];
          pts.forEach(([r, ang], k) => {
            const x = Math.cos(ang) * r;
            const y = Math.sin(ang) * r;
            if (i === 0 && k === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
          });
        }
        shape.closePath();
        const holePath = new THREE.Path();
        holePath.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
        shape.holes.push(holePath);
        const gearGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 });
        gearGeo.center();
        const gear = new THREE.Mesh(gearGeo, gold);
        gear.position.set(-2.15, -1.05, -0.6);
        scene.add(gear);

        const floorGeo = new THREE.CircleGeometry(2.6, 64);
        const floorMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -2.1;
        floor.scale.set(1, 0.6, 1);
        scene.add(floor);

        group.rotation.set(-0.25, 0.55, 0);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.6;
        controls.minPolarAngle = Math.PI / 3;
        controls.maxPolarAngle = Math.PI / 1.7;

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) controls.autoRotate = false;

        let visible = true;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(host);

        const clock = new THREE.Clock();
        let raf = 0;
        const tick = () => {
          raf = requestAnimationFrame(tick);
          if (!visible) return;
          const t = clock.getElapsedTime();
          if (!reduce) {
            gear.rotation.z = t * 0.6;
            gear.position.y = -1.05 + Math.sin(t * 1.2) * 0.08;
            group.position.y = Math.sin(t * 0.9) * 0.06;
          }
          controls.update();
          renderer.render(scene, camera);
        };
        tick();

        const onResize = () => {
          const w = host.clientWidth;
          const h = host.clientHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        const ro2 = new ResizeObserver(onResize);
        ro2.observe(host);

        cleanup = () => {
          cancelAnimationFrame(raf);
          io.disconnect();
          ro2.disconnect();
          controls.dispose();
          scene.traverse((o) => {
            const m = o as import("three").Mesh;
            if (m.geometry) m.geometry.dispose();
          });
          [steel, darkSteel, hole, gold, floorMat].forEach((m) => m.dispose());
          envTex.dispose();
          pmrem.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={mount} className={className} aria-label="نموذج ثلاثي الأبعاد لهوب فرامل — اسحب للتدوير" role="img">
      {failed && <PartArt name="brake-disc" float className="size-full" />}
    </div>
  );
}
