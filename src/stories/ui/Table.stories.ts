import type { Meta, StoryObj } from "@storybook/react";
import { studyListTableMockData } from "./mock/StudyListTableMockData";
import { SeriesListTableMockData } from "./mock/SeriesListTableMockData";

import Table from "./Table";

//👇 This default export determines where your story goes in the story list
const meta: Meta<typeof Table> = {
  title: "UI/Table/Table",
  component: Table,
  parameters: {
    docs: {
      description: {
        component: `

       
        `,
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Table>;

export const DefaultTable: Story = {
  args: {
    studyListTableMockData: studyListTableMockData,
    SeriesListTableMockData: SeriesListTableMockData,
  },
};
