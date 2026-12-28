import { FloatingChat } from "@/components/floating-chat";
import { island } from "@/components/island";
import { NewTab } from "@/components/ui";
import { Footer } from "@/components/v2/footer";
import { Header, MenuSheet, useMenuItems } from "@/components/v2/header";
import { ScrollCue } from "@/components/v2/scroll-cue";

/** BA's chrome: B's header and footer, the WhatsApp button in B's ledge style, and the cue to scroll past the hero. */
export const BaHeader = island(function BaHeader() {
  const items = useMenuItems("ba");
  return (
    <>
      <Header design="ba" />
      {/* Copied into the page by src/runtime: the menu when its button is pressed, and the words a link gains when the
          script points it at a new tab. */}
      <template id="menu-sheet">
        <MenuSheet id="menu" items={items} />
      </template>
      <template id="new-tab">
        <NewTab />
      </template>
    </>
  );
});
export const BaFooter = island(function BaFooter() {
  return <Footer design="ba" />;
});
export const BaChat = island(function BaChat() {
  return <FloatingChat look="ledge" />;
});
export const BaScrollCue = island(function BaScrollCue() {
  return <ScrollCue />;
});
