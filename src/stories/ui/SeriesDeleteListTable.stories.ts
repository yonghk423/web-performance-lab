import type { Meta, StoryObj } from "@storybook/react";
import SeriesDeleteListTable from "./SeriesDeleteListTable";
// import { SeriesListTableMockData } from "./mock/SeriesListTableMockData";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof SeriesDeleteListTable> = {
  title: "UI/Table/SeriesDeleteListTable",
  component: SeriesDeleteListTable,
};

export default meta;
type Story = StoryObj<typeof SeriesDeleteListTable>;

export const DefaultSlider: Story = {
  args: {
    SeriesListTableMockData: SeriesDeleteListTable,
  },
};
