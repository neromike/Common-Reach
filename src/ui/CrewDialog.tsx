import { useEffect, useRef, useState } from "react";
import type { Conversation } from "../bridge/conversation";
import { Icon } from "./Icon";

export function CrewDialog({ conversation, close }: { conversation: Conversation; close(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [answer, setAnswer] = useState(conversation.greeting);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="crew-dialog" aria-label={conversation.name} onCancel={close}>
    <div className="eyebrow"><Icon name="chat" />{conversation.role}
      <button aria-label="End conversation" onClick={close}><Icon name="close" /></button>
    </div>
    <h2>{conversation.name}</h2>
    <p aria-live="polite">{answer}</p>
    <div className="crew-replies">
      {conversation.replies.map(({ question, answer: reply }) =>
        <button key={question} aria-pressed={answer === reply} onClick={() => setAnswer(reply)}>{question}</button>)}
      <button onClick={close}>See you later</button>
    </div>
  </dialog>;
}
