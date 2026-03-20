import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import './index.css';
import HeroScene from './canvas/HeroScene';
import CubeGallery from './canvas/CubeGallery';
import CardGallery from './canvas/CardGallery';
import MockupWall from './canvas/MockupWall';
import VideoSection from './canvas/VideoSection';
import PdfSection from './canvas/PdfSection';
import AlbumScroll from './canvas/AlbumScroll';
import { Loader, PerspectiveCamera, ScrollControls } from '@react-three/drei';
import ImageViewer from './components/ImageViewer';
import StudioEnvironment from './components/StudioEnvironment';
import FloatingParticles from './components/FloatingParticles';
import LoadingScreen from './components/LoadingScreen';
import CursorGlow from './components/CursorGlow';
import TransitionOverlay from './components/TransitionOverlay';
import useImageViewerStore from './store/useImageViewerStore';
import useAppStore from './store/useAppStore';
import { MOCKUPS } from './canvas/MockupWall';

const TABS = [
    { id: 'home', label: 'HOME' },
    { id: 'featured', label: 'FEATURED' },
    { id: 'design', label: 'DESIGN' },
    { id: 'mockups', label: 'MOCKUPS' },
    { id: 'album', label: 'ALBUM' },
    { id: 'showreel', label: 'SHOWREEL' },
    { id: 'archive', label: 'ARCHIVE' },
];

// ─── Floating Pill Navigation ───
function TabNav() {
    const activeTab = useAppStore((s) => s.activeTab);
    const setTab = useAppStore((s) => s.setTab);
    const isTransitioning = useAppStore((s) => s.isTransitioning);
    const indicatorRef = useRef(null);
    const navRef = useRef(null);
    const buttonRefs = useRef({});

    // Animate indicator position
    useEffect(() => {
        const activeButton = buttonRefs.current[activeTab];
        const nav = navRef.current;
        if (!activeButton || !nav || !indicatorRef.current) return;

        const navRect = nav.getBoundingClientRect();
        const btnRect = activeButton.getBoundingClientRect();

        gsap.to(indicatorRef.current, {
            x: btnRect.left - navRect.left,
            width: btnRect.width,
            duration: 0.4,
            ease: 'power3.out',
        });
    }, [activeTab]);

    return (
        <nav
            ref={navRef}
            style={{
                position: 'fixed',
                bottom: '28px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10000,
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                padding: '6px 8px',
                background: 'rgba(10, 8, 4, 0.85)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: '50px',
                border: '1px solid rgba(212, 173, 125, 0.15)',
                fontFamily: "'Inter', sans-serif",
                pointerEvents: 'auto',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
            }}
        >
            {/* Sliding active indicator */}
            <div
                ref={indicatorRef}
                style={{
                    position: 'absolute',
                    top: '6px',
                    left: 0,
                    height: 'calc(100% - 12px)',
                    borderRadius: '50px',
                    background: 'rgba(212, 173, 125, 0.12)',
                    border: '1px solid rgba(212, 173, 125, 0.25)',
                    pointerEvents: 'none',
                    willChange: 'transform, width',
                }}
            />

            {TABS.map((tab) => (
                <button
                    key={tab.id}
                    ref={(el) => (buttonRefs.current[tab.id] = el)}
                    onClick={() => !isTransitioning && setTab(tab.id)}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: activeTab === tab.id ? '#f5e4c8' : 'rgba(148, 163, 184, 0.6)',
                        padding: '8px 14px',
                        borderRadius: '50px',
                        cursor: isTransitioning ? 'default' : 'pointer',
                        fontSize: '10px',
                        fontWeight: activeTab === tab.id ? 600 : 400,
                        letterSpacing: '0.14em',
                        transition: 'color 0.3s ease',
                        whiteSpace: 'nowrap',
                        position: 'relative',
                        zIndex: 1,
                    }}
                    onMouseEnter={(e) => {
                        if (activeTab !== tab.id) {
                            e.target.style.color = 'rgba(245, 228, 200, 0.7)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        if (activeTab !== tab.id) {
                            e.target.style.color = 'rgba(148, 163, 184, 0.6)';
                        }
                    }}
                >
                    {tab.label}
                </button>
            ))}
        </nav>
    );
}

