import { useRef, useState, Suspense, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, useCursor, Html } from '@react-three/drei';
import * as THREE from 'three';
import useImageViewerStore from '../store/useImageViewerStore';
import useAppStore from '../store/useAppStore';

export const MOCKUPS = [
    { url: '/images/mockups/1.jpg', label: 'BILLBOARD', desc: 'Digital Mall Display', aspect: 1024 / 697 },
    { url: '/images/mockups/2.jpg', label: 'CALENDAR', desc: 'Wall Calendar 2025', aspect: 1024 / 683 },
    { url: '/images/mockups/3.jpg', label: 'BRAND IDENTITY', desc: 'Complete Collateral', aspect: 4 / 3 },
    { url: '/images/mockups/4.jpg', label: 'TABLET UI', desc: 'iPad Website Preview', aspect: 1024 / 576 },
    { url: '/images/mockups/5.jpg', label: 'MOBILE APP', desc: 'iPhone App Screens', aspect: 1024 / 683 },
];

// ─── Rotating circular pedestal ───
function Pedestal() {
    const outerRef = useRef();
    const ringRef = useRef();
    const innerRef = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (outerRef.current) outerRef.current.rotation.y = t * 0.15;
        if (ringRef.current) {
            ringRef.current.rotation.y = -t * 0.25;
            ringRef.current.material.opacity = 0.06 + Math.sin(t * 0.8) * 0.03;
        }
        if (innerRef.current) {
            innerRef.current.material.opacity = 0.04 + Math.sin(t * 0.5) * 0.02;
        }
    });

    return (
        <group position={[0, -2.2, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[2.8, 3.2, 0.08, 64]} />
                <meshPhysicalMaterial
                    color="#0f0c08"
                    roughness={0.1}
                    metalness={0.95}
                    emissive="#d4ad7d"
                    emissiveIntensity={0.04}
                    clearcoat={1}
                    clearcoatRoughness={0.05}
                />
            </mesh>
            <mesh ref={outerRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
                <ringGeometry args={[2.7, 2.85, 128]} />
                <meshBasicMaterial color="#ffd48a" transparent opacity={0.15} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
                <ringGeometry args={[3.2, 3.35, 128]} />
                <meshBasicMaterial color="#d4ad7d" transparent opacity={0.06} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh ref={innerRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
                <circleGeometry args={[2.5, 64]} />
                <meshBasicMaterial color="#ffd48a" transparent opacity={0.04} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
        </group>
    );
}

// ─── Spotlight cone from above ───
function SpotlightCone() {
    const coneRef = useRef();
    useFrame((state) => {
        if (coneRef.current) coneRef.current.material.opacity = 0.02 + Math.sin(state.clock.elapsedTime * 0.4) * 0.008;
    });
    return (
        <mesh ref={coneRef} position={[0, 2, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[3.5, 6, 64, 1, true]} />
            <meshBasicMaterial color="#ffd48a" transparent opacity={0.025} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
    );
}

// ─── Floating dust particles ───
function SpotlightDust() {
    const pointsRef = useRef();
    const count = 80;
    const { positions, data } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const data = [];
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * 2.5;
            positions[i * 3] = Math.cos(angle) * radius;
            positions[i * 3 + 1] = Math.random() * 4 - 1;
            positions[i * 3 + 2] = Math.sin(angle) * radius;
            data.push({ speed: 0.1 + Math.random() * 0.3, offset: Math.random() * Math.PI * 2, drift: (Math.random() - 0.5) * 0.005 });
        }
        return { positions, data };
    }, []);

    useFrame((state) => {
        if (!pointsRef.current) return;
        const pos = pointsRef.current.geometry.attributes.position.array;
        const t = state.clock.elapsedTime;
        for (let i = 0; i < count; i++) {
            const d = data[i];
            pos[i * 3] += Math.sin(t * d.speed + d.offset) * 0.003;
            pos[i * 3 + 1] += d.drift;
            pos[i * 3 + 2] += Math.cos(t * d.speed * 0.7 + d.offset) * 0.003;
            if (pos[i * 3 + 1] > 4 || pos[i * 3 + 1] < -2) pos[i * 3 + 1] = (Math.random() - 0.3) * 4;
        }
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" array={positions} count={count} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial color="#ffd48a" size={0.025} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
        </points>
    );
}

// ─── Material for mockup images ───
function MockupMaterial({ url, materialRef }) {
    const texture = useTexture(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    return (
        <meshPhysicalMaterial
            ref={materialRef}
            map={texture}
            emissiveMap={texture}
            emissive="white"
            emissiveIntensity={0.2}
            side={THREE.DoubleSide}
            roughness={0.03}
            metalness={0.1}
            clearcoat={1.0}
            clearcoatRoughness={0.01}
            envMapIntensity={3.5}
            transparent
        />
    );
}

// ─── Main showcase mockup (large, center) ───
function MainMockup({ mockup, onOpen }) {
    const groupRef = useRef();
    const meshRef = useRef();
    const materialRef = useRef();
    const frameRef = useRef();
    const [hovered, setHovered] = useState(false);
    const entranceRef = useRef(0);
    const prevUrl = useRef(mockup.url);
    const transitionRef = useRef(1);

    useCursor(hovered);

    if (prevUrl.current !== mockup.url) {
        prevUrl.current = mockup.url;
        transitionRef.current = 0;
    }

    // Compute dimensions from aspect ratio — max width 5, max height 3.5
    const maxW = 5;
    const maxH = 3.5;
    let imgW, imgH;
    if (mockup.aspect >= 1) {
        imgW = maxW;
        imgH = maxW / mockup.aspect;
        if (imgH > maxH) { imgH = maxH; imgW = maxH * mockup.aspect; }
    } else {
        imgH = maxH;
        imgW = maxH * mockup.aspect;
        if (imgW > maxW) { imgW = maxW; imgH = maxW / mockup.aspect; }
    }

    const frameW = imgW + 0.25;
    const frameH = imgH + 0.25;

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        entranceRef.current = Math.min(entranceRef.current + delta * 1.5, 1);
        const ease = 1 - Math.pow(1 - entranceRef.current, 4);

        transitionRef.current = Math.min(transitionRef.current + delta * 3, 1);
        const tEase = 1 - Math.pow(1 - transitionRef.current, 3);

        const floatY = Math.sin(state.clock.elapsedTime * 0.5) * 0.06;
        groupRef.current.position.y = THREE.MathUtils.lerp(-3, 0, ease) + floatY;
        groupRef.current.scale.setScalar(THREE.MathUtils.lerp(0.3, 1, ease) * THREE.MathUtils.lerp(0.5, 1, tEase));

        if (meshRef.current) {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, 0.04);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, 0, 0.04);
        }

        if (frameRef.current) {
            frameRef.current.material.emissiveIntensity = THREE.MathUtils.lerp(
                frameRef.current.material.emissiveIntensity, hovered ? 0.2 : 0.06, delta * 4
            );
        }
        if (materialRef.current) {
            materialRef.current.emissiveIntensity = THREE.MathUtils.lerp(
                materialRef.current.emissiveIntensity, hovered ? 0.4 : 0.2, delta * 4
            );
        }
    });

    return (
        <group ref={groupRef}>
            <group ref={meshRef}>
                {/* Device frame */}
                <mesh ref={frameRef} position={[0, 0, -0.05]}>
                    <boxGeometry args={[frameW, frameH, 0.12]} />
                    <meshPhysicalMaterial
                        color="#0a0804"
                        roughness={0.1}
                        metalness={0.95}
                        emissive="#ffd48a"
                        emissiveIntensity={0.06}
                        clearcoat={1}
                        clearcoatRoughness={0.05}
                    />
                </mesh>

                {/* Golden edge */}
                <mesh position={[0, 0, -0.03]} pointerEvents="none">
                    <boxGeometry args={[frameW + 0.06, frameH + 0.06, 0.02]} />
                    <meshBasicMaterial color="#ffd48a" transparent opacity={hovered ? 0.25 : 0.08} />
                </mesh>

                {/* Image */}
                <mesh
                    position={[0, 0, 0.02]}
                    onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
                    onPointerOut={(e) => { e.stopPropagation(); setHovered(false); }}
                    onClick={(e) => { e.stopPropagation(); onOpen(mockup.url); }}
                >
                    <boxGeometry args={[imgW, imgH, 0.04]} />
                    <Suspense fallback={<meshBasicMaterial color="#111" />}>
                        <MockupMaterial url={mockup.url} materialRef={materialRef} />
                    </Suspense>
                </mesh>

                {/* Corner accents */}
                {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([cx, cy], i) => (
                    <mesh key={i} position={[cx * (frameW / 2 + 0.02), cy * (frameH / 2 + 0.02), 0.04]} pointerEvents="none">
                        <circleGeometry args={[0.025, 12]} />
                        <meshBasicMaterial color="#ffd48a" transparent opacity={0.5} />
                    </mesh>
                ))}
            </group>
        </group>
    );
}

