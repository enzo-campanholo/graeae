// How a "Click for sound" on a tile's picture tells the tile it is there, so the tile can
// offer it in its caption too: under Persona 4 a narrow tile in the grid shows it there,
// off the picture, where it never covers the scene's own HUD (stage.css picks which shows).

import { getContext, setContext } from "svelte";

/** A tile's word to the prompts on its picture: one is there, with what its click does. */
export interface SoundPrompt {
  /** A prompt is on the picture; the returned function says it has gone. */
  show(onclick: (() => void) | undefined): () => void;
}

const KEY = Symbol("sound prompt");

export const setSoundPrompt = (prompt: SoundPrompt) => setContext(KEY, prompt);

/** The tile holding this prompt, if it is in one. */
export const getSoundPrompt = () => getContext<SoundPrompt | undefined>(KEY);