// ─── Hero Overlay with GSAP Animations ───
function HeroOverlay() {
    const setTab = useAppStore((s) => s.setTab);
    const containerRef = useRef(null);
    const titleRef = useRef(null);
    const subtitleRef = useRef(null);
    const buttonRef = useRef(null);

    useEffect(() => {
        const tl = gsap.timeline({ delay: 0.3 });

        // Subtitle: letter-by-letter type effect
        tl.fromTo(
            '.hero-subtitle-letter',
            { opacity: 0, y: -10 },
            {
                opacity: 1,
                y: 0,
                stagger: 0.04,
                duration: 0.3,
                ease: 'power2.out',
            },
            0
        );

        // Main title: scale up from 0 with blur
        tl.fromTo(
            titleRef.current,
            { opacity: 0, scale: 0.5, filter: 'blur(20px)' },
            {
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
                duration: 1.2,
                ease: 'power3.out',
            },
            0.5
        );

        // Button: fade in + rise
        tl.fromTo(
            buttonRef.current,
            { opacity: 0, y: 30 },
            {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: 'power2.out',
            },
            1.2
        );

        // Button glow pulse (repeating)
        gsap.to(buttonRef.current, {
            boxShadow: '0 0 30px rgba(212, 173, 125, 0.3), 0 0 60px rgba(212, 173, 125, 0.1)',
            duration: 2,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 2,
        });

        return () => tl.kill();
    }, []);

    // Mouse parallax on text
    useEffect(() => {
        const handleMouse = (e) => {
            if (!containerRef.current) return;
            const x = (e.clientX / window.innerWidth - 0.5) * 20;
            const y = (e.clientY / window.innerHeight - 0.5) * 10;
            gsap.to(containerRef.current, {
                x,
                y,
                duration: 0.8,
                ease: 'power2.out',
            });
        };
        window.addEventListener('mousemove', handleMouse);
        return () => window.removeEventListener('mousemove', handleMouse);
    }, []);

    const subtitleText = 'PORTFOLIO 2026';

    return (
        <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center pointer-events-none z-10">
            <div ref={containerRef} className="text-center">
                {/* Subtitle with letter animation */}
                <h2
                    ref={subtitleRef}
                    style={{
                        fontSize: 'clamp(0.8rem, 1.5vw, 1.2rem)',
                        color: 'rgba(212, 173, 125, 0.7)',
                        fontWeight: 300,
                        letterSpacing: '0.5em',
                        marginBottom: '20px',
                        fontFamily: "'Inter', sans-serif",
                    }}
                >
                    {subtitleText.split('').map((char, i) => (
                        <span
                            key={i}
                            className="hero-subtitle-letter"
                            style={{
                                display: 'inline-block',
                                opacity: 0,
                                minWidth: char === ' ' ? '0.3em' : undefined,
                            }}
                        >
                            {char}
                        </span>
                    ))}
                </h2>

                {/* Main title */}
                <h1
                    ref={titleRef}
                    style={{
                        fontSize: 'clamp(3rem, 10vw, 9rem)',
                        fontWeight: 700,
                        lineHeight: 0.9,
                        color: 'transparent',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        backgroundImage: 'linear-gradient(135deg, #fcf4e8 0%, #d4ad7d 50%, #9f8166 100%)',
                        letterSpacing: '-0.03em',
                        opacity: 0,
                        fontFamily: "'Inter', sans-serif",
                    }}
                >
                    CREATIVE
                    <br />
                    DESIGNER
                </h1>
            </div>

            {/* Enter button */}
            <button
                ref={buttonRef}
                className="pointer-events-auto"
                style={{
                    marginTop: '48px',
                    padding: '12px 32px',
                    border: '1px solid rgba(212, 173, 125, 0.3)',
                    borderRadius: '50px',
                    background: 'rgba(212, 173, 125, 0.06)',
                    backdropFilter: 'blur(10px)',
                    color: '#f5e4c8',
                    fontSize: '11px',
                    fontWeight: 500,
                    letterSpacing: '0.3em',
                    cursor: 'pointer',
                    fontFamily: "'Inter', sans-serif",
                    transition: 'all 0.3s ease',
                    opacity: 0,
                }}
                onClick={() => setTab('featured')}
                onMouseEnter={(e) => {
                    e.target.style.background = 'rgba(212, 173, 125, 0.15)';
                    e.target.style.borderColor = 'rgba(212, 173, 125, 0.5)';
                    e.target.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                    e.target.style.background = 'rgba(212, 173, 125, 0.06)';
                    e.target.style.borderColor = 'rgba(212, 173, 125, 0.3)';
                    e.target.style.transform = 'scale(1)';
                }}
            >
                ENTER EXPERIENCE
            </button>
        </div>
    );
}

