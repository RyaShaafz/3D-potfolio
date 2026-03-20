import { create } from 'zustand';

const useAppStore = create((set, get) => ({
    // Loading state
    isLoaded: false,
    loadProgress: 0,
    setLoaded: () => set({ isLoaded: true, loadProgress: 100 }),
    setLoadProgress: (progress) => set({ loadProgress: progress }),

    // Tab navigation
    activeTab: 'home',
    previousTab: null,
    isTransitioning: false,

    setTab: (tab) => {
        const { activeTab, isTransitioning } = get();
        if (tab === activeTab || isTransitioning) return;

        set({ isTransitioning: true, previousTab: activeTab });

        // Delay the actual tab switch to allow transition animation
        setTimeout(() => {
            set({ activeTab: tab });
        }, 400);

        // End transition after animation completes
        setTimeout(() => {
            set({ isTransitioning: false });
        }, 800);
    },

    // Direct tab set (no transition, used for initial load)
    setTabDirect: (tab) => set({ activeTab: tab, previousTab: null }),

    // Cursor tracking
    cursorPos: { x: 0, y: 0 },
    setCursor: (x, y) => set({ cursorPos: { x, y } }),

    // Mockup navigation
    mockupIndex: 0,
    setMockupIndex: (i) => set({ mockupIndex: i }),
    mockupNext: () => set((s) => ({ mockupIndex: (s.mockupIndex + 1) % 5 })),
    mockupPrev: () => set((s) => ({ mockupIndex: (s.mockupIndex - 1 + 5) % 5 })),
}));

export default useAppStore;
