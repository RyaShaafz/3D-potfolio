import { useRef, useState, Suspense, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useCursor, useTexture, Html } from '@react-three/drei';
import * as THREE from 'three';
import useImageViewerStore from '../store/useImageViewerStore';

// ─── Fan Layout Configuration ───
const FAN_POSITIONS = [
    { x: -3.2, y: 0,   z: -0.5, rotY:  0.25 },  // far left, angled right
    { x: -1.6, y: 0.1, z:  0,   rotY:  0.12 },  // left
    { x:  0,   y: 0.2, z:  0.3, rotY:  0    },   // center, forward
    { x:  1.6, y: 0.1, z:  0,   rotY: -0.12 },  // right
    { x:  3.2, y: 0,   z: -0.5, rotY: -0.25 },  // far right, angled left
];

const DECK_POSITIONS = [
    { x: 0, y: 0, z: 0,    rotZ:  0.02  },
    { x: 0, y: 0, z: 0.01, rotZ: -0.01  },
    { x: 0, y: 0, z: 0.02, rotZ:  0.015 },
    { x: 0, y: 0, z: 0.03, rotZ: -0.008 },
    { x: 0, y: 0, z: 0.04, rotZ:  0.005 },
];

const ACTIVE_CENTER = [0, 0.3, 1.5];
const ACTIVE_SCALE = 1.3;
const INACTIVE_SPREAD = 1.6;
const INACTIVE_SCALE = 0.75;
const INACTIVE_OPACITY = 0.4;
const HOVER_LIFT = 0.4;
const HOVER_SCALE = 1.05;
const IDLE_BREATH_AMP = 0.02;
const IDLE_BREATH_SPEED = 0.8;

const ENTRANCE_DELAY = 0.3;
const ENTRANCE_STAGGER = 0.12;
const ENTRANCE_DURATION = 0.8;

const CARDS_DATA = [
    '/images/cards/1.jpg',
    '/images/cards/2.jpg',
    '/images/cards/letter-head.jpg',
    '/images/cards/4.jpg',
    '/images/cards/5.jpg',
];

// ─── Elastic ease-out for dealer snap feel ───
function elasticOut(t) {
    if (t === 0 || t === 1) return t;
    const p = 0.4;
    return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
}

// ─── Ambient Dust Motes (golden particles drifting upward) ───
function AmbientDustMotes() {
    const count = 80;

    const { geometry, material } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const speeds = new Float32Array(count);
        const phases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            positions[i * 3]     = (Math.random() - 0.5) * 16;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
            sizes[i] = 0.015 + Math.random() * 0.025;
            speeds[i] = 0.02 + Math.random() * 0.05;
            phases[i] = Math.random() * Math.PI * 2;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

        const mat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                attribute float aSize;
                attribute float aSpeed;
                attribute float aPhase;
                uniform float uTime;
                varying float vAlpha;
                void main() {
                    vec3 pos = position;
                    pos.y = mod(pos.y + uTime * aSpeed, 10.0) - 5.0;
                    pos.x += sin(uTime * 0.3 + aPhase) * 0.3;
                    pos.z += cos(uTime * 0.2 + aPhase * 1.3) * 0.2;

                    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
                    gl_PointSize = aSize * (200.0 / -mvPos.z);
                    gl_PointSize = clamp(gl_PointSize, 0.5, 3.0);
                    gl_Position = projectionMatrix * mvPos;

                    float dist = length(mvPos.xyz);
                    float fade = smoothstep(20.0, 3.0, dist);
                    vAlpha = fade * (0.15 + 0.15 * sin(uTime * 1.5 + aPhase));
                }
            `,
            fragmentShader: `
                varying float vAlpha;
                void main() {
                    float d = length(gl_PointCoord - vec2(0.5));
                    if (d > 0.5) discard;
                    float soft = smoothstep(0.5, 0.0, d);
                    gl_FragColor = vec4(1.0, 0.831, 0.541, soft * vAlpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        return { geometry: geo, material: mat };
    }, []);

    useFrame((state) => {
        material.uniforms.uTime.value = state.clock.elapsedTime;
    });

    return <points geometry={geometry} material={material} />;
}

