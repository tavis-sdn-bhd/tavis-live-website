import { links } from "@/lib/content";
import { WhatsApp } from "./icons";
import { cx } from "./ui";
import { buttonClass } from "./v2/ui";

/** The button's face: A's pill with its press, or B's ledge button, uppercase on its lip. */
type Look = "press" | "ledge";

const faces: Record<Look, { face: string; disc: string; label: string }> = {
  press: {
    face: "press flex h-14 items-center gap-2.5 rounded-full bg-brand p-2 font-display text-forest shadow-ledge-brand sm:pr-5",
    disc: "grid size-10 place-items-center rounded-full bg-forest text-brand",
    label: "max-sm:sr-only",
  },
  // Square until xl: a 254px pill at a tablet's edge sits on the right column's copy.
  ledge: {
    face: buttonClass({ size: "lg", className: "gap-2.5 max-xl:size-14 max-xl:p-0 max-xl:sm:px-0 xl:pl-3" }),
    disc: "grid size-9 place-items-center rounded-xl bg-forest text-brand",
    label: "max-xl:sr-only",
  },
};

/**
 * The WhatsApp button, sent with the page out of sight. src/runtime/floating-chat.ts sets `data-shown` once the hero is
 * gone, and takes it off while a call to action or the contact block is on screen, or while a control would be under
 * the button, so it never covers something to tap. `spot` is an invisible copy that always holds the button's place, so
 * the place can be checked while the button is away.
 */
export function FloatingChat({ look = "press" }: { look?: Look }) {
  const face = faces[look];
  const place = "fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 sm:right-[max(1.5rem,env(safe-area-inset-right))]";

  return (
    <div id="floating-chat" className="group/chat">
      <span data-spot aria-hidden="true" className={cx(place, "pointer-events-none invisible")}>
        <span className={face.face}>
          <span className={face.disc} />
          <span className={face.label}>Chat on WhatsApp</span>
        </span>
      </span>
      {/* Leaves in 60% of its entrance, as every exit does (motion.tsx). `invisible` keeps it out of the tab order. */}
      <a
        href={links.whatsapp}
        className={cx(
          "group [-webkit-touch-callout:none]",
          place,
          "invisible translate-y-6 scale-90 opacity-0 transition-[opacity,translate,scale,visibility] duration-300 ease-out-quart",
          "group-data-shown/chat:visible group-data-shown/chat:translate-y-0 group-data-shown/chat:scale-100 group-data-shown/chat:opacity-100 group-data-shown/chat:duration-500 group-data-shown/chat:ease-out-expo",
          look === "press" ? "rounded-full" : "rounded-2xl",
        )}
      >
        {/* The press lives on an inner element: the link's own transform is its entrance. */}
        <span className={face.face}>
          <span className={cx(face.disc, "transition-transform duration-500 ease-out-expo group-hover:-rotate-12")}>
            <WhatsApp className="size-5" />
          </span>
          <span className={face.label}>Chat on WhatsApp</span>
        </span>
      </a>
    </div>
  );
}
