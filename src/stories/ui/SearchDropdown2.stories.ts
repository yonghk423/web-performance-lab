import type { Meta, StoryObj } from "@storybook/react";
import SearchDropdown2 from "./SearchDropdown2";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof SearchDropdown2> = {
  title: "UI/SearchDropdown",
  component: SearchDropdown2,
};

export default meta;
type Story = StoryObj<typeof SearchDropdown2>;

export const DefaultSearchDropdown2: Story = {
  args: {},
};