// ─── Soft Light Rays (volumetric sunlight effect) ───
function SoftLightRays() {
    const groupRef = useRef();

    const rays = useMemo(() => [
        { position: [-2, 2, -3], rotation: [0.3, 0.4, -0.15], scale: [8, 12, 1], opacity: 0.035 },
        { position: [1, 3, -4], rotation: [0.2, -0.2, 0.1], scale: [6, 14, 1], opacity: 0.025 },
        { position: [-4, 1, -2], rotation: [0.15, 0.6, -0.3], scale: [5, 10, 1], opacity: 0.04 },
    ], []);

    useFrame((state) => {
        if (!groupRef.current) return;
        const t = state.clock.elapsedTime;
        groupRef.current.children.forEach((child, i) => {
            if (child.material) {
                const base = rays[i].opacity;
                child.material.opacity = base + Math.sin(t * 0.3 + i * 1.5) * 0.01;
            }
        });
    });

    return (
        <group ref={groupRef}>
            {rays.map((ray, i) => (
                <mesh key={i} position={ray.position} rotation={ray.rotation} scale={ray.scale}>
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial
                        color="#ffd48a"
                        transparent
                        opacity={ray.opacity}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                        side={THREE.DoubleSide}
                    />
                </mesh>
            ))}
        </group>
    );
}

