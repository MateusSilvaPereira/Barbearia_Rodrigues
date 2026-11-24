import { create } from "zustand";

interface RouteProgressState {
  active: boolean;
  start: () => void;
  done: () => void;
}

export const useRouteProgressStore = create<RouteProgressState>((set) => ({
  active: false,
  start: () => set({ active: true }),
  done: () => set({ active: false }),
}));
