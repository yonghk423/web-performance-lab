import type { Meta, StoryObj } from "@storybook/react";
import DefaultDropDown from "./DefaultDropDown";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof DefaultDropDown> = {
  title: "UI/DefaultDropDown",
  component: DefaultDropDown,
};

export default meta;
type Story = StoryObj<typeof DefaultDropDown>;

export const DefaultBasicDropDown: Story = {
  args: {},
};
