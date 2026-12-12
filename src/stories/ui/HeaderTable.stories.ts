import type { Meta, StoryObj } from "@storybook/react";
import HeaderTable from "./HeaderTable";

const mockData = Array.from({ length: 20 }, (_, index) => ({
  key: index,
  tag: "00800020",
  meaning: "patientName",
  value: `Value ${index + 1}`,
}));

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof HeaderTable> = {
  title: "UI/Table/HeaderTable",
  component: HeaderTable,
};

export default meta;
type Story = StoryObj<typeof HeaderTable>;

export const DefaultHeaderTable: Story = {
  args: {
    mockData,
  },
};
