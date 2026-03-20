import { useScroll } from '@react-three/drei';

function HeroOverlay() {
    const scroll = useScroll();

    return (
        <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center pointer-events-none z-10">
            {/* Opt 6: Replaced framer-motion with CSS @keyframes — saves ~40KB gzipped */}
            <div className="text-center hero-fade-in">
                <h2 className="text-xl md:text-2xl text-accent font-light tracking-[0.5em] mb-4">
                    PORTFOLIO 2026
                </h2>
                <h1 className="text-6xl md:text-9xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-500 tracking-tighter mix-blend-overlay">
                    CREATIVE
                    <br />
                    DESIGNER
                </h1>
            </div>

            <button
                className="hero-button-in mt-12 px-8 py-3 border border-white/20 rounded-full bg-white/5 backdrop-blur-sm text-white font-medium tracking-widest hover:bg-white/10 hover:border-accent/50 hover:scale-110 active:scale-95 transition-all pointer-events-auto"
                onClick={() => {
                    scroll.el.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
                }}
            >
                ENTER EXPERIENCE
            </button>
        </div>
    );
}

export default HeroOverlay;