// ─── Floating L-shaped corner brackets ───
function CornerBrackets({ isActive, hovered }) {
    const groupRef = useRef();

    useFrame((state) => {
        if (!groupRef.current) return;
        const t = state.clock.elapsedTime;
        const breathSpeed = hovered ? 3 : 1.5;
        const breathAmt = isActive ? 0.01 : 0;
        const spread = hovered ? 0.03 : 0;
        const breath = Math.sin(t * breathSpeed) * breathAmt;
        const targetOp = hovered ? 0.9 : isActive ? 0.5 : 0.15;

        groupRef.current.children.forEach((corner, ci) => {
            const sx = ci % 2 === 0 ? -1 : 1;
            const sy = ci < 2 ? 1 : -1;
            const tx = sx * (1.55 + spread + breath);
            const ty = sy * (1.05 + spread + breath);
            corner.position.x = THREE.MathUtils.lerp(corner.position.x, tx, 0.1);
            corner.position.y = THREE.MathUtils.lerp(corner.position.y, ty, 0.1);
            corner.traverse((child) => {
                if (child.material) {
                    child.material.opacity = THREE.MathUtils.lerp(child.material.opacity, targetOp, 0.08);
                }
            });
        });
    });

    const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]];

    return (
        <group ref={groupRef}>
            {corners.map(([sx, sy], ci) => (
                <group key={ci} position={[sx * 1.55, sy * 1.05, 0.04]}>
                    <mesh position={[-sx * 0.175, 0, 0]}>
                        <boxGeometry args={[0.35, 0.012, 0.005]} />
                        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    <mesh position={[0, -sy * 0.125, 0]}>
                        <boxGeometry args={[0.012, 0.25, 0.005]} />
                        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    <mesh position={[0, 0, 0.01]}>
                        <sphereGeometry args={[0.02, 12, 12]} />
                        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

// ─── Scanning light beam that traces card perimeter ───
function ScanBeam({ hovered }) {
    const beamRef = useRef();
    const trailRef = useRef();
    const hw = 1.5, hh = 1.0;

    const getPos = (t) => {
        const seg = Math.floor(t) % 4;
        const f = t - Math.floor(t);
        switch (seg) {
            case 0: return { x: THREE.MathUtils.lerp(-hw, hw, f), y: hh, r: 0 };
            case 1: return { x: hw, y: THREE.MathUtils.lerp(hh, -hh, f), r: Math.PI / 2 };
            case 2: return { x: THREE.MathUtils.lerp(hw, -hw, f), y: -hh, r: 0 };
            case 3: return { x: -hw, y: THREE.MathUtils.lerp(-hh, hh, f), r: Math.PI / 2 };
            default: return { x: -hw, y: hh, r: 0 };
        }
    };

    useFrame((state) => {
        const speed = hovered ? 0.5 : 0.25;
        const t = (state.clock.elapsedTime * speed) % 4;
        const tTrail = (t - 0.12 + 4) % 4;
        const main = getPos(t);
        const trail = getPos(tTrail);

        if (beamRef.current) {
            beamRef.current.position.x = main.x;
            beamRef.current.position.y = main.y;
            beamRef.current.rotation.z = main.r;
            beamRef.current.scale.x = hovered ? 1.3 : 1;
            beamRef.current.material.opacity = THREE.MathUtils.lerp(beamRef.current.material.opacity, hovered ? 0.9 : 0.6, 0.1);
        }
        if (trailRef.current) {
            trailRef.current.position.x = trail.x;
            trailRef.current.position.y = trail.y;
            trailRef.current.rotation.z = trail.r;
            trailRef.current.material.opacity = THREE.MathUtils.lerp(trailRef.current.material.opacity, hovered ? 0.4 : 0.2, 0.1);
        }
    });

    return (
        <group position={[0, 0, 0.03]}>
            <mesh ref={beamRef}>
                <planeGeometry args={[0.4, 0.015]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh ref={trailRef}>
                <planeGeometry args={[0.6, 0.03]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
        </group>
    );
}

// ─── Soft aura glow behind card ───
function AuraField({ isActive, hovered }) {
    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uIntensity: { value: 1.0 },
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uIntensity;
            varying vec2 vUv;
            void main() {
                vec2 c = vUv - 0.5;
                float dx = abs(c.x) * 2.0;
                float dy = abs(c.y) * 2.0;
                float rect = max(dx, dy);
                float glow = smoothstep(0.5, 1.0, rect) * (1.0 - smoothstep(0.95, 1.05, rect));
                float pulse = 0.8 + sin(uTime * 1.5) * 0.2;
                float alpha = glow * pulse * uIntensity * 0.3;
                gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    }), []);

    useFrame((state) => {
        material.uniforms.uTime.value = state.clock.elapsedTime;
        const target = hovered ? 1.5 : isActive ? 1.0 : 0.3;
        material.uniforms.uIntensity.value = THREE.MathUtils.lerp(material.uniforms.uIntensity.value, target, 0.08);
    });

    return (
        <mesh position={[0, 0, -0.06]} pointerEvents="none">
            <planeGeometry args={[3.3, 2.3]} />
            <primitive object={material} attach="material" />
        </mesh>
    );
}

// ─── Card Material (truer colors: less clearcoat, less metalness) ───
function CardMaterial({ url, materialRef, targetOpacity }) {
    const texture = useTexture(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    return (
        <meshPhysicalMaterial
            ref={materialRef}
            map={texture}
            emissiveMap={texture}
            emissive="white"
            emissiveIntensity={0.25}
            side={THREE.DoubleSide}
            roughness={0.05}
            metalness={0.05}
            clearcoat={0.4}
            clearcoatRoughness={0.02}
            envMapIntensity={3}
            transparent
            opacity={targetOpacity}
        />
    );
}

// ─── Cinematic Card (fan layout + dealer entrance + hover lift) ───
function Card({ url, index, activeIndex, hoveredIndex, fanPosition, onClick, onOpen, onHover }) {
    const groupRef = useRef();
    const materialRef = useRef();
    const meshRef = useRef();
    const entranceRef = useRef(0);

    const isActive = activeIndex === index;
    const hasActive = activeIndex !== null;
    const isHovered = hoveredIndex === index;

    const cardDelay = ENTRANCE_DELAY + index * ENTRANCE_STAGGER;

    useFrame((state, delta) => {
        if (!groupRef.current) return;
        const t = state.clock.elapsedTime;
        const fan = fanPosition;
        const deck = DECK_POSITIONS[index];

        // ── Entrance animation ──
        let ep = entranceRef.current;
        if (t < cardDelay) {
            ep = 0;
        } else if (ep < 1) {
            const elapsed = t - cardDelay;
            const rawProgress = Math.min(elapsed / ENTRANCE_DURATION, 1);
            ep = elasticOut(rawProgress);
            entranceRef.current = rawProgress >= 1 ? 1 : ep;
        }
        const entranceDone = entranceRef.current >= 1;

        // ── Compute target position based on state ──
        let targetX, targetY, targetZ, targetRotY, targetRotZ, targetScale, targetOpacity;

        if (isActive) {
            targetX = ACTIVE_CENTER[0];
            targetY = ACTIVE_CENTER[1];
            targetZ = ACTIVE_CENTER[2];
            targetRotY = 0;
            targetRotZ = 0;
            targetScale = ACTIVE_SCALE;
            targetOpacity = 1.0;
        } else if (hasActive) {
            targetX = fan.x * INACTIVE_SPREAD;
            targetY = fan.y;
            targetZ = fan.z - 0.5;
            targetRotY = fan.rotY;
            targetRotZ = 0;
            targetScale = INACTIVE_SCALE;
            targetOpacity = INACTIVE_OPACITY;
        } else if (isHovered) {
            targetX = fan.x;
            targetY = fan.y + HOVER_LIFT;
            targetZ = fan.z + 0.15;
            targetRotY = fan.rotY;
            targetRotZ = 0;
            targetScale = HOVER_SCALE;
            targetOpacity = 1.0;
        } else {
            // Default: fan position + idle breathing
            targetX = fan.x;
            targetY = fan.y + Math.sin(t * IDLE_BREATH_SPEED + index * 0.8) * IDLE_BREATH_AMP;
            targetZ = fan.z;
            targetRotY = fan.rotY;
            targetRotZ = 0;
            targetScale = 1.0;
            targetOpacity = 0.9;
        }

        // Adjacent card spread on hover (only when no card is active)
        if (hoveredIndex !== null && !hasActive && !isHovered) {
            const distance = index - hoveredIndex;
            if (Math.abs(distance) === 1) {
                targetX += Math.sign(distance) * 0.3;
            }
        }

        // ── During entrance, blend from deck to target ──
        if (!entranceDone) {
            const clampedEp = Math.max(0, Math.min(ep, 1.15)); // allow slight overshoot
            targetX = THREE.MathUtils.lerp(deck.x, targetX, clampedEp);
            targetY = THREE.MathUtils.lerp(deck.y, targetY, clampedEp);
            targetZ = THREE.MathUtils.lerp(deck.z, targetZ, clampedEp);
            targetRotY = THREE.MathUtils.lerp(0, targetRotY, clampedEp);
            targetRotZ = THREE.MathUtils.lerp(deck.rotZ, 0, clampedEp);
            targetScale = THREE.MathUtils.lerp(1, targetScale, clampedEp);
        }

        // ── Smooth lerp to targets ──
        const lf = isActive || hasActive ? 0.06 : 0.1;
        groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, lf);
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, lf);
        groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, lf);
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, lf);
        groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRotZ, lf);
        groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, lf));

        // ── Mouse-follow 3D tilt on active + hovered card ──
        if (meshRef.current && isHovered && isActive) {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, state.mouse.y * 0.12, 0.08);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, -state.mouse.x * 0.12, 0.08);
        } else if (meshRef.current) {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, 0.06);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, 0, 0.06);
        }

        // Float when active
        if (isActive && meshRef.current) {
            meshRef.current.position.y = Math.sin(t * 0.8) * 0.06;
        }

        // ── Material ──
        if (materialRef.current) {
            materialRef.current.opacity = THREE.MathUtils.lerp(materialRef.current.opacity, targetOpacity, lf);
            const targetEmissive = isActive ? 0.35 : isHovered ? 0.3 : 0.2;
            materialRef.current.emissiveIntensity = THREE.MathUtils.lerp(
                materialRef.current.emissiveIntensity, targetEmissive, lf
            );
        }
    });

    return (
        <group ref={groupRef}>
            <group ref={meshRef}>
                {/* Main card mesh */}
                <mesh
                    position={[0, 0, 0.01]}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (isActive) onOpen(url);
                        else onClick();
                    }}
                    onPointerOver={(e) => { e.stopPropagation(); onHover(index); }}
                    onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
                >
                    <boxGeometry args={[3, 2, 0.06]} />
                    <Suspense fallback={<meshBasicMaterial color="#1a1408" />}>
                        <CardMaterial url={url} materialRef={materialRef} targetOpacity={0.9} />
                    </Suspense>
                </mesh>

                {/* ── Luminous Ethereal Frame ── */}
                <AuraField isActive={isActive} hovered={isHovered} />

                <mesh position={[0, 0, -0.03]} pointerEvents="none">
                    <boxGeometry args={[3.05, 2.05, 0.015]} />
                    <meshPhysicalMaterial
                        color="#080a10"
                        roughness={0.1}
                        metalness={0.9}
                        emissive="#c0d0ff"
                        emissiveIntensity={0.01}
                        transparent
                        opacity={0.6}
                    />
                </mesh>

                <CornerBrackets isActive={isActive} hovered={isHovered} />
                {isActive && <ScanBeam hovered={isHovered} />}

                {/* Hover spotlight */}
                {isHovered && !isActive && (
                    <pointLight position={[0, 2.5, 1]} intensity={1.5} color="#ffe8cc" distance={5} decay={2} />
                )}

                {/* Active card spotlight + index label */}
                {isActive && (
                    <>
                        <pointLight position={[0, 2, 1.5]} intensity={2.5} color="#e0e8ff" distance={6} decay={2} />
                        <Text
                            position={[-1.35, -1.25, 0.05]}
                            fontSize={0.12}
                            color="rgba(255,212,138,0.5)"
                            anchorX="left"
                            anchorY="middle"
                            letterSpacing={0.15}
                            font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
                        >
                            {`${String(index + 1).padStart(2, '0')} / ${String(CARDS_DATA.length).padStart(2, '0')}`}
                        </Text>
                    </>
                )}
            </group>
        </group>
    );
}

