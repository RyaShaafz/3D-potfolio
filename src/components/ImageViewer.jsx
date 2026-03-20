import { useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

function ImageViewer({ image, onClose }) {
    // Lock body scroll on mount
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
        };
    }, []);

    // Handle ESC key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    // Log image prop for debugging
    console.log('ImageViewer rendering with image:', image);

    // Use Portal to render outside of any overflow:hidden or z-index traps
    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/90 backdrop-blur-md"
            style={{ zIndex: 99999 }} // Force inline style for safety
            onClick={(e) => {
                // Close if clicking the background wrapper
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {/* Close Button */}
            <button
                onClick={onClose}
                className="absolute top-8 right-8 text-white/70 hover:text-white text-4xl font-light transition-colors z-[502] cursor-pointer"
                aria-label="Close"
            >
                &times;
            </button>

            {/* Zoom/Pan Wrapper */}
            <div className="w-full h-full flex items-center justify-center">
                <TransformWrapper
                    initialScale={1}
                    minScale={1}
                    maxScale={3}
                    centerOnInit={true}
                    wheel={{ step: 0.1 }}
                    panning={{ disabled: false }}
                >
                    {({ zoomIn, zoomOut, resetTransform }) => (
                        <TransformComponent
                            wrapperStyle={{ width: '100vw', height: '100vh' }}
                            contentStyle={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}
                        >
                            <img
                                src={image}
                                alt="Full View"
                                className="max-h-[85vh] max-w-[90vw] object-contain shadow-2xl cursor-grab active:cursor-grabbing block"
                                draggable={false}
                                onLoad={() => console.log('Image loaded:', image)}
                                onError={(e) => console.error('Image failed to load:', e)}
                            />
                        </TransformComponent>
                    )}
                </TransformWrapper>
            </div>

            {/* Hint */}
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 text-white/50 text-sm pointer-events-none select-none">
                Scroll to Zoom • Drag to Pan
            </div>
        </div>,
        document.body
    );
}

export default ImageViewer;
