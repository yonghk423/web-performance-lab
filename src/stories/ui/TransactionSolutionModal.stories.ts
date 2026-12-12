import type { Meta, StoryObj } from "@storybook/react";
import TransactionSolutionModal from "./TransactionSolutionModal";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof TransactionSolutionModal> = {
  title: "UI/Transaction/TransactionSolutionModal",
  component: TransactionSolutionModal,
};

export default meta;
type Story = StoryObj<typeof TransactionSolutionModal>;

export const DefaultTransaction: Story = {
  args: {},
};
