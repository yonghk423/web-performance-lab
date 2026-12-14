module.exports = {
  ...require("../../jest.config.js"),
  rootDir: "../..",
  testMatch: ["<rootDir>/tests/ai/**/*.test.[jt]s?(x)"],
  collectCoverageFrom: [
    "src/features/Transaction/services/*.ts",
    "src/features/Transaction/components/ConfigClari*.tsx",
  ],
  coverageReporters: ["text"],
  coverageThreshold: {
    global: { branches: 90, lines: 90 },
    "src/features/Transaction/services/": { branches: 90, lines: 90 },
  },
};
