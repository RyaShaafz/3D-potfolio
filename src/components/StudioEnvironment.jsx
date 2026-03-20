import React, { useLayoutEffect, useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Per-scene mood configurations
const SCENE_MOODS = {
    home: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
    featured: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
    design: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
    mockups: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
    album: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
    showreel: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
    archive: {
        fogColor: '#c4935a',
        fogNear: 12,
        fogFar: 35,
        exposure: 1.6,
        gradientCenter: '#fcf4e8',
        gradientMid: '#f5e4c8',
        gradientEdge: '#e6cead',
        ambientIntensity: 0.5,
        keyLightIntensity: 3.5,
    },
};

// Animated gradient background with mood transitions
const GradientBackground = ({ activeTab }) => {
    const materialRef = useRef();
    const targetColors = useRef({
        center: new THREE.Color('#fcf4e8'),
        mid: new THREE.Color('#f5e4c8'),
        edge: new THREE.Color('#e6cead'),
    });

    useFrame((state, delta) => {
        if (!materialRef.current) return;
        const mood = SCENE_MOODS[activeTab] || SCENE_MOODS.home;

        targetColors.current.center.set(mood.gradientCenter);
        targetColors.current.mid.set(mood.gradientMid);
        targetColors.current.edge.set(mood.gradientEdge);

        const u = materialRef.current.uniforms;
        u.colorCenter.value.lerp(targetColors.current.center, delta * 2);
        u.colorMid.value.lerp(targetColors.current.mid, delta * 2);
        u.colorEdge.value.lerp(targetColors.current.edge, delta * 2);
    });

    return (
        <mesh scale={[100, 100, 100]} position={[0, 0, 0]}>
            <sphereGeometry args={[1, 64, 64]} />
            <shaderMaterial
                ref={materialRef}
                side={THREE.BackSide}
                uniforms={{
                    colorCenter: { value: new THREE.Color('#fcf4e8') },
                    colorMid: { value: new THREE.Color('#f5e4c8') },
                    colorEdge: { value: new THREE.Color('#e6cead') },
                }}
                vertexShader={`
                    varying vec2 vUv;
                    void main() {
                        vUv = uv;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `}
                fragmentShader={`
                    uniform vec3 colorCenter;
                    uniform vec3 colorMid;
                    uniform vec3 colorEdge;
                    varying vec2 vUv;
                    void main() {
                        vec2 center = vec2(0.5, 0.65);
                        float dist = distance(vUv, center);
                        vec3 color = mix(colorCenter, colorMid, smoothstep(0.0, 0.45, dist));
                        color = mix(color, colorEdge, smoothstep(0.45, 1.0, dist));
                        gl_FragColor = vec4(color, 1.0);
                    }
                `}
            />
        </mesh>
    );
};

// Animated fog that transitions between moods
function AnimatedFog({ activeTab }) {
    const fogRef = useRef();
    const targetColor = useRef(new THREE.Color('#c4935a'));

    useFrame((state, delta) => {
        if (!fogRef.current) return;
        const mood = SCENE_MOODS[activeTab] || SCENE_MOODS.home;

        targetColor.current.set(mood.fogColor);
        fogRef.current.color.lerp(targetColor.current, delta * 2);
        fogRef.current.near = THREE.MathUtils.lerp(fogRef.current.near, mood.fogNear, delta * 2);
        fogRef.current.far = THREE.MathUtils.lerp(fogRef.current.far, mood.fogFar, delta * 2);
    });

    return <fog ref={fogRef} attach="fog" args={['#c4935a', 10, 35]} />;
}

// Pulsing lightformer for premium feel
function PulsingLightformer({ intensity, ...props }) {
    const ref = useRef();

    useFrame((state) => {
        if (ref.current) {
            ref.current.intensity = intensity + Math.sin(state.clock.elapsedTime * 0.5) * 0.3;
        }
    });

    return <Lightformer ref={ref} intensity={intensity} {...props} />;
}

export default function StudioEnvironment({ activeTab = 'home' }) {
    const { gl, scene } = useThree();
    const mood = SCENE_MOODS[activeTab] || SCENE_MOODS.home;

    useLayoutEffect(() => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = mood.exposure;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.setClearColor(0x000000, 0);
        scene.background = null;
    }, [gl, scene, mood.exposure]);

    // Smooth exposure transition
    useFrame((state, delta) => {
        const targetExposure = (SCENE_MOODS[activeTab] || SCENE_MOODS.home).exposure;
        gl.toneMappingExposure = THREE.MathUtils.lerp(gl.toneMappingExposure, targetExposure, delta * 2);
    });

    return (
        <>
            {/* Animated gradient background */}
            <GradientBackground activeTab={activeTab} />

            {/* Animated fog */}
            <AnimatedFog activeTab={activeTab} />

            {/* Warm ambient fill */}
            <ambientLight intensity={mood.ambientIntensity} color="#f5e4c8" />

            {/* Key light: warm golden overhead */}
            <spotLight
                position={[0, 12, 2]}
                angle={0.6}
                penumbra={1}
                intensity={mood.keyLightIntensity}
                color="#ffd48a"
                castShadow
                shadow-bias={-0.0001}
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />

            {/* Front fill */}
            <pointLight position={[0, 4, 8]} intensity={1.2} color="#ffe0b0" distance={25} decay={2} />

            {/* Back rim light */}
            <pointLight position={[0, 2, -7]} intensity={2.0} color="#e8a050" distance={20} decay={2} />

            {/* Left/Right fill */}
            <pointLight position={[-8, 3, 0]} intensity={0.8} color="#f5c878" distance={20} decay={2} />
            <pointLight position={[8, 3, 0]} intensity={0.8} color="#f5c878" distance={20} decay={2} />

            {/* HDRI Environment */}
            <Environment resolution={1024} background={false}>
                <PulsingLightformer
                    intensity={4}
                    rotation-x={Math.PI / 2}
                    position={[0, 6, -5]}
                    scale={[12, 12, 1]}
                    color="#ffd48a"
                />
                <Lightformer
                    intensity={1.5}
                    rotation-y={Math.PI / 4}
                    position={[-12, 2, -1]}
                    scale={[20, 4, 1]}
                    color="#f5c878"
                />
                <Lightformer
                    intensity={1.5}
                    rotation-y={-Math.PI / 4}
                    position={[12, 2, -1]}
                    scale={[20, 4, 1]}
                    color="#f5c878"
                />
                <Lightformer
                    intensity={1.0}
                    rotation-x={-Math.PI / 2}
                    position={[0, -3, 0]}
                    scale={[20, 20, 1]}
                    color="#e8c898"
                />
            </Environment>
        </>
    );
}
