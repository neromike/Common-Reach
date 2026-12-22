import { useLayoutEffect, useRef } from "react";
import { Computer } from "./Computer";
import { Icon } from "./Icon";

interface Props {
  graphics: boolean;
  suspended: boolean;
  speaking: boolean;
  onSpeaking(speaking: boolean): void;
  onClose(): void;
}

export function ComputerDialog({ graphics, speaking, ...controls }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="conversation" aria-label="Ship computer" onCancel={controls.onClose}>
    {!graphics && <div aria-hidden className={"computer-symbol" + (speaking ? " replying" : "")}>
      <Icon name="computer" />
    </div>}
    <Computer {...controls} />
  </dialog>;
}
