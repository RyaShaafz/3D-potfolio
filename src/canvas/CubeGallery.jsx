import React, { useRef, useState, Suspense, useMemo, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture, MeshReflectorMaterial, Text, useCursor, Html } from '@react-three/drei';
import * as THREE from 'three';
import useImageViewerStore from '../store/useImageViewerStore';

// ─── Holographic Ring beneath gallery ───
function HolographicRing() {
    const ringRef = useRef();
    const ring2Ref = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (ringRef.current) {
            ringRef.current.rotation.z = t * 0.2;
            ringRef.current.material.opacity = 0.12 + Math.sin(t * 0.8) * 0.04;
        }
        if (ring2Ref.current) {
            ring2Ref.current.rotation.z = -t * 0.15;
            ring2Ref.current.material.opacity = 0.08 + Math.sin(t * 1.2 + 1) * 0.03;
        }
    });

    return (
        <group position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh ref={ringRef}>
                <ringGeometry args={[3.8, 4.2, 128]} />
                <meshBasicMaterial
                    color="#ffd48a"
                    transparent
                    opacity={0.12}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
            <mesh ref={ring2Ref}>
                <ringGeometry args={[4.5, 4.7, 128]} />
                <meshBasicMaterial
                    color="#d4ad7d"
                    transparent
                    opacity={0.08}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
        </group>
    );
}

