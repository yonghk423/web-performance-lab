const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    specPattern: "tests/ai/*.cy.js",
    supportFile: false,
    defaultCommandTimeout: 20000,
    viewportWidth: 1500,
    viewportHeight: 1000,
    video: false,
  },
});
