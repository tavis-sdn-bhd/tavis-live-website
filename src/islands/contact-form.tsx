import { ContactForm as Component } from "@/components/contact-form";
import { slot } from "./slot";

/** The contact form, which has nothing to do until someone starts on it. */
export const ContactForm = slot("contact-form", Component, "touch");