// ─── Section Title Overlay ───
function SectionTitle({ title, subtitle }) {
    const ref = useRef(null);

    useEffect(() => {
        if (!ref.current) return;
        gsap.fromTo(ref.current,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', delay: 0.5 }
        );
    }, [title]);

    return (
        <div
            ref={ref}
            style={{
                position: 'fixed',
                top: '32px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10001,
                textAlign: 'center',
                pointerEvents: 'none',
                fontFamily: "'Inter', sans-serif",
            }}
        >
            <div style={{
                fontSize: '12px',
                letterSpacing: '0.4em',
                color: '#8b7355',
                fontWeight: 500,
                marginBottom: '8px',
                textShadow: '0 1px 8px rgba(255,255,255,0.3)',
            }}>
                {subtitle}
            </div>
            <div style={{
                fontSize: '18px',
                letterSpacing: '0.2em',
                color: '#1a1410',
                fontWeight: 700,
                textShadow: '0 1px 10px rgba(255,255,255,0.2)',
            }}>
                {title}
            </div>
        </div>
    );
}

const SECTION_INFO = {
    home: { title: '', subtitle: '' },
    featured: { title: 'FEATURED WORK', subtitle: 'SELECTED PROJECTS' },
    design: { title: 'DESIGN SHOWCASE', subtitle: 'CREATIVE WORK' },
    mockups: { title: 'MOCKUP GALLERY', subtitle: 'BRAND APPLICATIONS' },
    album: { title: 'ALBUM VAULT', subtitle: 'COMPLETE COLLECTION' },
    showreel: { title: 'SHOWREEL', subtitle: 'MOTION & VIDEO' },
    archive: { title: 'ARCHIVE', subtitle: 'RESOURCES & LINKS' },
};

// ─── Mockup Navigation (rendered outside Canvas to avoid blocking 3D pointer events) ───
function MockupNav() {
    const activeIndex = useAppStore((s) => s.mockupIndex);
    const setIndex = useAppStore((s) => s.setMockupIndex);
    const goNext = useAppStore((s) => s.mockupNext);
    const goPrev = useAppStore((s) => s.mockupPrev);

    return (
        <div style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            paddingBottom: '100px',
            pointerEvents: 'none',
            boxSizing: 'border-box',
            zIndex: 50,
        }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 16px',
                background: 'rgba(10, 8, 4, 0.85)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: '16px',
                border: '1px solid rgba(212, 173, 125, 0.12)',
                pointerEvents: 'auto',
                fontFamily: "'Inter', sans-serif",
                userSelect: 'none',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
            }}>
                {/* Prev arrow */}
                <button
                    onClick={goPrev}
                    style={{
                        background: 'none',
                        border: '1px solid rgba(212, 173, 125, 0.15)',
                        color: 'rgba(255, 212, 138, 0.6)',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.3s ease',
                        flexShrink: 0,
                        padding: 0,
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255, 212, 138, 0.5)';
                        e.currentTarget.style.color = '#ffd48a';
                        e.currentTarget.style.background = 'rgba(255, 212, 138, 0.08)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(212, 173, 125, 0.15)';
                        e.currentTarget.style.color = 'rgba(255, 212, 138, 0.6)';
                        e.currentTarget.style.background = 'none';
                    }}
                >
                    ‹
                </button>

                {/* Thumbnails */}
                {MOCKUPS.map((m, i) => (
                    <div
                        key={i}
                        onClick={() => setIndex(i)}
                        style={{
                            width: '48px',
                            height: '32px',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            cursor: 'pointer',
                            border: i === activeIndex
                                ? '2px solid rgba(255, 212, 138, 0.7)'
                                : '1px solid rgba(255, 255, 255, 0.08)',
                            opacity: i === activeIndex ? 1 : 0.5,
                            transition: 'all 0.3s ease',
                            flexShrink: 0,
                            position: 'relative',
                        }}
                        onMouseEnter={(e) => { if (i !== activeIndex) e.currentTarget.style.opacity = '0.8'; }}
                        onMouseLeave={(e) => { if (i !== activeIndex) e.currentTarget.style.opacity = '0.5'; }}
                    >
                        <img
                            src={m.url}
                            alt={m.label}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                            }}
                        />
                        {i === activeIndex && (
                            <div style={{
                                position: 'absolute',
                                bottom: '-6px',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                width: '4px',
                                height: '4px',
                                borderRadius: '50%',
                                background: '#ffd48a',
                                boxShadow: '0 0 6px rgba(255, 212, 138, 0.5)',
                            }} />
                        )}
                    </div>
                ))}

                {/* Next arrow */}
                <button
                    onClick={goNext}
                    style={{
                        background: 'none',
                        border: '1px solid rgba(212, 173, 125, 0.15)',
                        color: 'rgba(255, 212, 138, 0.6)',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.3s ease',
                        flexShrink: 0,
                        padding: 0,
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255, 212, 138, 0.5)';
                        e.currentTarget.style.color = '#ffd48a';
                        e.currentTarget.style.background = 'rgba(255, 212, 138, 0.08)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(212, 173, 125, 0.15)';
                        e.currentTarget.style.color = 'rgba(255, 212, 138, 0.6)';
                        e.currentTarget.style.background = 'none';
                    }}
                >
                    ›
                </button>

                {/* Label */}
                <div style={{
                    marginLeft: '4px',
                    paddingLeft: '12px',
                    borderLeft: '1px solid rgba(212, 173, 125, 0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1px',
                    minWidth: '80px',
                }}>
                    <span style={{
                        fontSize: '9px',
                        letterSpacing: '0.2em',
                        color: 'rgba(255, 212, 138, 0.6)',
                        fontWeight: 500,
                    }}>
                        {MOCKUPS[activeIndex].label}
                    </span>
                    <span style={{
                        fontSize: '8px',
                        letterSpacing: '0.1em',
                        color: 'rgba(212, 173, 125, 0.3)',
                        fontWeight: 300,
                    }}>
                        {MOCKUPS[activeIndex].desc}
                    </span>
                </div>
            </div>
        </div>
    );
}

