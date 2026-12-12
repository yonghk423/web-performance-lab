import React from "react";
import * as RadixCheckbox from "@radix-ui/react-checkbox";
import { CheckIcon } from "@radix-ui/react-icons";
import "./Checkbox.css";

const Checkbox = () => (
  <form>
    <div style={{ display: "flex", alignItems: "center" }}>
      <RadixCheckbox.Root className="CheckboxRoot" defaultChecked id="c1">
        <RadixCheckbox.Indicator className="CheckboxIndicator">
          <CheckIcon />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label className="Label" htmlFor="c1"></label>
    </div>
  </form>
);

export default Checkbox;
