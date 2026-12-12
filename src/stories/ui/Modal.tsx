import React from "react";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import "./Modal.css";

const Modal = () => {
  return (
    <div>
      <AlertDialog.Root>
        <AlertDialog.Trigger asChild>
          <button className="OpenButton">Open Modal</button>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="AlertDialogOverlay" />
          <AlertDialog.Content className="AlertDialogContent">
            <AlertDialog.Title className="AlertDialogTitle">
              업로드 하시겠습니까?
            </AlertDialog.Title>
            <AlertDialog.Description className="AlertDialogDescription">
              content
            </AlertDialog.Description>
            <div className="AlertDialogButtons">
              <AlertDialog.Cancel asChild>
                <button className="AlertDialogCancel">Cancel</button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <button className="AlertDialogAction">Confirm</button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
};

export default Modal;
