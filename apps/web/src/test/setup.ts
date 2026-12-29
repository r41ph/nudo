import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { toast } from 'sonner';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { server } from '@web/test/mocks/server';
import { installMatchMedia } from '@web/test/media';
import { i18n } from '@web/shared/lib/i18n';
import { DEFAULT_LOCALE } from '@web/shared/lib/locale';

// Typed keys can't catch a missing value: TypeScript reads JSON strings as
// plain `string`, so it never sees their placeholders.
i18n.options.missingInterpolationHandler = (text: string, match: string[]) => {
  throw new Error(`No value for ${match[0]} in "${text}"`);
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(async () => {
  server.resetHandlers();
  cleanup();
  await i18n.changeLanguage(DEFAULT_LOCALE);
  // sonner's toast store is module-global and (from 2.0.8) replays active
  // toasts to every newly mounted Toaster, so one test's toast would appear in
  // the next.
  toast.dismiss();
  localStorage.clear();
});
afterAll(() => server.close());

// Reinstalled per test: some tests assign window.matchMedia directly, and a
// viewport change must not leak into the next test.
beforeEach(() => installMatchMedia());

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
      localStorageMock.getItem.mockClear();
      localStorageMock.setItem.mockClear();
      localStorageMock.removeItem.mockClear();
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((i: number) => Object.keys(store)[i] ?? null),
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// jsdom implements no Pointer Capture API; sonner's swipe-to-dismiss and Radix's
// pointer handling both call into it on any real click.
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
}

// jsdom has no ResizeObserver either; the plot minimap observes the board.
// Its tests swap in one they can trigger (stubBoardLayout).
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
