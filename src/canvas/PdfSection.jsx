import { useState, useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Html, useCursor, MeshReflectorMaterial } from '@react-three/drei';
import { useSpring, a } from '@react-spring/three';
import * as THREE from 'three';

// ─── Hexagonal grid background pattern ───
function HexGrid() {
    const groupRef = useRef();
    const count = 30;

    const hexPositions = useMemo(() => {
        const positions = [];
        for (let i = 0; i < count; i++) {
            const row = Math.floor(i / 6);
            const col = i % 6;
            const offset = row % 2 === 0 ? 0 : 1.5;
            positions.push({
                x: (col - 2.5) * 3 + offset,
                y: (row - 2.5) * 2.6,
                size: 0.8 + Math.random() * 0.4,
                delay: Math.random() * Math.PI * 2,
            });
        }
        return positions;
    }, []);

    useFrame((state) => {
        if (!groupRef.current) return;
        groupRef.current.children.forEach((child, i) => {
            if (child.material) {
                const hex = hexPositions[i];
                child.material.opacity = 0.02 + Math.sin(state.clock.elapsedTime * 0.3 + hex.delay) * 0.01;
            }
        });
    });

    return (
        <group ref={groupRef} position={[0, 0, -3]}>
            {hexPositions.map((hex, i) => (
                <mesh key={i} position={[hex.x, hex.y, 0]} rotation={[0, 0, Math.PI / 6]}>
                    <ringGeometry args={[hex.size * 0.8, hex.size, 6]} />
                    <meshBasicMaterial
                        color="#ffd48a"
                        transparent
                        opacity={0.02}
                        side={THREE.DoubleSide}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            ))}
        </group>
    );
}

// ─── Constellation connection lines ───
function ConstellationLines() {
    const lineRef = useRef();
    const line2Ref = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (lineRef.current) {
            lineRef.current.material.opacity = 0.06 + Math.sin(t * 0.5) * 0.03;
        }
        if (line2Ref.current) {
            line2Ref.current.material.opacity = 0.04 + Math.sin(t * 0.7 + 1) * 0.02;
        }
    });

    // Main line connecting all 3 cards
    const mainPoints = useMemo(() => {
        const pts = [];
        pts.push(new THREE.Vector3(-3.5, 0, 0));
        pts.push(new THREE.Vector3(-1, 0.3, 0));
        pts.push(new THREE.Vector3(1, 0.3, 0));
        pts.push(new THREE.Vector3(3.5, 0, 0));
        return pts;
    }, []);

    // Curved arc above
    const arcPoints = useMemo(() => {
        const pts = [];
        for (let i = 0; i <= 32; i++) {
            const t = i / 32;
            const x = (t - 0.5) * 8;
            const y = 2.5 + Math.sin(t * Math.PI) * 0.8;
            pts.push(new THREE.Vector3(x, y, -0.5));
        }
        return pts;
    }, []);

    const mainGeom = useMemo(() => new THREE.BufferGeometry().setFromPoints(mainPoints), [mainPoints]);
    const arcGeom = useMemo(() => new THREE.BufferGeometry().setFromPoints(arcPoints), [arcPoints]);

    return (
        <group>
            <line ref={lineRef} geometry={mainGeom}>
                <lineBasicMaterial color="#ffd48a" transparent opacity={0.08} />
            </line>
            <line ref={line2Ref} geometry={arcGeom}>
                <lineBasicMaterial color="#d4ad7d" transparent opacity={0.04} />
            </line>
        </group>
    );
}

