import type { Meta, StoryObj } from "@storybook/react";
import Transaction from "./Transaction";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Transaction> = {
  title: "UI/Transaction/Transaction",
  component: Transaction,
};

export default meta;
type Story = StoryObj<typeof Transaction>;

export const DefaultTransaction: Story = {
  args: {},
};
