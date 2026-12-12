import type { Meta, StoryObj } from "@storybook/react";
import SearchDropdown from "./SearchDropdown";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof SearchDropdown> = {
  title: "UI/SearchDropdown",
  component: SearchDropdown,
};

export default meta;
type Story = StoryObj<typeof SearchDropdown>;

export const DefaultSearchDropdown: Story = {
  args: {},
};
