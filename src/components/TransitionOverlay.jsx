import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import useAppStore from '../store/useAppStore';

function TransitionOverlay() {
    const overlayRef = useRef(null);
    const isTransitioning = useAppStore((s) => s.isTransitioning);
    const prevTransitioning = useRef(false);

    useEffect(() => {
        if (!overlayRef.current) return;

        if (isTransitioning && !prevTransitioning.current) {
            // Transition IN — golden wipe appears
            gsap.fromTo(overlayRef.current,
                { opacity: 0, scaleY: 0 },
                {
                    opacity: 1,
                    scaleY: 1,
                    duration: 0.35,
                    ease: 'power3.inOut',
                }
            );
        } else if (!isTransitioning && prevTransitioning.current) {
            // Transition OUT — wipe disappears
            gsap.to(overlayRef.current, {
                opacity: 0,
                scaleY: 0,
                duration: 0.35,
                ease: 'power3.inOut',
                delay: 0.05,
            });
        }

        prevTransitioning.current = isTransitioning;
    }, [isTransitioning]);

    return (
        <div
            ref={overlayRef}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                background: 'radial-gradient(ellipse at center, rgba(26, 20, 8, 0.95) 0%, rgba(0, 0, 0, 0.98) 100%)',
                pointerEvents: 'none',
                opacity: 0,
                transformOrigin: 'center center',
                willChange: 'transform, opacity',
            }}
        >
            {/* Center golden accent line during transition */}
            <div
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '60px',
                    height: '1px',
                    background: 'linear-gradient(90deg, transparent, #d4ad7d, transparent)',
                }}
            />
        </div>
    );
}

export default TransitionOverlay;
