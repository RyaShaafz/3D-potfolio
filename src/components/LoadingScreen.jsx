import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import useAppStore from '../store/useAppStore';

function LoadingScreen() {
    const containerRef = useRef(null);
    const titleRef = useRef(null);
    const subtitleRef = useRef(null);
    const barRef = useRef(null);
    const barFillRef = useRef(null);
    const counterRef = useRef(null);
    const setLoaded = useAppStore((s) => s.setLoaded);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const tl = gsap.timeline({
            onComplete: () => {
                // Fade out the entire loading screen
                gsap.to(containerRef.current, {
                    opacity: 0,
                    duration: 0.6,
                    ease: 'power2.inOut',
                    onComplete: () => setLoaded(),
                });
            },
        });

        // Animate progress bar
        tl.to({ val: 0 }, {
            val: 100,
            duration: 2.5,
            ease: 'power2.inOut',
            onUpdate: function () {
                const v = Math.round(this.targets()[0].val);
                setProgress(v);
                if (barFillRef.current) {
                    barFillRef.current.style.width = `${v}%`;
                }
                if (counterRef.current) {
                    counterRef.current.textContent = `${v}%`;
                }
            },
        });

        // Title letters animate in (staggered)
        tl.fromTo(
            '.loading-letter',
            { opacity: 0, y: 40, rotateX: -90 },
            {
                opacity: 1, y: 0, rotateX: 0,
                stagger: 0.06,
                duration: 0.5,
                ease: 'back.out(1.7)',
            },
            0.3
        );

        // Subtitle fade in
        tl.fromTo(
            subtitleRef.current,
            { opacity: 0, y: 20, filter: 'blur(10px)' },
            { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power2.out' },
            1.2
        );

        // Progress bar shimmer
        tl.fromTo(
            barRef.current,
            { opacity: 0, scaleX: 0 },
            { opacity: 1, scaleX: 1, duration: 0.6, ease: 'power2.out' },
            0.1
        );

        return () => tl.kill();
    }, [setLoaded]);

    const titleLetters = 'SURIYA H'.split('');

    return (
        <div
            ref={containerRef}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 100000,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'radial-gradient(ellipse at center, #1a1408 0%, #0a0804 50%, #000000 100%)',
                fontFamily: "'Inter', sans-serif",
                overflow: 'hidden',
            }}
        >
            {/* Background golden particles */}
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
                {Array.from({ length: 30 }).map((_, i) => (
                    <div
                        key={i}
                        className="loading-particle"
                        style={{
                            position: 'absolute',
                            width: `${2 + Math.random() * 3}px`,
                            height: `${2 + Math.random() * 3}px`,
                            borderRadius: '50%',
                            background: `rgba(212, 173, 125, ${0.2 + Math.random() * 0.4})`,
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animation: `floatParticle ${3 + Math.random() * 4}s ease-in-out infinite`,
                            animationDelay: `${Math.random() * 3}s`,
                        }}
                    />
                ))}
            </div>

            {/* Title */}
            <div
                ref={titleRef}
                style={{
                    display: 'flex',
                    gap: '4px',
                    marginBottom: '12px',
                    perspective: '600px',
                }}
            >
                {titleLetters.map((letter, i) => (
                    <span
                        key={i}
                        className="loading-letter"
                        style={{
                            display: 'inline-block',
                            fontSize: 'clamp(2.5rem, 6vw, 5rem)',
                            fontWeight: 700,
                            color: 'transparent',
                            backgroundClip: 'text',
                            WebkitBackgroundClip: 'text',
                            backgroundImage: 'linear-gradient(135deg, #fcf4e8, #d4ad7d, #9f8166)',
                            letterSpacing: '0.08em',
                            opacity: 0,
                            transformStyle: 'preserve-3d',
                            minWidth: letter === ' ' ? '0.3em' : undefined,
                        }}
                    >
                        {letter}
                    </span>
                ))}
            </div>

            {/* Subtitle */}
            <div
                ref={subtitleRef}
                style={{
                    fontSize: 'clamp(0.7rem, 1.5vw, 1rem)',
                    fontWeight: 300,
                    letterSpacing: '0.5em',
                    color: 'rgba(212, 173, 125, 0.6)',
                    marginBottom: '48px',
                    opacity: 0,
                }}
            >
                CREATIVE DESIGNER
            </div>

            {/* Progress bar */}
            <div
                ref={barRef}
                style={{
                    width: 'clamp(200px, 30vw, 300px)',
                    height: '2px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    borderRadius: '2px',
                    overflow: 'hidden',
                    position: 'relative',
                    transformOrigin: 'center',
                }}
            >
                <div
                    ref={barFillRef}
                    style={{
                        height: '100%',
                        width: '0%',
                        background: 'linear-gradient(90deg, #d4ad7d, #ffd48a, #d4ad7d)',
                        borderRadius: '2px',
                        transition: 'none',
                        boxShadow: '0 0 12px rgba(212, 173, 125, 0.5)',
                    }}
                />
            </div>

            {/* Counter */}
            <div
                ref={counterRef}
                style={{
                    marginTop: '16px',
                    fontSize: '12px',
                    fontWeight: 400,
                    letterSpacing: '0.2em',
                    color: 'rgba(212, 173, 125, 0.4)',
                    fontVariantNumeric: 'tabular-nums',
                }}
            >
                0%
            </div>
        </div>
    );
}

export default LoadingScreen;
