/* ------------------------------------------------------------------ */
/* Winter 3D item showcase — one item at a time, user-driven rotation */
/* (drei OrbitControls), no constant spinning unless the user asks.   */
/* ------------------------------------------------------------------ */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei';
import { getItemCanvas, getItemDef } from '../lib/pixel';

function ItemMesh({ id, reduced }: { id: string; reduced: boolean }) {
  const def = getItemDef(id);
  const group = useRef<THREE.Group>(null);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(getItemCanvas(id));
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return t;
  }, [id]);
  const texBack = useMemo(() => {
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = -1;
    t.needsUpdate = true;
    return t;
  }, [tex]);

  useFrame(({ clock }) => {
    if (group.current && !reduced) {
      group.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.05;
    }
  });

  if (def.kind === 'block') {
    return (
      <group ref={group}>
        <mesh castShadow>
          <boxGeometry args={[1.8, 1.8, 1.8]} />
          <meshStandardMaterial map={tex} roughness={0.5} metalness={0.02} />
        </mesh>
      </group>
    );
  }
  // flat sprite item: textured box, back face un-mirrored
  const mats = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.8 });
    const front = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, alphaTest: 0.05 });
    const back = new THREE.MeshStandardMaterial({ map: texBack, transparent: true, roughness: 0.45, alphaTest: 0.05 });
    return [edge, edge, edge, edge, front, back];
  }, [tex, texBack]);
  return (
    <group ref={group}>
      <mesh material={mats} castShadow>
        <boxGeometry args={[2.15, 2.15, 0.14]} />
      </mesh>
    </group>
  );
}

export default function ItemShowcase({ itemId, autoRotate, reduced }: {
  itemId: string;
  autoRotate: boolean;
  reduced: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [3.4, 2.1, 4.6], fov: 38 }}
      gl={{ antialias: true, alpha: true }}
      performance={{ min: 0.5 }}
    >
      <ambientLight intensity={0.55} color="#bcd6ff" />
      <directionalLight position={[4, 6, 3]} intensity={2.4} color="#ffe3b3" castShadow />
      <directionalLight position={[-4, 3, -3]} intensity={1.3} color="#7fb8ff" />
      <pointLight position={[0, 1.5, 4]} intensity={6} color="#d9efff" distance={12} />
      <ItemMesh id={itemId} reduced={reduced} />
      {/* snowy pedestal */}
      <mesh position={[0, -1.12, 0]} receiveShadow>
        <cylinderGeometry args={[1.55, 1.75, 0.28, 28]} />
        <meshStandardMaterial color="#33465e" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.94, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 0.1, 28]} />
        <meshStandardMaterial color="#eef5fb" roughness={0.95} />
      </mesh>
      <ContactShadows position={[0, -1.28, 0]} opacity={0.55} scale={10} blur={2.6} far={3.2} color="#04070d" />
      {!reduced && <Sparkles count={46} scale={[6, 3.6, 6]} size={2.2} speed={0.25} opacity={0.5} color="#bfe3ff" />}
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={3}
        maxDistance={8.5}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.68}
        autoRotate={autoRotate && !reduced}
        autoRotateSpeed={1.7}
        target={[0, 0.1, 0]}
      />
    </Canvas>
  );
}
