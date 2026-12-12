import type { Meta, StoryObj } from "@storybook/react";
import SeriesListTable from "./SeriesListTable";
import { SeriesListTableMockData } from "./mock/SeriesListTableMockData";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof SeriesListTable> = {
  title: "UI/Table/SeriesListTable",
  component: SeriesListTable,
};

export default meta;
type Story = StoryObj<typeof SeriesListTable>;

export const DefaultSlider: Story = {
  args: {
    SeriesListTableMockData: SeriesListTableMockData,
  },
};
