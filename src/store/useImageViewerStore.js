import { create } from 'zustand';

const useImageViewerStore = create((set) => ({
    isOpen: false,
    image: null,
    open: (image) => set({ isOpen: true, image }),
    close: () => set({ isOpen: false, image: null }),
}));

export default useImageViewerStore;