// ─── Active Scene Switcher ───
function ActiveScene({ activeTab }) {
    switch (activeTab) {
        case 'home':
            return <HeroScene position={[0, 0, 0]} />;
        case 'featured':
            return <CubeGallery position={[0, 0, 0]} />;
        case 'design':
            return <CardGallery position={[0, 0, 0]} />;
        case 'mockups':
            return <MockupWall position={[0, 0, 0]} />;
        case 'album':
            return (
                <ScrollControls pages={30} damping={0.2} style={{ top: '64px' }}>
                    <AlbumScroll position={[0, 0, 0]} />
                </ScrollControls>
            );
        case 'showreel':
            return <VideoSection position={[0, 0, 0]} />;
        case 'archive':
            return <PdfSection position={[0, 0, 0]} />;
        default:
            return null;
    }
}

// ─── Main App ───
function App() {
    const isLoaded = useAppStore((s) => s.isLoaded);
    const activeTab = useAppStore((s) => s.activeTab);
    const isViewerOpen = useImageViewerStore((state) => state.isOpen);
    const viewerImage = useImageViewerStore((state) => state.image);
    const closeViewer = useImageViewerStore((state) => state.close);

    const sectionInfo = SECTION_INFO[activeTab] || { title: '', subtitle: '' };

    return (
        <div className="w-full h-screen relative bg-transparent">
            {/* Loading Screen */}
            {!isLoaded && <LoadingScreen />}

            {/* 3D Canvas */}
            <Canvas
                dpr={[1, 2]}
                gl={{
                    antialias: true,
                    powerPreference: 'high-performance',
                    stencil: false,
                    depth: true,
                }}
                performance={{ min: 0.5 }}
            >
                <PerspectiveCamera makeDefault position={[0, 0, 8]} />
                <StudioEnvironment activeTab={activeTab} />
                <FloatingParticles />
                <Suspense fallback={null}>
                    <ActiveScene activeTab={activeTab} />
                </Suspense>
            </Canvas>

            {/* Tab Navigation */}
            {isLoaded && <TabNav />}

            {/* Section Title (non-home) */}
            {isLoaded && activeTab !== 'home' && sectionInfo.title && (
                <SectionTitle
                    key={activeTab}
                    title={sectionInfo.title}
                    subtitle={sectionInfo.subtitle}
                />
            )}

            {/* Mockup Navigation (only on mockups tab) */}
            {isLoaded && activeTab === 'mockups' && <MockupNav />}

            {/* Hero Overlay (only on home tab) */}
            {isLoaded && activeTab === 'home' && <HeroOverlay />}

            {/* Transition Overlay */}
            <TransitionOverlay />

            {/* Cursor Glow */}
            {isLoaded && <CursorGlow />}

            {/* Global Image Viewer */}
            {isViewerOpen && (
                <ImageViewer
                    image={viewerImage}
                    onClose={closeViewer}
                />
            )}

            <Loader />
        </div>
    );
}

export default App;
