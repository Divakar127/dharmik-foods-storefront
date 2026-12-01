export type BackdropScene = "pantry" | "market" | "garden";
type SceneDefinition = { id: BackdropScene; name: string; description: string; src: string; video?: string };
export const backdropScenes: readonly SceneDefinition[] = [
  { id: "pantry", name: "Pantry story", description: "Honey, grains and natural care", src: "/brand/pantry-story-scene.webp" },
  { id: "market", name: "Market counter", description: "Spices, pottery and daily rituals", src: "/brand/market-counter-scene.webp" },
  { id: "garden", name: "Bee garden", description: "Animated pollination · motion preview", src: "/brand/pollinator-garden-poster.webp", video: "/brand/pollinator-garden-loop.mp4" },
];
export const backdropPreferenceKey = "df_background_scene";
