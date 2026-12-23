import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api.js";
import { connectAudio } from "./player/audio.js";
import player from "./player/playerSlice.js";

export const store = configureStore({
  reducer: { player, [api.reducerPath]: api.reducer },
  middleware: (standard) => standard().concat(api.middleware),
});

connectAudio(store);
