import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

// ─── Hero Particle Field (2000 golden particles) ───
const HERO_PARTICLE_COUNT = 2000;

const heroParticleVert = `
    attribute float aSize;
    attribute float aPhase;
    uniform float uTime;
    uniform vec2 uMouse;
    varying float vAlpha;
    varying float vDist;

    void main() {
        vec3 pos = position;

        // Organic floating motion
        float t = uTime * 0.3 + aPhase * 6.28;
        pos.x += sin(t * 0.7 + pos.y * 0.3) * 0.4;
        pos.y += sin(t * 0.5 + pos.x * 0.2) * 0.3 + uTime * 0.02;
        pos.z += cos(t * 0.6 + pos.z * 0.1) * 0.3;

        // Wrap particles that drift too far
        pos.y = mod(pos.y + 10.0, 20.0) - 10.0;

        // Mouse repulsion (subtle)
        vec2 toMouse = pos.xy - uMouse * 4.0;
        float mouseDist = length(toMouse);
        if (mouseDist < 3.0) {
            pos.xy += normalize(toMouse) * (3.0 - mouseDist) * 0.3;
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * (200.0 / -mvPosition.z);
        gl_PointSize = clamp(gl_PointSize, 1.0, 12.0);
        gl_Position = projectionMatrix * mvPosition;

        vDist = length(pos);
        vAlpha = smoothstep(15.0, 2.0, vDist) * 0.6;
    }
`;

const heroParticleFrag = `
    varying float vAlpha;
    varying float vDist;

    void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;

        float softEdge = smoothstep(0.5, 0.0, d);
        vec3 goldCore = vec3(1.0, 0.85, 0.55);
        vec3 goldOuter = vec3(0.83, 0.68, 0.49);
        vec3 color = mix(goldOuter, goldCore, softEdge);

        gl_FragColor = vec4(color, softEdge * vAlpha);
    }
`;

function HeroParticles() {
    const materialRef = useRef();
    const mouseRef = useRef(new THREE.Vector2(0, 0));

    const { positions, sizes, phases } = useMemo(() => {
        const positions = new Float32Array(HERO_PARTICLE_COUNT * 3);
        const sizes = new Float32Array(HERO_PARTICLE_COUNT);
        const phases = new Float32Array(HERO_PARTICLE_COUNT);

        for (let i = 0; i < HERO_PARTICLE_COUNT; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const r = 2 + Math.random() * 10;

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
            sizes[i] = 1.0 + Math.random() * 4.0;
            phases[i] = Math.random();
        }
        return { positions, sizes, phases };
    }, []);

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
    }), []);

    useFrame((state) => {
        if (materialRef.current) {
            materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
            mouseRef.current.lerp(new THREE.Vector2(state.mouse.x, state.mouse.y), 0.05);
            materialRef.current.uniforms.uMouse.value.copy(mouseRef.current);
        }
    });

    return (
        <points>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" array={positions} count={HERO_PARTICLE_COUNT} itemSize={3} />
                <bufferAttribute attach="attributes-aSize" array={sizes} count={HERO_PARTICLE_COUNT} itemSize={1} />
                <bufferAttribute attach="attributes-aPhase" array={phases} count={HERO_PARTICLE_COUNT} itemSize={1} />
            </bufferGeometry>
            <shaderMaterial
                ref={materialRef}
                vertexShader={heroParticleVert}
                fragmentShader={heroParticleFrag}
                uniforms={uniforms}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
}

// ─── Volumetric Light Rays ───
function LightRays() {
    const groupRef = useRef();

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.z = state.clock.elapsedTime * 0.03;
        }
    });

    const rays = useMemo(() =>
        Array.from({ length: 5 }, (_, i) => ({
            rotation: (i / 5) * Math.PI * 2,
            length: 8 + Math.random() * 6,
            width: 0.3 + Math.random() * 0.4,
            opacity: 0.04 + Math.random() * 0.04,
        })),
        []
    );

    return (
        <group ref={groupRef}>
            {rays.map((ray, i) => (
                <mesh key={i} rotation={[0, 0, ray.rotation]} position={[0, 0, -2]}>
                    <planeGeometry args={[ray.width, ray.length]} />
                    <meshBasicMaterial
                        color="#ffd48a"
                        transparent
                        opacity={ray.opacity}
                        side={THREE.DoubleSide}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            ))}
        </group>
    );
}

