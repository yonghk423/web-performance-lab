import React from "react";
import * as RadixTooltip from "@radix-ui/react-tooltip";
import "./Tooltip.css";

const Tooltip = () => {
  return (
    <RadixTooltip.Provider delayDuration={200}>
      {" "}
      {/* 딜레이 시간을 200ms로 설정 */}
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>
          <button className="IconButton">Title</button>
        </RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content className="TooltipContent" sideOffset={5}>
            Add to library
            <RadixTooltip.Arrow className="TooltipArrow" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
};

export default Tooltip;
