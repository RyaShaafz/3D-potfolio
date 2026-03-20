import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PARTICLE_COUNT = 500;

// Custom shader for smooth golden dust particles
const vertexShader = `
    attribute float aSize;
    attribute float aOffset;
    uniform float uTime;
    varying float vAlpha;

    void main() {
        vec3 pos = position;

        // Gentle upward drift + sine wave horizontal movement
        float t = uTime * 0.15 + aOffset * 6.28;
        pos.y += mod(uTime * 0.08 + aOffset * 20.0, 40.0) - 20.0;
        pos.x += sin(t) * 0.5;
        pos.z += cos(t * 0.7) * 0.3;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

        // Size attenuation
        gl_PointSize = aSize * (150.0 / -mvPosition.z);
        gl_PointSize = clamp(gl_PointSize, 1.0, 8.0);

        gl_Position = projectionMatrix * mvPosition;

        // Fade based on distance from camera
        float dist = length(mvPosition.xyz);
        vAlpha = smoothstep(30.0, 5.0, dist) * 0.4;
    }
`;

const fragmentShader = `
    varying float vAlpha;
    uniform vec3 uColor;

    void main() {
        // Soft circle
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;

        float alpha = smoothstep(0.5, 0.1, d) * vAlpha;
        gl_FragColor = vec4(uColor, alpha);
    }
`;

function FloatingParticles() {
    const pointsRef = useRef();
    const materialRef = useRef();

    const { positions, sizes, offsets } = useMemo(() => {
        const positions = new Float32Array(PARTICLE_COUNT * 3);
        const sizes = new Float32Array(PARTICLE_COUNT);
        const offsets = new Float32Array(PARTICLE_COUNT);

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 30;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
            sizes[i] = 1.0 + Math.random() * 3.0;
            offsets[i] = Math.random();
        }

        return { positions, sizes, offsets };
    }, []);

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#d4ad7d') },
    }), []);

    useFrame((state) => {
        if (materialRef.current) {
            materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
        }
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    array={positions}
                    count={PARTICLE_COUNT}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-aSize"
                    array={sizes}
                    count={PARTICLE_COUNT}
                    itemSize={1}
                />
                <bufferAttribute
                    attach="attributes-aOffset"
                    array={offsets}
                    count={PARTICLE_COUNT}
                    itemSize={1}
                />
            </bufferGeometry>
            <shaderMaterial
                ref={materialRef}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
}

export default FloatingParticles;