// ─── Light rays from center ───
function LightRays() {
    const groupRef = useRef();

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = state.clock.elapsedTime * 0.08;
        }
    });

    const rays = useMemo(() =>
        Array.from({ length: 8 }, (_, i) => ({
            rotation: (i / 8) * Math.PI * 2,
            length: 3 + Math.random() * 2,
            opacity: 0.03 + Math.random() * 0.04,
        })),
        []
    );

    return (
        <group ref={groupRef} position={[0, 0.5, 0]}>
            {rays.map((ray, i) => (
                <mesh
                    key={i}
                    rotation={[0, ray.rotation, 0]}
                    position={[0, 0, ray.length / 2]}
                >
                    <planeGeometry args={[0.04, ray.length]} />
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

// ─── Particle trail system ───
function ParticleTrails() {
    const pointsRef = useRef();
    const count = 200;

    const { positions, velocities, lifetimes } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const velocities = [];
        const lifetimes = [];
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 2.5 + Math.random() * 3;
            positions[i * 3] = Math.cos(angle) * radius;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 3;
            positions[i * 3 + 2] = Math.sin(angle) * radius;
            velocities.push({
                angle: angle,
                radius: radius,
                speed: 0.1 + Math.random() * 0.15,
                ySpeed: (Math.random() - 0.5) * 0.01,
            });
            lifetimes.push(Math.random());
        }
        return { positions, velocities, lifetimes };
    }, []);

    useFrame((state, delta) => {
        if (!pointsRef.current) return;
        const pos = pointsRef.current.geometry.attributes.position.array;
        for (let i = 0; i < count; i++) {
            const v = velocities[i];
            v.angle += v.speed * delta;
            pos[i * 3] = Math.cos(v.angle) * v.radius;
            pos[i * 3 + 1] += v.ySpeed;
            pos[i * 3 + 2] = Math.sin(v.angle) * v.radius;

            // Reset if too high/low
            if (Math.abs(pos[i * 3 + 1]) > 2) {
                pos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
            }
        }
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <points ref={pointsRef} position={[0, 0.5, 0]}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    array={positions}
                    count={count}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                color="#ffd48a"
                size={0.025}
                transparent
                opacity={0.5}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                sizeAttenuation
            />
        </points>
    );
}

// ─── Gallery Image Material ───
function GalleryMaterial({ texturePath, opacity, isActive }) {
    const texture = useTexture(texturePath);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    return (
        <meshPhysicalMaterial
            map={texture}
            emissiveMap={texture}
            emissive="white"
            emissiveIntensity={isActive ? 0.4 : 0.15}
            side={THREE.DoubleSide}
            roughness={0.05}
            metalness={0.1}
            clearcoat={1.0}
            clearcoatRoughness={0.02}
            envMapIntensity={3}
            transparent
            opacity={opacity}
        />
    );
}

// ─── Individual Panel ───
function ShowcasePanel({ position, rotation, texturePath, index, isActive, setGlobalHover, onClick, onOpen }) {
    const meshRef = useRef();
    const groupRef = useRef();
    const glowRef = useRef();
    const [hovered, setHovered] = useState(false);
    const entranceProgress = useRef(0);

    useCursor(hovered);

    useFrame((state, delta) => {
        if (!meshRef.current || !groupRef.current) return;

        // Entrance fly-in with stagger
        entranceProgress.current = Math.min(entranceProgress.current + delta * 1.2, 1);
        const ease = 1 - Math.pow(1 - entranceProgress.current, 4);

        // Floating animation
        const floatY = Math.sin(state.clock.elapsedTime * 0.6 + index * 1.8) * 0.12;
        const floatX = Math.cos(state.clock.elapsedTime * 0.4 + index * 2.1) * 0.05;

        groupRef.current.position.y = THREE.MathUtils.lerp(-4, 0, ease) + floatY;
        groupRef.current.position.x = floatX;
        groupRef.current.scale.setScalar(THREE.MathUtils.lerp(0.1, 1, ease));
        groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.3 + index) * 0.02;

        // Hover scale
        const targetScale = hovered ? 1.12 : isActive ? 1.05 : 0.95;
        meshRef.current.scale.x = THREE.MathUtils.lerp(meshRef.current.scale.x, targetScale, delta * 8);
        meshRef.current.scale.y = THREE.MathUtils.lerp(meshRef.current.scale.y, targetScale, delta * 8);

        // Hover tilt
        if (hovered) {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, state.mouse.y * 0.08, 0.08);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, -state.mouse.x * 0.08, 0.08);
        } else {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, 0.05);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, 0, 0.05);
        }

        // Glow intensity
        if (glowRef.current) {
            const targetGlow = hovered ? 0.6 : isActive ? 0.35 : 0.12;
            glowRef.current.emissiveIntensity = THREE.MathUtils.lerp(
                glowRef.current.emissiveIntensity, targetGlow, delta * 6
            );
            glowRef.current.opacity = THREE.MathUtils.lerp(
                glowRef.current.opacity, hovered ? 0.5 : isActive ? 0.35 : 0.15, delta * 6
            );
        }
    });

    return (
        <group position={position} rotation={rotation}>
            <group ref={groupRef}>
                <group ref={meshRef}>
                    {/* Main image */}
                    <mesh
                        position={[0, 0, 0.01]}
                        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); if (setGlobalHover) setGlobalHover(true); }}
                        onPointerOut={() => { setHovered(false); if (setGlobalHover) setGlobalHover(false); }}
                        onClick={(e) => { e.stopPropagation(); if (isActive) onOpen(texturePath); else onClick(); }}
                    >
                        <boxGeometry args={[3.2, 2.1, 0.06]} />
                        <Suspense fallback={<meshBasicMaterial color="#1a1408" />}>
                            <GalleryMaterial texturePath={texturePath} opacity={isActive ? 1 : 0.7} isActive={isActive} />
                        </Suspense>
                    </mesh>

                    {/* Glow border - thin golden edge */}
                    <mesh position={[0, 0, -0.02]} pointerEvents="none">
                        <boxGeometry args={[3.28, 2.18, 0.04]} />
                        <meshStandardMaterial
                            ref={glowRef}
                            color="#d4ad7d"
                            emissive="#ffd48a"
                            emissiveIntensity={0.2}
                            transparent
                            opacity={0.2}
                            roughness={0.1}
                            metalness={0.9}
                        />
                    </mesh>

                    {/* Corner accents */}
                    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([cx, cy], ci) => (
                        <mesh
                            key={ci}
                            position={[cx * 1.64, cy * 1.09, 0.03]}
                            pointerEvents="none"
                        >
                            <circleGeometry args={[0.03, 16]} />
                            <meshBasicMaterial
                                color="#ffd48a"
                                transparent
                                opacity={isActive ? 0.6 : 0.2}
                            />
                        </mesh>
                    ))}

                    {/* Active spotlight */}
                    {isActive && (
                        <pointLight position={[0, 1.5, 1.5]} intensity={2} color="#ffd48a" distance={6} decay={2} />
                    )}
                </group>
            </group>
        </group>
    );
}

