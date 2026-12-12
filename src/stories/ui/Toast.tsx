import React, { useState } from "react";
import * as RadixToast from "@radix-ui/react-toast";
import "./Toast.css";
import { CheckIcon, Cross2Icon } from "@radix-ui/react-icons";

interface ToastProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionText?: string;
  onActionClick?: () => void;
  onClose?: () => void;
  type?: "success" | "error";
}

const Toast: React.FC<ToastProps> = ({
  title,
  description,
  icon,
  actionText,
  onActionClick,
  onClose,
  type,
}) => {
  console.log("type", type);
  console.log("icon", icon);

  const [open, setOpen] = useState(true);

  // Determine the default icon based on the type
  const defaultIcon =
    type === "error" ? (
      <Cross2Icon className="check-icon error-icon" />
    ) : (
      <CheckIcon className="check-icon success-icon" />
    );

  return (
    <RadixToast.Provider>
      <RadixToast.Root
        className={`toast-root ${type === "error" ? "toast-error" : ""}`}
        open={open}
        // onOpenChange={setOpen}
      >
        <div className="toast-header">
          {icon || defaultIcon}
          <RadixToast.Title className="toast-title">{title}</RadixToast.Title>
        </div>
        <RadixToast.Description className="toast-description">
          {description}
        </RadixToast.Description>
        {actionText && (
          <RadixToast.Action
            className="toast-action"
            altText={actionText}
            onClick={onActionClick}
          >
            {actionText}
          </RadixToast.Action>
        )}
        <RadixToast.Close className="toast-close" onClick={onClose} />
      </RadixToast.Root>

      <RadixToast.Viewport className="toast-viewport" />
    </RadixToast.Provider>
  );
};

const App = () => {
  return (
    <div>
      <Toast
        title="업로드가 완료 되었습니다."
        description="content"
        onActionClick={() => alert("확인 버튼 클릭됨")}
        onClose={() => alert("토스트 닫힘")}
      />
      <Toast
        title="업로드를 실패하였습니다."
        description="content"
        type="error"
        onActionClick={() => alert("확인 버튼 클릭됨")}
        onClose={() => alert("토스트 닫힘")}
      />
    </div>
  );
};

export default App;
