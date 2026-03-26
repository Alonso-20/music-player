import { create } from 'zustand';
import { MusicFile } from '../services/MusicScanner';

interface PlayerStore {
  library: MusicFile[];
  currentTrack: MusicFile | null;
  isPlaying: boolean;
  searchQuery: string;
  filterExt: string | null;
  setLibrary: (tracks: MusicFile[]) => void;
  setCurrentTrack: (track: MusicFile | null) => void;
  setIsPlaying: (playing: boolean) => void;
  setSearchQuery: (q: string) => void;
  setFilterExt: (ext: string | null) => void;
}

export const usePlayerStore = create<PlayerStore>(set => ({
  library: [],
  currentTrack: null,
  isPlaying: false,
  searchQuery: '',
  filterExt: null,
  setLibrary: library => set({ library }),
  setCurrentTrack: track => set({ currentTrack: track }),
  setIsPlaying: playing => set({ isPlaying: playing }),
  setSearchQuery: q => set({ searchQuery: q }),
  setFilterExt: ext => set({ filterExt: ext }),
}));
