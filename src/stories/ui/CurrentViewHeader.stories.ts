import type { Meta, StoryObj } from "@storybook/react";
import CurrentViewHeader from "./CurrentViewHeader";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof CurrentViewHeader> = {
  title: "UI/Layout/CurrentViewHeader",
  component: CurrentViewHeader,
};

export default meta;
type Story = StoryObj<typeof CurrentViewHeader>;

export const DefaultCurrentViewHeader: Story = {
  args: {},
};
