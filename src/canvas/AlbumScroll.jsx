import { useRef, useMemo, Suspense } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, useScroll, useTexture, Html } from '@react-three/drei';
import * as THREE from 'three';
import { easing } from 'maath';

function AlbumCardMaterial({ url, materialRef }) {
    const texture = useTexture(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    return (
        <meshPhysicalMaterial
            ref={materialRef}
            map={texture}
            emissiveMap={texture}
            emissive="white"
            emissiveIntensity={0.15}
            side={THREE.DoubleSide}
            roughness={0.05}
            metalness={0.15}
            clearcoat={1.0}
            clearcoatRoughness={0.02}
            envMapIntensity={3}
            transparent
        />
    );
}

function AlbumCard({ url, position, scale, index, totalImages, itemHeight }) {
    const groupRef = useRef();
    const materialRef = useRef();
    const glowRef = useRef();
    const scroll = useScroll();

    useFrame((state, delta) => {
        if (!groupRef.current || !materialRef.current) return;

        const scrollY = scroll.offset * (totalImages - 1) * itemHeight;
        const elementY = position[1] + scrollY;
        const normalizeDist = elementY / itemHeight;
        const absDist = Math.abs(normalizeDist);

        // Enhanced parallax: dramatic tilt + depth
        const targetRotX = normalizeDist * 0.35;
        const targetScale = 1 - Math.min(absDist * 0.12, 0.35);

        // Fade with smooth curve
        const opacity = Math.max(0.15, 1 - absDist * 0.4);

        // Horizontal offset creates a cinematic wave
        const horizontalShift = Math.sin(normalizeDist * 0.4) * 0.4;

        // Slight z-depth based on distance from center
        const zShift = -absDist * 0.3;

        easing.dampE(groupRef.current.rotation, [targetRotX, horizontalShift * 0.08, 0], 0.12, delta);
        easing.damp(materialRef.current, 'opacity', opacity, 0.08, delta);
        easing.damp3(groupRef.current.scale, [targetScale, targetScale, targetScale], 0.12, delta);

        // Update position with z-shift
        groupRef.current.position.z = zShift;
        groupRef.current.position.x = horizontalShift * 0.2;

        // Emissive glow for center items
        const emissiveTarget = absDist < 0.5 ? 0.3 : 0.1;
        materialRef.current.emissiveIntensity = THREE.MathUtils.lerp(
            materialRef.current.emissiveIntensity, emissiveTarget, delta * 3
        );

        // Golden border glow
        if (glowRef.current) {
            glowRef.current.material.opacity = THREE.MathUtils.lerp(
                glowRef.current.material.opacity,
                absDist < 0.5 ? 0.35 : 0.1,
                delta * 3
            );
            glowRef.current.material.emissiveIntensity = THREE.MathUtils.lerp(
                glowRef.current.material.emissiveIntensity,
                absDist < 0.5 ? 0.5 : 0.1,
                delta * 3
            );
        }
    });

    return (
        <group position={position} ref={groupRef}>
            <mesh>
                <boxGeometry args={[scale[0], scale[1], 0.05]} />
                <Suspense fallback={<meshBasicMaterial color="#1a1408" />}>
                    <AlbumCardMaterial url={url} materialRef={materialRef} />
                </Suspense>
            </mesh>

            {/* Golden Border */}
            <mesh ref={glowRef} position={[0, 0, -0.03]}>
                <boxGeometry args={[scale[0] + 0.04, scale[1] + 0.04, 0.03]} />
                <meshStandardMaterial
                    color="#d4ad7d"
                    emissive="#ffd48a"
                    emissiveIntensity={0.2}
                    transparent
                    opacity={0.2}
                    roughness={0.1}
                    metalness={0.9}
                />
            </mesh>

            {/* Image number - elegant side label */}
            <group position={[scale[0] / 2 + 0.25, 0, 0]}>
                <Text
                    position={[0, 0.1, 0]}
                    fontSize={0.22}
                    color="rgba(255,212,138,0.25)"
                    anchorX="left"
                    anchorY="middle"
                    letterSpacing={0.05}
                    font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
                >
                    {String(index + 1).padStart(2, '0')}
                </Text>
                {/* Thin line under number */}
                <mesh position={[0.15, -0.05, 0]}>
                    <planeGeometry args={[0.3, 0.003]} />
                    <meshBasicMaterial color="#ffd48a" transparent opacity={0.15} />
                </mesh>
            </group>
        </group>
    );
}

// ─── Premium scroll progress indicator ───
function ScrollProgress() {
    const scroll = useScroll();
    const lineRef = useRef();
    const dotRef = useRef();
    const counterRef = useRef();

    useFrame(() => {
        if (!lineRef.current) return;
        const offset = scroll.offset;
        lineRef.current.style.transform = `scaleY(${offset})`;
        if (dotRef.current) {
            dotRef.current.style.top = `${offset * 100}%`;
        }
        if (counterRef.current) {
            const currentImage = Math.floor(offset * 29) + 1;
            counterRef.current.textContent = String(currentImage).padStart(2, '0');
        }
    });

    return (
        <Html fullscreen style={{ pointerEvents: 'none' }}>
            {/* Progress track */}
            <div
                style={{
                    position: 'fixed',
                    right: '24px',
                    top: '80px',
                    bottom: '80px',
                    width: '2px',
                    background: 'rgba(212, 173, 125, 0.06)',
                    borderRadius: '2px',
                    overflow: 'visible',
                }}
            >
                {/* Progress fill */}
                <div
                    ref={lineRef}
                    style={{
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(180deg, #ffd48a, #d4ad7d)',
                        borderRadius: '2px',
                        transformOrigin: 'top',
                        transform: 'scaleY(0)',
                        boxShadow: '0 0 12px rgba(255, 212, 138, 0.4)',
                    }}
                />
                {/* Tracking dot */}
                <div
                    ref={dotRef}
                    style={{
                        position: 'absolute',
                        right: '-4px',
                        top: '0%',
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: '#ffd48a',
                        boxShadow: '0 0 12px rgba(255, 212, 138, 0.6)',
                        transform: 'translateY(-50%)',
                    }}
                />
            </div>

            {/* Current image counter */}
            <div style={{
                position: 'fixed',
                right: '40px',
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '4px',
                fontFamily: "'Inter', sans-serif",
            }}>
                <span
                    ref={counterRef}
                    style={{
                        fontSize: '28px',
                        fontWeight: 200,
                        color: 'rgba(255, 212, 138, 0.3)',
                        letterSpacing: '-0.02em',
                        lineHeight: 1,
                    }}
                >
                    01
                </span>
                <div style={{
                    width: '20px',
                    height: '1px',
                    background: 'rgba(212, 173, 125, 0.15)',
                }} />
                <span style={{
                    fontSize: '10px',
                    fontWeight: 300,
                    color: 'rgba(212, 173, 125, 0.2)',
                    letterSpacing: '0.1em',
                }}>
                    30
                </span>
            </div>
        </Html>
    );
}

// ─── Floating geometric accents ───
function FloatingAccent({ position, size, speed }) {
    const meshRef = useRef();

    useFrame((state) => {
        if (meshRef.current) {
            const t = state.clock.elapsedTime * speed;
            meshRef.current.rotation.x = t;
            meshRef.current.rotation.z = t * 0.7;
            meshRef.current.position.y = position[1] + Math.sin(t) * 0.5;
        }
    });

    return (
        <mesh ref={meshRef} position={position}>
            <octahedronGeometry args={[size, 0]} />
            <meshPhysicalMaterial
                color="#ffd48a"
                emissive="#ffd48a"
                emissiveIntensity={0.3}
                wireframe
                transparent
                opacity={0.12}
                roughness={0.1}
                metalness={1}
            />
        </mesh>
    );
}

// ─── Ambient side particles ───
function SideParticles({ cardW, totalImages, itemHeight }) {
    const pointsRef = useRef();
    const count = 60;
    const scroll = useScroll();

    const positions = useMemo(() => {
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            pos[i * 3] = (Math.random() > 0.5 ? 1 : -1) * (cardW / 2 + 0.5 + Math.random() * 1.5);
            pos[i * 3 + 1] = -Math.random() * totalImages * itemHeight;
            pos[i * 3 + 2] = (Math.random() - 0.5) * 3;
        }
        return pos;
    }, [cardW, totalImages, itemHeight]);

    useFrame((state) => {
        if (!pointsRef.current) return;
        const pos = pointsRef.current.geometry.attributes.position.array;
        const t = state.clock.elapsedTime;
        for (let i = 0; i < count; i++) {
            pos[i * 3] += Math.sin(t * 0.2 + i) * 0.002;
            pos[i * 3 + 1] += Math.cos(t * 0.15 + i * 0.5) * 0.001;
        }
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" array={positions} count={count} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial
                color="#ffd48a"
                size={0.02}
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                sizeAttenuation
            />
        </points>
    );
}

function AlbumScroll() {
    const { width, height } = useThree((state) => state.viewport);
    const scroll = useScroll();
    const group = useRef();

    const totalImages = 30;
    const imageUrls = useMemo(() =>
        Array.from({ length: totalImages }, (_, i) => `/images/album/${i + 1}.jpg`),
        []
    );

    const margin = 0.6;
    const cardW = Math.min(width - margin * 2, 7);
    const cardH = cardW / (16 / 9);
    const itemHeight = height;

    useFrame((state, delta) => {
        const targetY = scroll.offset * (totalImages - 1) * itemHeight;
        easing.damp3(group.current.position, [0, targetY, 0], 0.15, delta);
    });

    return (
        <>
            <group ref={group}>
                {imageUrls.map((url, i) => (
                    <AlbumCard
                        key={i}
                        url={url}
                        position={[0, -i * itemHeight, 0]}
                        scale={[cardW, cardH]}
                        index={i}
                        totalImages={totalImages}
                        itemHeight={itemHeight}
                    />
                ))}

                {/* Side floating geometric accents */}
                {[0, 5, 10, 15, 20, 25].map((i) => (
                    <FloatingAccent
                        key={`left-${i}`}
                        position={[-cardW / 2 - 1, -i * itemHeight, -2]}
                        size={0.12}
                        speed={0.3 + i * 0.02}
                    />
                ))}
                {[3, 8, 13, 18, 23, 28].map((i) => (
                    <FloatingAccent
                        key={`right-${i}`}
                        position={[cardW / 2 + 1, -i * itemHeight, -2]}
                        size={0.1}
                        speed={0.25 + i * 0.02}
                    />
                ))}

                {/* Side ambient particles */}
                <SideParticles cardW={cardW} totalImages={totalImages} itemHeight={itemHeight} />
            </group>

            {/* Scroll progress indicator */}
            <ScrollProgress />
        </>
    );
}

export default AlbumScroll;
