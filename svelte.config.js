import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

export default {
  preprocess: vitePreprocess(),
  // Tout le site dans le mode actuel de Svelte : sans cela, une page sans état passe par l'ancien, qui charge du code en plus.
  compilerOptions: { runes: true },
};
