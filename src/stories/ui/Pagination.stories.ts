import type { Meta, StoryObj } from "@storybook/react";
import Pagination from "./Pagination";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Pagination> = {
  title: "UI/Pagination",
  component: Pagination,
};

export default meta;
type Story = StoryObj<typeof Pagination>;

export const DefaultPagination: Story = {
  args: {},
};