// ─── Floating data particles ───
function DataParticles() {
    const pointsRef = useRef();
    const count = 100;

    const { positions, data } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const data = [];
        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 12;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
            data.push({
                speed: 0.05 + Math.random() * 0.1,
                offset: Math.random() * Math.PI * 2,
                radius: Math.random() * 0.5,
            });
        }
        return { positions, data };
    }, []);

    useFrame((state) => {
        if (!pointsRef.current) return;
        const pos = pointsRef.current.geometry.attributes.position.array;
        const t = state.clock.elapsedTime;
        for (let i = 0; i < count; i++) {
            const d = data[i];
            pos[i * 3] += Math.sin(t * d.speed + d.offset) * 0.002;
            pos[i * 3 + 1] += Math.cos(t * d.speed * 0.7 + d.offset) * 0.001;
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
                opacity={0.35}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                sizeAttenuation
            />
        </points>
    );
}

// ─── Orbiting ring around each card ───
function OrbitRing({ position, color, speed = 0.5 }) {
    const ringRef = useRef();

    useFrame((state) => {
        if (ringRef.current) {
            ringRef.current.rotation.z = state.clock.elapsedTime * speed;
            ringRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
        }
    });

    return (
        <group position={position}>
            <mesh ref={ringRef}>
                <ringGeometry args={[1.7, 1.75, 64]} />
                <meshBasicMaterial
                    color={color}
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

// ─── Archive Card (premium glass morphism) ───
function ArchiveCard({ title, subtitle, icon, onView, onDownload, position, color = "#ffd48a", primaryLabel = "VIEW", secondaryLabel = "DOWNLOAD" }) {
    const [hovered, setHover] = useState(false);
    const meshRef = useRef();
    const cardRef = useRef();
    const glowRef = useRef();
    const entranceProgress = useRef(0);
    useCursor(hovered);

    const { scale } = useSpring({
        scale: hovered ? 1.08 : 1,
        config: { tension: 200, friction: 20 }
    });

    useFrame((state, delta) => {
        if (!meshRef.current) return;

        // Entrance
        entranceProgress.current = Math.min(entranceProgress.current + delta * 1.2, 1);
        const ease = 1 - Math.pow(1 - entranceProgress.current, 4);
        meshRef.current.position.y = THREE.MathUtils.lerp(4, 0, ease);
        meshRef.current.rotation.x = THREE.MathUtils.lerp(0.3, 0, ease);

        // 3D tilt on hover
        if (hovered) {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, state.mouse.y * 0.08, 0.06);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, -state.mouse.x * 0.08, 0.06);
        } else {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, 0.04);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, 0, 0.04);
        }

        // Floating
        meshRef.current.position.y += Math.sin(state.clock.elapsedTime * 0.5 + position[0]) * 0.06;

        // Card glow
        if (cardRef.current) {
            cardRef.current.material.emissiveIntensity = THREE.MathUtils.lerp(
                cardRef.current.material.emissiveIntensity,
                hovered ? 0.2 : 0.04,
                delta * 4
            );
        }
        if (glowRef.current) {
            glowRef.current.material.opacity = THREE.MathUtils.lerp(
                glowRef.current.material.opacity,
                hovered ? 0.4 : 0.12,
                delta * 4
            );
        }
    });

    return (
        <a.group
            position={position}
            scale={scale}
            onPointerOver={() => setHover(true)}
            onPointerOut={() => setHover(false)}
        >
            <group ref={meshRef}>
                {/* Card Body - glass morphism */}
                <mesh ref={cardRef}>
                    <boxGeometry args={[2.6, 3.6, 0.12]} />
                    <meshPhysicalMaterial
                        color="#0a0804"
                        roughness={0.1}
                        metalness={0.8}
                        emissive={color}
                        emissiveIntensity={0.04}
                        clearcoat={1.0}
                        clearcoatRoughness={0.05}
                        envMapIntensity={3}
                        transparent
                        opacity={0.85}
                    />
                </mesh>

                {/* Border glow */}
                <mesh ref={glowRef} position={[0, 0, -0.04]}>
                    <boxGeometry args={[2.68, 3.68, 0.06]} />
                    <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.15}
                    />
                </mesh>

                {/* Top accent line */}
                <mesh position={[0, 1.7, 0.08]}>
                    <planeGeometry args={[1.8, 0.005]} />
                    <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.4}
                    />
                </mesh>

                {/* Icon */}
                <Text
                    position={[0, 0.7, 0.1]}
                    fontSize={0.65}
                    color={color}
                    anchorX="center"
                    anchorY="middle"
                >
                    {icon}
                </Text>

                {/* Title */}
                <Text
                    position={[0, -0.15, 0.1]}
                    fontSize={0.2}
                    color="#f5e4c8"
                    anchorX="center"
                    anchorY="middle"
                    letterSpacing={0.12}
                    font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
                >
                    {title.toUpperCase()}
                </Text>

                {/* Subtitle */}
                {subtitle && (
                    <Text
                        position={[0, -0.45, 0.1]}
                        fontSize={0.1}
                        color="rgba(212,173,125,0.4)"
                        anchorX="center"
                        anchorY="middle"
                        letterSpacing={0.2}
                        font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
                    >
                        {subtitle}
                    </Text>
                )}

                {/* Corner dots */}
                {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([cx, cy], ci) => (
                    <mesh key={ci} position={[cx * 1.22, cy * 1.72, 0.08]} pointerEvents="none">
                        <circleGeometry args={[0.02, 12]} />
                        <meshBasicMaterial color={color} transparent opacity={hovered ? 0.6 : 0.2} />
                    </mesh>
                ))}

                {/* Buttons */}
                <Html position={[0, -1.1, 0.1]} center transform sprite={false} scale={0.55} pointerEvents="none">
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '7px',
                            pointerEvents: 'auto',
                            width: 'max-content',
                        }}
                    >
                        <button
                            onClick={(e) => { e.stopPropagation(); onView(); }}
                            style={{
                                minWidth: '130px',
                                padding: '8px 20px',
                                fontSize: '11px',
                                fontWeight: 500,
                                letterSpacing: '0.2em',
                                color: '#0a0804',
                                background: `linear-gradient(135deg, ${color}, #d4ad7d)`,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                fontFamily: "'Inter', sans-serif",
                                boxShadow: `0 4px 16px ${color}30`,
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = `0 8px 24px ${color}50`;
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = `0 4px 16px ${color}30`;
                            }}
                        >
                            {primaryLabel}
                        </button>

                        {onDownload && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onDownload(); }}
                                style={{
                                    minWidth: '130px',
                                    padding: '8px 20px',
                                    fontSize: '11px',
                                    fontWeight: 400,
                                    letterSpacing: '0.2em',
                                    color: '#f5e4c8',
                                    background: 'rgba(255, 255, 255, 0.06)',
                                    border: `1px solid rgba(212, 173, 125, 0.2)`,
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    fontFamily: "'Inter', sans-serif",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                    e.currentTarget.style.background = 'rgba(212, 173, 125, 0.1)';
                                    e.currentTarget.style.borderColor = 'rgba(212, 173, 125, 0.4)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'translateY(0)';
                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                                    e.currentTarget.style.borderColor = 'rgba(212, 173, 125, 0.2)';
                                }}
                            >
                                {secondaryLabel}
                            </button>
                        )}
                    </div>
                </Html>
            </group>
        </a.group>
    );
}

