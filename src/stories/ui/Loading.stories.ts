import type { Meta, StoryObj } from "@storybook/react";
import Loading from "./Loading";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Loading> = {
  title: "UI/Loading",
  component: Loading,
};

export default meta;
type Story = StoryObj<typeof Loading>;

export const DefaultLoading: Story = {
  args: {},
};
