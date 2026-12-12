import type { Meta, StoryObj } from "@storybook/react";
import Logo from "./Logo";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Logo> = {
  title: "UI/Logo",
  component: Logo,
};

export default meta;
type Story = StoryObj<typeof Logo>;

export const DefaultLogo: Story = {
  args: {},
};
