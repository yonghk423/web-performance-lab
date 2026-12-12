import type { Meta, StoryObj } from "@storybook/react";
import Colors from "./Colors";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Colors> = {
  title: "Colors/Colors",
  component: Colors,
};

export default meta;
type Story = StoryObj<typeof Colors>;

export const DefaultColors: Story = {
  args: {},
};
