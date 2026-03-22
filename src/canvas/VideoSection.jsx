import { useRef, useState, useCallback, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Html, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';

function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Cinematic ambient glow behind screen ───
function CinemaGlow() {
    const meshRef = useRef();
    const mesh2Ref = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (meshRef.current) {
            meshRef.current.material.opacity = 0.08 + Math.sin(t * 0.5) * 0.03;
        }
        if (mesh2Ref.current) {
            mesh2Ref.current.material.opacity = 0.04 + Math.sin(t * 0.7 + 1) * 0.02;
            mesh2Ref.current.rotation.z = Math.sin(t * 0.1) * 0.02;
        }
    });

    return (
        <group>
            {/* Inner warm glow */}
            <mesh ref={meshRef} position={[0, 0.2, -0.5]}>
                <planeGeometry args={[13, 8]} />
                <meshBasicMaterial
                    color="#ffd48a"
                    transparent
                    opacity={0.08}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
            {/* Outer soft glow */}
            <mesh ref={mesh2Ref} position={[0, 0.2, -0.8]}>
                <planeGeometry args={[18, 11]} />
                <meshBasicMaterial
                    color="#d4ad7d"
                    transparent
                    opacity={0.03}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
        </group>
    );
}

// ─── Cinematic light beams from the screen ───
function LightBeams() {
    const groupRef = useRef();

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.children.forEach((beam, i) => {
                if (beam.material) {
                    beam.material.opacity = 0.015 + Math.sin(state.clock.elapsedTime * 0.3 + i * 0.5) * 0.008;
                }
            });
        }
    });

    const beams = useMemo(() =>
        Array.from({ length: 5 }, (_, i) => ({
            x: (i - 2) * 2.5,
            width: 0.15 + Math.random() * 0.2,
            length: 8 + Math.random() * 4,
            opacity: 0.01 + Math.random() * 0.02,
        })),
        []
    );

    return (
        <group ref={groupRef} position={[0, 0, 0]}>
            {beams.map((beam, i) => (
                <mesh
                    key={i}
                    position={[beam.x, 0, beam.length / 2]}
                    rotation={[Math.PI / 2, 0, 0]}
                >
                    <planeGeometry args={[beam.width, beam.length]} />
                    <meshBasicMaterial
                        color="#ffd48a"
                        transparent
                        opacity={beam.opacity}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                        side={THREE.DoubleSide}
                    />
                </mesh>
            ))}
        </group>
    );
}

// ─── Edge particle effect (premium) ───
function EdgeParticles() {
    const pointsRef = useRef();
    const count = 150;

    const { positions, velocities } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const velocities = [];
        for (let i = 0; i < count; i++) {
            const side = Math.floor(Math.random() * 4);
            let x, y;
            switch (side) {
                case 0: x = -5.15; y = (Math.random() - 0.5) * 5.625; break;
                case 1: x = 5.15; y = (Math.random() - 0.5) * 5.625; break;
                case 2: x = (Math.random() - 0.5) * 10.3; y = 2.8125; break;
                case 3: x = (Math.random() - 0.5) * 10.3; y = -2.8125; break;
                default: x = 0; y = 0;
            }
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = 0;
            velocities.push({
                x: (Math.random() - 0.5) * 0.015,
                y: (Math.random() - 0.5) * 0.015 + 0.003,
                life: Math.random(),
                side,
            });
        }
        return { positions, velocities };
    }, []);

    useFrame((state, delta) => {
        if (!pointsRef.current) return;
        const pos = positions;
        for (let i = 0; i < count; i++) {
            const v = velocities[i];
            v.life -= delta * 0.25;
            if (v.life <= 0) {
                v.life = 1;
                const side = Math.floor(Math.random() * 4);
                switch (side) {
                    case 0: pos[i * 3] = -5.15; pos[i * 3 + 1] = (Math.random() - 0.5) * 5.625; break;
                    case 1: pos[i * 3] = 5.15; pos[i * 3 + 1] = (Math.random() - 0.5) * 5.625; break;
                    case 2: pos[i * 3] = (Math.random() - 0.5) * 10.3; pos[i * 3 + 1] = 2.8125; break;
                    case 3: pos[i * 3] = (Math.random() - 0.5) * 10.3; pos[i * 3 + 1] = -2.8125; break;
                }
            }
            pos[i * 3] += v.x;
            pos[i * 3 + 1] += v.y;
        }
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <points ref={pointsRef} position={[0, 0.2, 0]}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" array={positions} count={count} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial
                color="#ffd48a"
                size={0.04}
                transparent
                opacity={0.5}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                sizeAttenuation
            />
        </points>
    );
}

