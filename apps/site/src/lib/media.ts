import type { ImageMetadata } from 'astro';

const images = import.meta.glob<ImageMetadata>('../assets/media/*.{webp,svg}', {
  eager: true,
  import: 'default',
});
const clips = import.meta.glob<string>('../assets/media/*.mp4', {
  eager: true,
  query: '?url',
  import: 'default',
});

function find<T>(files: Record<string, T>, name: string): T {
  const file = files[`../assets/media/${name}`];
  if (!file) throw new Error(`No media file called "${name}"`);
  return file;
}

export function findImage(name: string): ImageMetadata {
  return find(images, name);
}

export function findClip(name: string) {
  return {
    src: find(clips, name),
    poster: find(images, name.replace('.mp4', '.poster.webp')),
  };
}

interface Presentation {
  /** On phones, zooms in on the text and leaves the app's sidebar out. */
  cropOnPhone?: boolean;
  /** On phones, keeps the picture large and lets it scroll sideways. */
  scrollOnPhone?: boolean;
  /** Widest it is shown, in px. Small captures look blown up beyond it. */
  maxWidth?: number;
}

const PRESENTATION: Record<string, Presentation> = {
  'account.webp': { maxWidth: 600 },
  'clip-comment.mp4': { cropOnPhone: true },
  'clip-focus-mode.mp4': { cropOnPhone: true },
  'clip-plot-move-card.mp4': { cropOnPhone: true },
  'clip-toolbar.mp4': { cropOnPhone: true },
  'clip-writing.mp4': { cropOnPhone: true },
  'details-panel.webp': { maxWidth: 340 },
  'focus.webp': { cropOnPhone: true },
  'notes-panel.webp': { maxWidth: 340 },
  'outline-add-menu.webp': { maxWidth: 480 },
  'outline-row-menu.webp': { maxWidth: 480 },
  'plot-board.webp': { scrollOnPhone: true },
  'plot-card-editor.webp': { maxWidth: 600 },
  'plot-minimap.webp': { maxWidth: 480 },
  'tools.webp': { maxWidth: 600 },
  'view-switcher.webp': { maxWidth: 480 },
};

export function presentationOf(name: string): Presentation {
  return PRESENTATION[name] ?? {};
}
