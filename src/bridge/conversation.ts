import type { Room } from "./room";

export type Conversation = {
  name: string;
  role: string;
  greeting: string;
  replies: { question: string; answer: string }[];
};

export type Invitation = { accepted: true; conversation: Conversation } | { accepted: false; reason: string };

// Decide before stopping the character. Other crew can decline or respond
// differently according to their duties without changing movement or UI.
export function invite(id: string, destination: Room, aboard: boolean): Invitation {
  if (id !== "imani") return { accepted: false, reason: "They’re busy at the moment." };
  const headingOut = destination === "lounge";
  return {
    accepted: true,
    conversation: {
      name: "Imani Vale", role: "Survey analyst",
      greeting: aboard ? "Going my way, Captain? I can get the lift." :
        headingOut ? "Morning, Captain. I was hoping to catch the rings in the first light." :
          "Captain. Have you seen the shadow moving along the inside of the rings?",
      replies: [
        {
          question: "Where are you headed?",
          answer: headingOut ? "Deck four. There’s a spot by the lounge window where you can see straight along the ring plane." :
            "Back to my cabin on three. I’ve got a few notes to make before the next watch.",
        },
        {
          question: "What are you looking for?",
          answer: "A little moon inside the rings. Most mornings I can’t see the moon itself. The long, thin shadow on the ice gives it away.",
        },
        {
          question: "Any tips for the survey?",
          answer: "I like to take a quiet reading first. Change one thing, then compare the two traces. That way you know what made the difference.",
        },
      ],
    },
  };
}
