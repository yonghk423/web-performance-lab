import type { Meta, StoryObj } from "@storybook/react";
import Icon from "./Icon";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Icon> = {
  title: "Icon/Icon",
  component: Icon,
};

export default meta;
type Story = StoryObj<typeof Icon>;

export const DefaultIcon: Story = {
  args: {},
};