function ArchiveGallery(props) {
    const handleDownload = (url, filename) => {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
    };

    return (
        <group {...props}>
            {/* Background hex grid */}
            <HexGrid />

            {/* Constellation lines */}
            <ConstellationLines />

            {/* Data particles */}
            <DataParticles />

            {/* Card 1: Resume */}
            <ArchiveCard
                title="Resume"
                subtitle="CURRICULUM VITAE"
                icon="📄"
                position={[-3.5, 0, 0]}
                color="#ffd48a"
                onView={() => window.open('/media/resume.pdf', '_blank')}
                onDownload={() => handleDownload('/media/resume.pdf', 'Suriya_H_Resume.pdf')}
            />
            <OrbitRing position={[-3.5, 0, 0]} color="#ffd48a" speed={0.3} />

            {/* Card 2: Portfolio */}
            <ArchiveCard
                title="Portfolio"
                subtitle="DESIGN ALBUM"
                icon="📒"
                position={[0, 0.3, 0.5]}
                color="#f5c878"
                onView={() => window.open('/media/album_design.pdf', '_blank')}
                onDownload={() => handleDownload('/media/album_design.pdf', 'Suriya_H_Portfolio.pdf')}
            />
            <OrbitRing position={[0, 0.3, 0.5]} color="#f5c878" speed={0.35} />

            {/* Card 3: Figma */}
            <ArchiveCard
                title="Figma Project"
                subtitle="UI/UX DESIGN"
                icon="🎨"
                position={[3.5, 0, 0]}
                color="#ffe0a0"
                primaryLabel="WEB"
                secondaryLabel="MOBILE"
                onView={() => window.open('https://www.figma.com/proto/kkxI7JWpsTRYpZQYmOUHXT/Solly?page-id=4499%3A1328&node-id=4499-1330&p=f&viewport=275%2C392%2C0.04&t=FPrtigSybpgWeMDh-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=4499%3A1330', '_blank')}
                onDownload={() => window.open('https://www.figma.com/proto/kkxI7JWpsTRYpZQYmOUHXT/Sollys--Mobile---Tab?page-id=4470%3A1161&node-id=4470-1396&p=f&viewport=138%2C224%2C0.25&t=RzDfGLcDIbst7y1D-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=4470%3A1396', '_blank')}
            />
            <OrbitRing position={[3.5, 0, 0]} color="#ffe0a0" speed={0.4} />

            {/* Golden floor */}
            <mesh position={[0, -2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial
                    color="#d4ad7d"
                    emissive="#ffd48a"
                    emissiveIntensity={0.15}
                    roughness={0.45}
                    metalness={0.35}
                />
            </mesh>

            {/* Ambient lights */}
            <pointLight position={[-3.5, 3, 2]} intensity={1} color="#ffd48a" distance={8} decay={2} />
            <pointLight position={[0, 3, 2.5]} intensity={1} color="#f5c878" distance={8} decay={2} />
            <pointLight position={[3.5, 3, 2]} intensity={1} color="#ffe0a0" distance={8} decay={2} />
        </group>
    );
}

export default ArchiveGallery;
