import type { Preview } from "@storybook/react";
import "../src/index.css";

const preview: Preview = {
  parameters: {
    // actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // options: {
    //   storySort: {
    //     method: "alphabetical",
    //     order: ["Design System", "Colors", "Icon"],
    //   },
    // },
    options: {
      // The `a` and `b` arguments in this function have a type of `import('@storybook/types').IndexEntry`. Remember that the function is executed in a JavaScript environment, so use JSDoc for IntelliSense to introspect it.
      storySort: {
        order: ["DesignSystem", "Colors", "Icon"],
      },
    },
  },
  // tags: ["autodocs"],
};

export default preview;
