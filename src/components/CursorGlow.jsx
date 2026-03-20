import { useEffect, useRef } from 'react';

function CursorGlow() {
    const glowRef = useRef(null);
    const pos = useRef({ x: 0, y: 0 });
    const target = useRef({ x: 0, y: 0 });
    const rafId = useRef(null);

    useEffect(() => {
        const handleMouseMove = (e) => {
            target.current.x = e.clientX;
            target.current.y = e.clientY;
        };

        const animate = () => {
            // Smooth lerp follow
            pos.current.x += (target.current.x - pos.current.x) * 0.15;
            pos.current.y += (target.current.y - pos.current.y) * 0.15;

            if (glowRef.current) {
                glowRef.current.style.transform = `translate(${pos.current.x - 150}px, ${pos.current.y - 150}px)`;
            }

            rafId.current = requestAnimationFrame(animate);
        };

        window.addEventListener('mousemove', handleMouseMove);
        rafId.current = requestAnimationFrame(animate);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            if (rafId.current) cancelAnimationFrame(rafId.current);
        };
    }, []);

    return (
        <div
            ref={glowRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '300px',
                height: '300px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(212,173,125,0.08) 0%, rgba(212,173,125,0.03) 40%, transparent 70%)',
                pointerEvents: 'none',
                zIndex: 99998,
                willChange: 'transform',
                mixBlendMode: 'screen',
            }}
        />
    );
}

export default CursorGlow;
