import type { Meta, StoryObj } from "@storybook/react";
import TableAccordionIcon from "./TableAccordionIcon";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof TableAccordionIcon> = {
  title: "Icon/TableAccordionIcon",
  component: TableAccordionIcon,
};

export default meta;
type Story = StoryObj<typeof TableAccordionIcon>;

export const DefaultTableAccordionIcon: Story = {
  args: {},
};
