import type { Meta, StoryObj } from "@storybook/react";
import TransactionConfig from "./TransactionConfig";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof TransactionConfig> = {
  title: "UI/Transaction/TransactionConfig",
  component: TransactionConfig,
};

export default meta;
type Story = StoryObj<typeof TransactionConfig>;

export const DefaultTransaction: Story = {
  args: {},
};