// ─── Cinematic letterbox bars ───
function LetterboxBars() {
    return (
        <Html fullscreen style={{ pointerEvents: 'none' }}>
            {/* Top bar */}
            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: '60px',
                background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, transparent 100%)',
                zIndex: 5,
            }} />
            {/* Bottom bar */}
            <div style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                height: '80px',
                background: 'linear-gradient(0deg, rgba(0,0,0,0.6) 0%, transparent 100%)',
                zIndex: 5,
            }} />
        </Html>
    );
}

function VideoSection(props) {
    const meshRef = useRef();
    const frameRef = useRef();
    const [videoElement, setVideoElement] = useState(null);
    const [texture, setTexture] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [progress, setProgress] = useState(0);
    const [videoReady, setVideoReady] = useState(false);
    const [hovered, setHovered] = useState(false);
    const progressBarRef = useRef(null);
    const videoInitRef = useRef(false);
    const entranceProgress = useRef(0);

    // Floating + hover tilt + entrance
    useFrame((state, delta) => {
        if (!meshRef.current) return;

        // Entrance
        entranceProgress.current = Math.min(entranceProgress.current + delta * 1.2, 1);
        const ease = 1 - Math.pow(1 - entranceProgress.current, 4);

        const entranceScale = THREE.MathUtils.lerp(0.6, 1, ease);
        const entranceY = THREE.MathUtils.lerp(-2, 0, ease);
        const entranceOpacity = ease;

        meshRef.current.scale.setScalar(entranceScale);
        meshRef.current.position.y = entranceY + Math.sin(state.clock.elapsedTime * 0.4) * 0.08;

        if (hovered) {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, state.mouse.y * 0.04, 0.06);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, -state.mouse.x * 0.04, 0.06);
        } else {
            meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, 0.04);
            meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, 0, 0.04);
        }

        // Frame glow
        if (frameRef.current) {
            frameRef.current.material.emissiveIntensity = THREE.MathUtils.lerp(
                frameRef.current.material.emissiveIntensity,
                hovered ? 0.35 : isPlaying ? 0.2 : 0.1,
                delta * 3
            );
        }
    });

    const initVideo = useCallback(() => {
        if (videoInitRef.current) return videoElement;
        videoInitRef.current = true;

        const video = document.createElement('video');
        video.src = '/media/showreel_web.mp4';
        video.crossOrigin = 'anonymous';
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';

        video.addEventListener('loadedmetadata', () => setDuration(video.duration));
        video.addEventListener('loadeddata', () => {
            const tex = new THREE.VideoTexture(video);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            setTexture(tex);
            setVideoElement(video);
            setVideoReady(true);
            video.play().catch(console.error);
        });

        let lastUpdate = 0;
        video.addEventListener('timeupdate', () => {
            const now = performance.now();
            if (now - lastUpdate < 250) return;
            lastUpdate = now;
            setCurrentTime(video.currentTime);
            if (video.duration) setProgress((video.currentTime / video.duration) * 100);
        });

        video.addEventListener('play', () => setIsPlaying(true));
        video.addEventListener('pause', () => setIsPlaying(false));

        video.style.position = 'fixed';
        video.style.top = '0';
        video.style.left = '0';
        video.style.width = '1px';
        video.style.height = '1px';
        video.style.opacity = '0.01';
        video.style.pointerEvents = 'none';
        video.style.zIndex = '-9999';
        document.body.appendChild(video);

        const handleFullscreenChange = () => {
            if (!document.fullscreenElement) {
                video.style.opacity = '0.01';
                video.style.zIndex = '-9999';
            }
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

        return video;
    }, [videoElement]);

    useState(() => {
        return () => {
            if (videoInitRef.current && videoElement) {
                videoElement.pause();
                videoElement.src = '';
                videoElement.load();
                if (videoElement.parentNode) videoElement.parentNode.removeChild(videoElement);
            }
        };
    }, []);

    const togglePlay = useCallback(() => {
        if (!videoReady) { initVideo(); return; }
        if (!videoElement) return;
        if (isPlaying) videoElement.pause();
        else videoElement.play().catch(console.error);
    }, [videoElement, isPlaying, videoReady, initVideo]);

    const toggleMute = useCallback(() => {
        if (!videoElement) return;
        videoElement.muted = !videoElement.muted;
        setIsMuted(videoElement.muted);
    }, [videoElement]);

    const toggleFullScreen = useCallback(() => {
        if (!videoElement) return;
        try {
            if (document.fullscreenElement) {
                document.exitFullscreen();
            } else {
                videoElement.style.opacity = '1';
                videoElement.style.zIndex = '9999';
                if (videoElement.requestFullscreen) videoElement.requestFullscreen();
                else if (videoElement.webkitRequestFullscreen) videoElement.webkitRequestFullscreen();
            }
        } catch (err) {
            console.error("Fullscreen error:", err);
            videoElement.style.opacity = '0.01';
            videoElement.style.zIndex = '-9999';
        }
    }, [videoElement]);

    const handleSeek = useCallback((e) => {
        if (!videoElement || !progressBarRef.current) return;
        const rect = progressBarRef.current.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const ratio = Math.max(0, Math.min(1, clickX / rect.width));
        videoElement.currentTime = ratio * videoElement.duration;
    }, [videoElement]);

    useFrame(() => {
        if (texture && isPlaying) texture.needsUpdate = true;
    });

    return (
        <group {...props}>
            {/* Cinema glow */}
            <CinemaGlow />

            {/* Light beams */}
            <LightBeams />

            {/* Edge particles */}
            <EdgeParticles />

            {/* Letterbox bars */}
            <LetterboxBars />

            {/* Video container with hover tilt */}
            <group
                ref={meshRef}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                {/* Video Screen */}
                <mesh onClick={togglePlay}>
                    <planeGeometry args={[10, 5.625]} />
                    {texture ? (
                        <meshBasicMaterial map={texture} side={THREE.FrontSide} toneMapped={false} />
                    ) : (
                        <meshBasicMaterial color="#0a0804" />
                    )}
                </mesh>

                {/* Premium frame border */}
                <mesh ref={frameRef} position={[0, 0, -0.05]}>
                    <planeGeometry args={[10.3, 5.925]} />
                    <meshPhysicalMaterial
                        color="#1a1408"
                        emissive="#ffd48a"
                        emissiveIntensity={0.15}
                        roughness={0.1}
                        metalness={0.9}
                        clearcoat={1}
                        clearcoatRoughness={0.1}
                    />
                </mesh>

                {/* Corner accents */}
                {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([cx, cy], i) => (
                    <mesh key={i} position={[cx * 5.18, cy * 2.99, 0.01]} pointerEvents="none">
                        <circleGeometry args={[0.04, 16]} />
                        <meshBasicMaterial
                            color="#ffd48a"
                            transparent
                            opacity={0.5}
                        />
                    </mesh>
                ))}

                {/* Play overlay when not playing */}
                {!isPlaying && videoReady && (
                    <mesh position={[0, 0, 0.02]} onClick={togglePlay}>
                        <circleGeometry args={[0.6, 32]} />
                        <meshBasicMaterial
                            color="#ffd48a"
                            transparent
                            opacity={0.15}
                        />
                    </mesh>
                )}
            </group>

            {/* Golden floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.5, 0]}>
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial
                    color="#d4ad7d"
                    emissive="#ffd48a"
                    emissiveIntensity={0.15}
                    roughness={0.45}
                    metalness={0.35}
                />
            </mesh>

            {/* Video Controls - Premium design */}
            <Html
                position={[0, -2.2, 0]}
                center
                transform
                distanceFactor={10}
                style={{ pointerEvents: 'auto' }}
                zIndexRange={[1, 0]}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 20px',
                        background: 'rgba(10, 8, 4, 0.9)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        borderRadius: '50px',
                        border: '1px solid rgba(212, 173, 125, 0.12)',
                        minWidth: '380px',
                        fontFamily: "'Inter', sans-serif",
                        userSelect: 'none',
                        transform: 'scale(0.55)',
                        transformOrigin: 'top center',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.03)',
                    }}
                >
                    {/* Play/Pause */}
                    <button
                        onClick={togglePlay}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#ffd48a',
                            fontSize: '16px',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            lineHeight: 1,
                            transition: 'transform 0.2s ease',
                        }}
                        onMouseEnter={(e) => e.target.style.transform = 'scale(1.2)'}
                        onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                    >
                        {isPlaying ? '❚❚' : '▶'}
                    </button>

                    {/* Current time */}
                    <span style={{
                        color: 'rgba(255, 212, 138, 0.7)',
                        fontSize: '11px',
                        fontVariantNumeric: 'tabular-nums',
                        minWidth: '38px',
                        whiteSpace: 'nowrap',
                        fontWeight: 300,
                    }}>
                        {formatTime(currentTime)}
                    </span>

                    {/* Progress bar */}
                    <div
                        ref={progressBarRef}
                        onClick={handleSeek}
                        style={{
                            flex: 1,
                            height: '3px',
                            background: 'rgba(255, 255, 255, 0.06)',
                            borderRadius: '2px',
                            cursor: 'pointer',
                            position: 'relative',
                            minWidth: '200px',
                        }}
                    >
                        <div style={{
                            width: `${progress}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #d4ad7d, #ffd48a)',
                            borderRadius: '2px',
                            transition: 'width 0.1s linear',
                        }} />
                        <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: `${progress}%`,
                            transform: 'translate(-50%, -50%)',
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: '#ffd48a',
                            boxShadow: '0 0 10px rgba(255, 212, 138, 0.4)',
                            transition: 'transform 0.15s ease',
                        }} />
                    </div>

                    {/* Duration */}
                    <span style={{
                        color: 'rgba(212, 173, 125, 0.35)',
                        fontSize: '11px',
                        fontVariantNumeric: 'tabular-nums',
                        minWidth: '38px',
                        whiteSpace: 'nowrap',
                        fontWeight: 300,
                    }}>
                        {formatTime(duration)}
                    </span>

                    {/* Mute */}
                    <button
                        onClick={toggleMute}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: isMuted ? 'rgba(212, 173, 125, 0.3)' : '#ffd48a',
                            fontSize: '14px',
                            cursor: 'pointer',
                            padding: '4px 6px',
                            lineHeight: 1,
                            transition: 'all 0.2s ease',
                        }}
                    >
                        {isMuted ? '🔇' : '🔊'}
                    </button>

                    {/* Fullscreen */}
                    <button
                        onClick={toggleFullScreen}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#ffd48a',
                            fontSize: '16px',
                            cursor: 'pointer',
                            padding: '4px 6px',
                            lineHeight: 1,
                            transition: 'transform 0.2s ease',
                        }}
                        onMouseEnter={(e) => e.target.style.transform = 'scale(1.15)'}
                        onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                        title="Full Screen"
                    >
                        ⛶
                    </button>
                </div>
            </Html>

            {/* Ambient lights */}
            <pointLight position={[0, 3, 3]} intensity={1.5} color="#ffd48a" distance={10} decay={2} />
            <pointLight position={[-5, 0, 2]} intensity={0.5} color="#d4ad7d" distance={8} decay={2} />
            <pointLight position={[5, 0, 2]} intensity={0.5} color="#d4ad7d" distance={8} decay={2} />
        </group>
    );
}

export default VideoSection;