// ─── Image counter / index label ───
function ImageCounter({ current, total }) {
    return (
        <Html
            position={[0, -2.8, 3]}
            center
            transform
            distanceFactor={10}
            style={{ pointerEvents: 'none' }}
        >
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontFamily: "'Inter', sans-serif",
                userSelect: 'none',
            }}>
                <span style={{
                    fontSize: '32px',
                    fontWeight: 200,
                    color: '#ffd48a',
                    letterSpacing: '-0.02em',
                    lineHeight: 1,
                }}>
                    {String(current + 1).padStart(2, '0')}
                </span>
                <div style={{
                    width: '40px',
                    height: '1px',
                    background: 'linear-gradient(90deg, #d4ad7d, transparent)',
                }} />
                <span style={{
                    fontSize: '14px',
                    fontWeight: 300,
                    color: 'rgba(212, 173, 125, 0.4)',
                    letterSpacing: '0.1em',
                }}>
                    {String(total).padStart(2, '0')}
                </span>
            </div>
        </Html>
    );
}

// ─── Navigation dots ───
function NavDots({ images, activeIndex, onSelect }) {
    return (
        <Html
            position={[0, -3.4, 3]}
            center
            transform
            distanceFactor={10}
            style={{ pointerEvents: 'auto' }}
        >
            <div style={{
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
                fontFamily: "'Inter', sans-serif",
            }}>
                {images.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => onSelect(i)}
                        style={{
                            width: activeIndex === i ? '24px' : '8px',
                            height: '8px',
                            borderRadius: '4px',
                            background: activeIndex === i
                                ? 'linear-gradient(90deg, #ffd48a, #d4ad7d)'
                                : 'rgba(212, 173, 125, 0.2)',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                            padding: 0,
                        }}
                    />
                ))}
            </div>
        </Html>
    );
}

function CubeGallery(props) {
    const showcaseRootRef = useRef();
    const [isHovering, setIsHovering] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const targetRotation = useRef(0);
    const openViewer = useImageViewerStore((state) => state.open);
    const { gl, scene } = useThree();

    React.useLayoutEffect(() => {
        gl.setClearColor(0x000000, 0);
        scene.background = null;
    }, [gl, scene]);

    const images = [
        '/media/featured/1.jpg',
        '/media/featured/2.jpg',
        '/media/featured/3.jpg',
        '/media/featured/4.jpg',
    ];

    const radius = 4;

    // Smooth rotation to active image
    useFrame((state, delta) => {
        if (!showcaseRootRef.current) return;

        // Auto-rotate slowly when not hovering, snap to active when hovering
        if (!isHovering) {
            targetRotation.current = -(activeIndex / images.length) * Math.PI * 2;
        }

        showcaseRootRef.current.rotation.y = THREE.MathUtils.lerp(
            showcaseRootRef.current.rotation.y,
            targetRotation.current + (isHovering ? 0 : Math.sin(state.clock.elapsedTime * 0.15) * 0.3),
            delta * 2.5
        );
    });

    const handleSelect = useCallback((index) => {
        setActiveIndex(index);
        targetRotation.current = -(index / images.length) * Math.PI * 2;
    }, [images.length]);

    return (
        <group {...props}>
            {/* Light rays from center */}
            <LightRays />

            {/* Particle trails orbiting */}
            <ParticleTrails />

            {/* Holographic ring on floor */}
            <HolographicRing />

            {/* Main rotating gallery */}
            <group ref={showcaseRootRef} position={[0, 0.3, 0]}>
                {images.map((img, index) => {
                    const angle = (index / images.length) * Math.PI * 2;
                    const x = Math.sin(angle) * radius;
                    const z = Math.cos(angle) * radius;
                    const rotY = angle;

                    return (
                        <ShowcasePanel
                            key={index}
                            index={index}
                            position={[x, 0, z]}
                            rotation={[0, rotY, 0]}
                            texturePath={img}
                            isActive={index === activeIndex}
                            setGlobalHover={setIsHovering}
                            onClick={() => handleSelect(index)}
                            onOpen={openViewer}
                        />
                    );
                })}
            </group>

            {/* Golden floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, 0]}>
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial
                    color="#d4ad7d"
                    emissive="#ffd48a"
                    emissiveIntensity={0.15}
                    roughness={0.45}
                    metalness={0.35}
                />
            </mesh>

            {/* Image counter */}
            <ImageCounter current={activeIndex} total={images.length} />

            {/* Navigation dots */}
            <NavDots images={images} activeIndex={activeIndex} onSelect={handleSelect} />

            {/* Ambient warm light */}
            <pointLight position={[0, 4, 0]} intensity={2} color="#ffd48a" distance={12} decay={2} />
            <pointLight position={[0, -1, 0]} intensity={0.8} color="#d4ad7d" distance={8} decay={2} />
        </group>
    );
}

export default CubeGallery;
