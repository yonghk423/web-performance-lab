import type { Meta, StoryObj } from "@storybook/react";
import ResizablePanels from "./ResizablePanels";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof ResizablePanels> = {
  title: "UI/ResizablePanels",
  component: ResizablePanels,
};

export default meta;
type Story = StoryObj<typeof ResizablePanels>;

export const DefaultResizablePanels: Story = {
  args: {},
};
