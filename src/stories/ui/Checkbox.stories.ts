import type { Meta, StoryObj } from "@storybook/react";
import Checkbox from "./Checkbox";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Checkbox> = {
  title: "UI/Checkbox",
  component: Checkbox,
};

export default meta;
type Story = StoryObj<typeof Checkbox>;

export const DefaultCheckbox: Story = {
  args: {},
};