// ─── Info panel with label + description ───
function InfoPanel({ mockup, index }) {
    return (
        <Html
            position={[3.8, 0.8, 0]}
            transform
            distanceFactor={10}
            style={{ pointerEvents: 'none' }}
        >
            <div style={{
                fontFamily: "'Inter', sans-serif",
                userSelect: 'none',
                textAlign: 'right',
                minWidth: '120px',
            }}>
                {/* Big index number */}
                <div style={{
                    fontSize: '52px',
                    fontWeight: 100,
                    color: 'rgba(255, 212, 138, 0.12)',
                    lineHeight: 1,
                    letterSpacing: '-0.04em',
                }}>
                    {String(index + 1).padStart(2, '0')}
                </div>

                {/* Divider */}
                <div style={{
                    width: '40px',
                    height: '1px',
                    background: 'linear-gradient(90deg, transparent, rgba(212, 173, 125, 0.25))',
                    marginLeft: 'auto',
                    margin: '8px 0 8px auto',
                }} />

                {/* Label */}
                <div style={{
                    fontSize: '11px',
                    letterSpacing: '0.25em',
                    color: 'rgba(255, 212, 138, 0.6)',
                    fontWeight: 500,
                    marginBottom: '4px',
                }}>
                    {mockup.label}
                </div>

                {/* Description */}
                <div style={{
                    fontSize: '9px',
                    letterSpacing: '0.15em',
                    color: 'rgba(212, 173, 125, 0.3)',
                    fontWeight: 300,
                }}>
                    {mockup.desc}
                </div>
            </div>
        </Html>
    );
}


