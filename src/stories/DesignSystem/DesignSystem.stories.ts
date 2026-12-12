import type { Meta, StoryObj } from "@storybook/react";
import DesignSystem from "./DesignSystem";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof DesignSystem> = {
  title: "DesignSystem/DesignSystem",
  component: DesignSystem,
};

export default meta;
type Story = StoryObj<typeof DesignSystem>;

export const introduction: Story = {
  args: {},
};
