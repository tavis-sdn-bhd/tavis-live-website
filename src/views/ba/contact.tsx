import { island } from "@/components/island";
import { Envelope, PaperPlaneTilt, WhatsApp } from "@/components/icons";
import { Mascot } from "@/components/mascot";
import { buttonClass } from "@/components/v2/ui";
import { company, links } from "@/lib/content";


/** Every way to reach Tavis on one page. The form is the footer's (#write), as on every page, and sits right under
    this section so Write a message is a short step; below lg the link opens it. The parents' questions are on home
    and /parents. */
function ContactPage() {
  return (
    <>
      <section className="shell pb-16 pt-32 text-center sm:pt-36">
        <Mascot mood="wave" outfit="school" decorative className="mx-auto w-32" />
        <h1 className="mt-8 text-headline">Contact Tavis.</h1>
        <p className="mx-auto mt-4 max-w-[34rem] text-lede text-muted">Send us a message and we’ll reply by email, or reach us directly.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3 max-sm:mx-auto max-sm:grid max-sm:max-w-[21rem]">
          <a href="#write" className={buttonClass({ size: "lg" })}>
            <PaperPlaneTilt aria-hidden="true" className="size-5" />
            Write a message
          </a>
          <a href={links.whatsapp} className={buttonClass({ size: "lg", tone: "white" })}>
            <WhatsApp aria-hidden="true" className="size-5" />
            WhatsApp
          </a>
          <a href={links.email} className={buttonClass({ size: "lg", tone: "white", className: "normal-case! tracking-normal!" })}>
            <Envelope aria-hidden="true" className="size-5" />
            {links.emailLabel}
          </a>
        </div>
        <dl className="mx-auto mt-14 grid max-w-[40rem] gap-x-10 gap-y-6 text-left sm:grid-cols-2">
          <div>
            <dt className="font-extrabold text-forest">WhatsApp</dt>
            <dd className="mt-1 font-semibold text-muted">+60 10-653 6780</dd>
          </div>
          <div>
            <dt className="font-extrabold text-forest">Email</dt>
            <dd className="mt-1 font-semibold text-muted">{links.emailLabel}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-extrabold text-forest">Office</dt>
            <dd className="mt-1 font-semibold text-muted">
              {company.legalName}
              <br />
              {company.street}
              <br />
              {company.postalCode} {company.city}
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}

export default island(ContactPage);
