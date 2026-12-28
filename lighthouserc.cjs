const { createRequire } = require('node:module');

const APP_PORT = 4273;
const SITE_PORT = 4274;
const APP_ORIGIN = `http://localhost:${APP_PORT}`;
const SITE_ORIGIN = `http://localhost:${SITE_PORT}`;

// Neither is a direct root dependency, so resolve each from the package that
// has it.
const { default: lighthouseConfig } = createRequire(
  require.resolve('@lhci/cli/package.json')
)('lighthouse/core/config/default-config.js');
const { chromium } = createRequire(require.resolve('./e2e/package.json'))(
  '@playwright/test'
);

// The category score ignores audits with no weight, such as
// label-content-name-mismatch, so they are asserted one by one. Audits without
// a group are manual and have no score.
const unweightedAudits = Object.fromEntries(
  lighthouseConfig.categories.accessibility.auditRefs
    .filter(({ group, weight }) => group && weight === 0)
    .map(({ id }) => [id, ['error', { minScore: 1 }]])
);

const PAGES = [
  `${APP_ORIGIN}/login`,
  `${APP_ORIGIN}/register`,
  `${SITE_ORIGIN}/`,
  `${SITE_ORIGIN}/docs/plot-board`,
];

module.exports = {
  ci: {
    collect: {
      // --ignore-lock keeps Astro in the foreground when an agent runs it.
      startServerCommand: [
        `pnpm --filter @nudo/site preview --port ${SITE_PORT} --ignore-lock`,
        `pnpm --filter @nudo/web preview --port ${APP_PORT} --strictPort`,
      ].join(' & '),
      // Only Vite prints this arrow, and its pages are the first to be tested.
      startServerReadyPattern: '➜',
      url: PAGES,
      numberOfRuns: 1,
      chromePath: chromium.executablePath(),
      settings: {
        onlyCategories: ['accessibility'],
        // Ubuntu CI runners block Chromium's sandbox; only our own build loads.
        chromeFlags: '--headless=new --no-sandbox',
      },
    },
    assert: {
      assertions: {
        'categories:accessibility': ['error', { minScore: 1 }],
        ...unweightedAudits,
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/reports' },
  },
};
