const { createRequire } = require('node:module');

const PORT = 4273;
const ORIGIN = `http://localhost:${PORT}`;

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

module.exports = {
  ci: {
    collect: {
      startServerCommand: `pnpm --filter @nudo/web preview --port ${PORT} --strictPort`,
      startServerReadyPattern: 'Local',
      url: [`${ORIGIN}/login`, `${ORIGIN}/register`],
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