// ─── Orbiting Geometric Shape ───
function OrbitingShape({ geometry, radius, speed, offset, size, color }) {
    const meshRef = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime * speed + offset;
        if (meshRef.current) {
            meshRef.current.position.x = Math.cos(t) * radius;
            meshRef.current.position.y = Math.sin(t * 0.7) * (radius * 0.3);
            meshRef.current.position.z = Math.sin(t) * radius;
            meshRef.current.rotation.x += 0.008;
            meshRef.current.rotation.y += 0.012;
        }
    });

    return (
        <mesh ref={meshRef} scale={size}>
            {geometry}
            <meshPhysicalMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.3}
                roughness={0.05}
                metalness={0.9}
                clearcoat={1}
                clearcoatRoughness={0.1}
                envMapIntensity={2}
                transparent
                opacity={0.7}
            />
        </mesh>
    );
}

// ─── Central Wireframe Icosahedron ───
function CentralShape() {
    const meshRef = useRef();
    const glowRef = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (meshRef.current) {
            meshRef.current.rotation.x = t * 0.1;
            meshRef.current.rotation.y = t * 0.15;
            meshRef.current.rotation.z = t * 0.05;
        }
        if (glowRef.current) {
            glowRef.current.rotation.x = -t * 0.08;
            glowRef.current.rotation.y = -t * 0.12;
            glowRef.current.scale.setScalar(1.8 + Math.sin(t * 0.5) * 0.1);
        }
    });

    return (
        <group>
            {/* Wireframe icosahedron */}
            <mesh ref={meshRef}>
                <icosahedronGeometry args={[1.8, 1]} />
                <meshPhysicalMaterial
                    color="#f5e4c8"
                    emissive="#d4ad7d"
                    emissiveIntensity={0.4}
                    wireframe
                    transparent
                    opacity={0.5}
                    roughness={0.1}
                    metalness={1}
                />
            </mesh>

            {/* Inner glow sphere */}
            <mesh ref={glowRef}>
                <sphereGeometry args={[0.4, 32, 32]} />
                <meshBasicMaterial
                    color="#ffd48a"
                    transparent
                    opacity={0.3}
                    toneMapped={false}
                />
            </mesh>

            {/* Core point light */}
            <pointLight color="#ffd48a" intensity={3} distance={8} decay={2} />
        </group>
    );
}

// ─── Background 3D Text ───
function BackgroundText() {
    return (
        <group position={[0, 0, -5]}>
            <Text
                fontSize={4}
                color="#d4ad7d"
                anchorX="center"
                anchorY="middle"
                font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
                fillOpacity={0.04}
                letterSpacing={0.3}
            >
                SURIYA H
            </Text>
        </group>
    );
}

// ─── Main Hero Scene ───
function HeroScene(props) {
    const groupRef = useRef();

    useFrame((state) => {
        if (groupRef.current) {
            const targetX = state.mouse.x * 0.15;
            const targetY = state.mouse.y * 0.1;
            groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetX, 0.03);
            groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, -targetY, 0.03);
        }
    });

    return (
        <group ref={groupRef} {...props}>
            {/* Central wireframe geometry */}
            <CentralShape />

            {/* Orbiting shapes */}
            <OrbitingShape
                geometry={<octahedronGeometry args={[0.35, 0]} />}
                radius={3.5}
                speed={0.3}
                offset={0}
                size={1}
                color="#f5e4c8"
            />
            <OrbitingShape
                geometry={<dodecahedronGeometry args={[0.3, 0]} />}
                radius={4.5}
                speed={0.2}
                offset={2.1}
                size={1}
                color="#d4ad7d"
            />
            <OrbitingShape
                geometry={<torusKnotGeometry args={[0.2, 0.06, 64, 16]} />}
                radius={5.5}
                speed={0.15}
                offset={4.2}
                size={1}
                color="#ffd48a"
            />

            {/* Light rays */}
            <LightRays />

            {/* Particle field */}
            <HeroParticles />

            {/* Background text watermark */}
            <BackgroundText />

            {/* Additional ambient lights */}
            <ambientLight intensity={0.3} />
            <pointLight position={[10, 10, 10]} intensity={0.8} color="#ffd48a" />
            <pointLight position={[-10, -5, 5]} intensity={0.4} color="#e8c898" />
        </group>
    );
}

export default HeroScene;