function MockupWall(props) {
    const activeIndex = useAppStore((s) => s.mockupIndex);
    const openViewer = useImageViewerStore((state) => state.open);

    const activeMockup = MOCKUPS[activeIndex];

    return (
        <group {...props}>
            {/* Spotlight cone */}
            <SpotlightCone />

            {/* Floating dust */}
            <SpotlightDust />

            {/* Rotating pedestal */}
            <Pedestal />

            {/* Main large mockup */}
            <MainMockup
                key={activeIndex}
                mockup={activeMockup}
                onOpen={openViewer}
            />

            {/* Info panel with label */}
            <InfoPanel mockup={activeMockup} index={activeIndex} />

            {/* Golden floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.3, 0]}>
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial
                    color="#d4ad7d"
                    emissive="#ffd48a"
                    emissiveIntensity={0.15}
                    roughness={0.45}
                    metalness={0.35}
                />
            </mesh>

            {/* Dramatic lighting */}
            <spotLight position={[0, 8, 2]} angle={0.35} penumbra={0.8} intensity={4} color="#ffd48a" distance={15} decay={2} castShadow />
            <pointLight position={[0, 3, 3]} intensity={1.5} color="#ffd48a" distance={8} decay={2} />
            <pointLight position={[-4, 1, 2]} intensity={0.3} color="#d4ad7d" distance={6} decay={2} />
            <pointLight position={[4, 1, 2]} intensity={0.3} color="#d4ad7d" distance={6} decay={2} />
        </group>
    );
}

export default MockupWall;
