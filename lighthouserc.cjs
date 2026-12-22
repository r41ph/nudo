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

// Asserted one by one rather than as a category score, so a known violation
// never hides a new one. Audits without a group are manual and have no score.
const everyAudit = Object.fromEntries(
  lighthouseConfig.categories.accessibility.auditRefs
    .filter(({ group }) => group)
    .map(({ id }) => [id, ['error', { minScore: 1 }]])
);

// Audits that fail today, fixed by docs/specs/accessibility-remediation.md.
// Remove an entry with its fix, never add one.
const KNOWN_VIOLATIONS = {
  '/login': ['landmark-one-main'],
  '/register': ['landmark-one-main'],
};

module.exports = {
  ci: {
    collect: {
      startServerCommand: `pnpm --filter @nudo/web preview --port ${PORT} --strictPort`,
      startServerReadyPattern: 'Local',
      url: Object.keys(KNOWN_VIOLATIONS).map((path) => ORIGIN + path),
      numberOfRuns: 1,
      chromePath: chromium.executablePath(),
      settings: {
        onlyCategories: ['accessibility'],
        // Ubuntu CI runners block Chromium's sandbox; only our own build loads.
        chromeFlags: '--headless=new --no-sandbox',
      },
    },
    assert: {
      assertMatrix: Object.entries(KNOWN_VIOLATIONS).map(([path, known]) => ({
        matchingUrlPattern: `${path}$`,
        assertions: {
          ...everyAudit,
          ...Object.fromEntries(known.map((id) => [id, 'off'])),
        },
      })),
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/reports' },
  },
};
