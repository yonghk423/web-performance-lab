import type { Meta, StoryObj } from "@storybook/react";
import Tag from "./Tag";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Tag> = {
  title: "UI/Tag",
  component: Tag,
};

export default meta;
type Story = StoryObj<typeof Tag>;

export const DefaultToast: Story = {
  args: {},
};