// ─── Main Gallery ───
function CardGallery(props) {
    const [activeIndex, setActiveIndex] = useState(null);
    const [hoveredIndex, setHoveredIndex] = useState(null);
    const openViewer = useImageViewerStore((state) => state.open);

    useCursor(hoveredIndex !== null);

    return (
        <group {...props}>
            {/* Ambient dust motes */}
            <AmbientDustMotes />

            {/* Soft volumetric light rays */}
            <SoftLightRays />

            {/* Cards */}
            {CARDS_DATA.map((url, i) => (
                <Card
                    key={i}
                    url={url}
                    index={i}
                    activeIndex={activeIndex}
                    hoveredIndex={hoveredIndex}
                    fanPosition={FAN_POSITIONS[i]}
                    onClick={() => setActiveIndex(i)}
                    onOpen={openViewer}
                    onHover={setHoveredIndex}
                />
            ))}

            {/* Golden floor — click to deselect */}
            <mesh
                position={[0, -2.5, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onClick={() => setActiveIndex(null)}
            >
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial
                    color="#d4ad7d"
                    emissive="#ffd48a"
                    emissiveIntensity={0.15}
                    roughness={0.45}
                    metalness={0.35}
                />
            </mesh>

            {/* Navigation hint */}
            <Html
                position={[0, -3.5, 2]}
                center
                transform
                distanceFactor={10}
                style={{ pointerEvents: 'none' }}
            >
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    fontFamily: "'Inter', sans-serif",
                    userSelect: 'none',
                }}>
                    <div style={{
                        width: '30px',
                        height: '1px',
                        background: 'linear-gradient(90deg, transparent, rgba(212, 173, 125, 0.3))',
                    }} />
                    <span style={{
                        fontSize: '10px',
                        letterSpacing: '0.3em',
                        color: 'rgba(212, 173, 125, 0.35)',
                        fontWeight: 300,
                        textTransform: 'uppercase',
                    }}>
                        Select a card
                    </span>
                    <div style={{
                        width: '30px',
                        height: '1px',
                        background: 'linear-gradient(90deg, rgba(212, 173, 125, 0.3), transparent)',
                    }} />
                </div>
            </Html>
        </group>
    );
}

export default CardGallery;
