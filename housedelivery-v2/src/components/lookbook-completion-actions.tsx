"use client";

import {
  ArrowDown,
  ArrowRight,
  Check,
  Download,
  House,
} from "lucide-react";
import Link from "next/link";
import {
  type ReactNode,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  HomeConfiguration,
  HomeConfiguratorDefinition,
} from "@/data/home-configurator";
import {
  getLookBookHomeTitle,
  type LookBookCustomer,
} from "@/data/home-look-book";
import {
  attributionEventProperties,
  trackLookBookEvent,
} from "@/lib/lookbook/analytics";
import { getFirstTouchAttribution } from "@/lib/lookbook/attribution";
import { billOfMaterialsCopy, walkthroughQualification } from "@/data/project-next-steps";
import { lookBookContactRequestText, lookBookPrivacyText } from "@/lib/lookbook/consent";
import type { LookBookAttribution } from "@/lib/lookbook/types";
import { waitForPrintImages } from "@/lib/pdf/print-images";

type LookBookPrintControls = {
  download: () => void;
  preparing: boolean;
};

type LookBookCompletionActionsProps = {
  definition: HomeConfiguratorDefinition;
  configuration: HomeConfiguration;
  initialConfigurationId?: string;
  initialHasContact?: boolean;
  savedView?: boolean;
  firstNationsBook?: boolean;
  firstNationsReturnHref?: string;
  enabled?: boolean;
  initialCustomer?: LookBookCustomer;
  children: (
    personalizedHomeTitle: string,
    print: LookBookPrintControls,
    customer?: LookBookCustomer,
    requestProjectReview?: () => void,
  ) => ReactNode;
};

type SubmissionResult = {
  accepted: true;
  saved: true;
  configurationId: string;
  leadState: "known_engaged" | "qualified_inquiry";
  followUpRequested: boolean;
  emailSent?: boolean;
  followUpNotified?: boolean;
  deliveryRetryAvailable?: boolean;
};

function formValue(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isSubmissionResult(value: unknown): value is SubmissionResult {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "accepted" in value &&
    (value as { accepted?: unknown }).accepted === true &&
    "saved" in value && (value as { saved?: unknown }).saved === true &&
    "configurationId" in value &&
    typeof (value as { configurationId?: unknown }).configurationId === "string"
  );
}

function createClientConfigurationId() {
  return globalThis.crypto?.randomUUID?.();
}

const inputClass =
  "min-h-12 w-full border-0 border-b border-black/22 bg-transparent px-0 py-3 text-base text-black placeholder:text-black/32 focus:border-black focus:outline-none";
const selectClass = `${inputClass} rounded-none`;
const labelClass =
  "grid gap-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-black/58";

export function LookBookCompletionActions({
  definition,
  configuration,
  initialConfigurationId,
  initialHasContact = false,
  savedView = false,
  firstNationsBook = false,
  firstNationsReturnHref,
  enabled = true,
  initialCustomer,
  children,
}: LookBookCompletionActionsProps) {
  const [configurationId, setConfigurationId] = useState(
    initialConfigurationId,
  );
  const [hasSavedContact, setHasSavedContact] = useState(initialHasContact);
  const [activeForm, setActiveForm] = useState<"email" | "property" | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [emailDeliveryPending, setEmailDeliveryPending] = useState(false);
  const [followUpNotificationPending, setFollowUpNotificationPending] = useState(false);
  const [deliveryRetryAvailable, setDeliveryRetryAvailable] = useState(true);
  const retryPayloadRef = useRef<Record<string, unknown> | null>(null);
  const [propertySubmitted, setPropertySubmitted] = useState(false);
  const [configurationSaved, setConfigurationSaved] = useState(
    Boolean(initialConfigurationId),
  );
  const [savedCustomer, setSavedCustomer] = useState(initialCustomer);
  const [attribution] = useState<LookBookAttribution>(() =>
    getFirstTouchAttribution(),
  );
  const submittedRef = useRef(false);
  const printInProgress = useRef(false);
  const [printStatus, setPrintStatus] = useState<"idle" | "preparing" | "error">("idle");
  const eventBase = {
    home_slug: definition.homeId,
    home_name: definition.homeName,
    home_family: "custom-home",
    ...attributionEventProperties(attribution),
  };

  useEffect(() => {
    if (!savedView) return;
    trackLookBookEvent("lookbook_reopened", eventBase);
    const parameters = new URLSearchParams(window.location.search);
    const reviewFrame = !firstNationsBook && parameters.get("projectReview") === "1"
      ? requestAnimationFrame(() => setActiveForm("property"))
      : undefined;
    const printFrame = parameters.get("download") === "1"
      ? requestAnimationFrame(() => void downloadLookBook())
      : undefined;
    return () => {
      if (reviewFrame !== undefined) cancelAnimationFrame(reviewFrame);
      if (printFrame !== undefined) cancelAnimationFrame(printFrame);
    };
    // The saved-view event should only fire once per mounted page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedView]);

  useEffect(() => {
    if (!activeForm) return;
    const frame = requestAnimationFrame(() => {
      const form = document.getElementById(`lookbook-${activeForm}-form`);
      form?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      document.getElementById(`lookbook-${activeForm}-heading`)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeForm]);

  async function downloadLookBook() {
    if (printInProgress.current) return;
    const book = document.getElementById("home-look-book");
    if (!book) return;

    printInProgress.current = true;
    setPrintStatus("preparing");
    try {
      await waitForPrintImages("#home-look-book [data-look-book-print-page] img", printStatus === "error");
      if (Array.from(document.fonts).some((font) => font.status === "error")) {
        throw new Error("lookbook_fonts_incomplete");
      }
      if (book.isConnected) {
        if (enabled) trackLookBookEvent("lookbook_downloaded", eventBase);
        window.print();
      }
      setPrintStatus("idle");
    } catch {
      setPrintStatus("error");
    } finally {
      printInProgress.current = false;
    }
  }

  function openEmailForm() {
    setError("");
    setActiveForm("email");
    trackLookBookEvent("lookbook_email_started", eventBase);
  }

  function openPropertyForm() {
    setError("");
    setActiveForm("property");
    trackLookBookEvent("property_check_started", eventBase);
  }

  function scrollToPrimaryForm(formId: string) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById(formId)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
  }

  function openEmailFormFromClosing() {
    openEmailForm();
    scrollToPrimaryForm("lookbook-email-form");
  }

  function openPropertyFormFromClosing() {
    openPropertyForm();
    scrollToPrimaryForm("lookbook-property-form");
  }

  async function submitPayload(payload: Record<string, unknown>) {
    const response = await fetch("/api/lookbooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok && response.status !== 202) {
      const message =
        result && typeof result === "object" && "error" in result
          ? String((result as { error: unknown }).error)
          : "We couldn’t save your Look Book right now.";
      throw new Error(message);
    }
    if (!isSubmissionResult(result)) {
      throw new Error("We couldn’t confirm that your Look Book was saved.");
    }
    return result;
  }

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const firstName = formValue(formData, "firstName");
    const email = formValue(formData, "email");
    const followUpRequested = formData.get("followUpRequested") === "on";
    const submissionConfigurationId =
      configurationId ?? createClientConfigurationId();
    if (submissionConfigurationId) {
      setConfigurationId(submissionConfigurationId);
    }

    try {
      const payload = {
        intent: "email",
        configurationId: submissionConfigurationId,
        homeSlug: definition.homeId,
        configuration,
        contact: {
          firstName,
          email,
          phone: formValue(formData, "phone"),
        },
        followUpRequested,
        attribution,
        company: formValue(formData, "company"),
      };
      retryPayloadRef.current = payload;
      const result = await submitPayload(payload);
      retryPayloadRef.current = { ...payload, configurationId: result.configurationId };
      setConfigurationId(result.configurationId);
      setConfigurationSaved(true);
      setHasSavedContact(true);
      setSavedCustomer({ firstName });
      setSavedEmail(email);
      setEmailDeliveryPending(result.emailSent !== true);
      setFollowUpNotificationPending(followUpRequested && result.followUpNotified !== true);
      setDeliveryRetryAvailable(result.deliveryRetryAvailable !== false);
      setActiveForm(null);
      trackLookBookEvent("lookbook_email_submitted", eventBase);
      if (followUpRequested) {
        trackLookBookEvent("follow_up_requested", eventBase);
      }
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "We couldn’t save your Look Book right now.",
      );
    } finally {
      submittedRef.current = false;
      setSubmitting(false);
    }
  }

  async function retryDelivery() {
    if (submittedRef.current || !retryPayloadRef.current) return;
    submittedRef.current = true; setSubmitting(true); setError("");
    try {
      const result = await submitPayload(retryPayloadRef.current);
      setEmailDeliveryPending(result.emailSent !== true);
      setFollowUpNotificationPending(result.followUpRequested && result.followUpNotified !== true);
      setDeliveryRetryAvailable(result.deliveryRetryAvailable !== false);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Please retry delivery shortly."); }
    finally { submittedRef.current = false; setSubmitting(false); }
  }

  async function submitProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const firstName = !hasSavedContact
      ? formValue(formData, "firstName")
      : "";
    const submissionConfigurationId =
      configurationId ?? createClientConfigurationId();
    if (submissionConfigurationId) {
      setConfigurationId(submissionConfigurationId);
    }
    try {
      const result = await submitPayload({
        intent: "property_check",
        configurationId: submissionConfigurationId,
        ...(!hasSavedContact
          ? {
              homeSlug: definition.homeId,
              configuration,
              contact: {
                firstName,
                email: formValue(formData, "email"),
                phone: formValue(formData, "phone"),
              },
              attribution,
            }
          : {}),
        property: {
          municipality: formValue(formData, "municipality"),
          province: formValue(formData, "province"),
          postalCode: formValue(formData, "postalCode"),
          propertyStatus: formValue(formData, "propertyStatus"),
          projectType: formValue(formData, "projectType"),
          timing: formValue(formData, "timing"),
          address: formValue(formData, "address"),
          unitCount: formValue(formData, "unitCount"),
          notes: formValue(formData, "notes"),
        },
        company: formValue(formData, "company"),
      });
      setConfigurationId(result.configurationId);
      setConfigurationSaved(true);
      setHasSavedContact(true);
      if (firstName) setSavedCustomer({ firstName });
      setFollowUpNotificationPending(result.followUpNotified !== true);
      setPropertySubmitted(true);
      setActiveForm(null);
      trackLookBookEvent("property_check_submitted", eventBase);
      trackLookBookEvent("follow_up_requested", eventBase);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "We couldn’t submit your property details right now.",
      );
    } finally {
      submittedRef.current = false;
      setSubmitting(false);
    }
  }

  const savedUrl = configurationId
    ? `/lookbook/${configurationId}`
    : undefined;
  const hasSavedLookBook = configurationSaved && savedUrl;
  const personalizedHomeTitle = getLookBookHomeTitle(
    definition.residenceLabel,
    savedCustomer,
  );

  const displayTitle = firstNationsBook
    ? configuration.lookBookPersonalization?.projectDesignName ?? definition.residenceLabel
    : personalizedHomeTitle;
  const print = { download: downloadLookBook, preparing: printStatus === "preparing" };
  const printFeedback = printStatus !== "idle" ? (
    <div className="look-book-screen-control fixed inset-x-5 bottom-5 z-50 ml-auto max-w-md border border-white/24 bg-[#111216] px-5 py-4 text-white shadow-xl">
      {print.preparing ? (
        <p role="status" className="text-sm">Preparing your PDF…</p>
      ) : (
        <>
          <p role="alert" className="text-sm leading-6">
            Some Look Book images or fonts couldn’t load. Try again to prepare the complete PDF.
          </p>
          <button
            type="button"
            onClick={print.download}
            className="mt-2 min-h-11 border-b border-white/45 text-xs font-semibold uppercase tracking-wider hover:border-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Retry PDF download
          </button>
        </>
      )}
    </div>
  ) : null;

  if (!enabled) {
    return <>{children(personalizedHomeTitle, print, savedCustomer)}{printFeedback}</>;
  }

  return (
    <>
      <section
        className="look-book-screen-control scroll-mt-24 bg-[#111216] px-5 py-16 text-white sm:px-8 sm:py-20 lg:px-12 lg:py-24"
        data-lookbook-lead-capture
      >
        <div className="mx-auto max-w-[1504px]">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/58">
            Configuration complete
          </p>
          <h3 className="mt-5 max-w-4xl text-[clamp(2.5rem,5.5vw,5.75rem)] font-medium leading-[0.9] tracking-[-0.065em] text-white">
            {firstNationsBook ? "Your Project Look Book is ready." : `${personalizedHomeTitle} is ready.`}
          </h3>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/64">
            {firstNationsBook
              ? `This Look Book records the design selections for ${displayTitle}.`
              : "Your selections have been brought together into your personalized House Delivery Look Book."}
          </p>

          {propertySubmitted ? (
            <div role="status" className="mt-8 border border-white/24 p-6 sm:p-8">
              <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-white">
                <Check className="size-4" aria-hidden="true" /> Request received
              </p>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-white/66">
                Your {definition.residenceLabel} selections and property information are saved. {followUpNotificationPending ? "Your contact request is recorded, but the team notification is delayed." : "Your contact request has been sent to the House Delivery team for review."}
              </p>
            </div>
          ) : savedEmail ? (
            <div role="status" className="mt-8 border border-white/24 p-6 sm:p-8">
              <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-white">
                <Check className="size-4" aria-hidden="true" /> Look Book saved
              </p>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-white/66">
                {emailDeliveryPending
                  ? (deliveryRetryAvailable ? "Your selections are safely saved, but email delivery has not been confirmed. You can view or download your Look Book now and retry delivery." : "Your Look Book is saved. Our team needs to confirm email delivery before another send; please contact hello@housedelivery.ca. You can still view or download it now.")
                  : `Your ${definition.residenceLabel} Look Book email has been accepted for delivery to ${savedEmail}.`}
              </p>
            </div>
          ) : null}

          {savedEmail && followUpNotificationPending ? <p role="status" className="mt-5 text-sm leading-6 text-white/70">Your contact request is saved; the team notification is delayed. Retrying delivery will not resend an already accepted Look Book email.</p> : null}
          {savedEmail && (emailDeliveryPending || followUpNotificationPending) && deliveryRetryAvailable ? <button type="button" disabled={submitting} onClick={() => void retryDelivery()} className="mt-5 min-h-12 border border-white/50 px-5 text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-50">{submitting ? "Retrying…" : "Retry delivery"}</button> : null}
          {error && activeForm === null ? <p role="alert" className="mt-5 text-sm text-white">{error}</p> : null}

          {hasSavedLookBook || firstNationsBook ? (
            <div
              className={`mt-8 grid max-w-3xl gap-3 ${savedView ? "sm:grid-cols-1" : "sm:grid-cols-2"}`}
              data-lookbook-saved-actions
            >
              {hasSavedLookBook && !savedView && !firstNationsBook ? (
                <Link
                  href={hasSavedLookBook}
                  className="flex min-h-14 items-center justify-between gap-5 bg-white px-6 text-[10px] font-semibold uppercase tracking-[0.17em] text-black hover:bg-white/84 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span>Open My Saved Look Book</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
              {hasSavedLookBook && !firstNationsBook ? (
                <Link href={`/build-your-home?lookBook=${encodeURIComponent(configurationId!)}#project-inquiry`} className="flex min-h-14 items-center justify-between gap-5 border border-white/44 px-6 text-left text-[10px] font-semibold uppercase tracking-[0.17em] text-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                  <span>Discuss This Look Book</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={print.download}
                disabled={print.preparing}
                className="flex min-h-14 items-center justify-between gap-5 border border-white/44 px-6 text-left text-[10px] font-semibold uppercase tracking-[0.17em] text-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-wait disabled:opacity-60"
              >
                <span>{print.preparing ? "Preparing PDF…" : "Download PDF"}</span>
                <Download className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : !savedView ? (
            <div className="mt-8 max-w-3xl">
              <button
                type="button"
                onClick={openEmailForm}
                aria-expanded={activeForm === "email"}
                data-lookbook-primary-cta
                className="flex min-h-16 w-full items-center justify-between gap-6 bg-white px-6 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-black hover:bg-white/84 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-8"
              >
                <span>Get My Look Book</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-white/58">
                Keep your selections, return anytime, and receive your personalized
                Look Book.
              </p>
            </div>
          ) : null}

          <a
            href="#home-look-book-content"
            data-lookbook-anonymous-link
            className="mt-8 inline-flex min-h-11 items-center gap-3 border-b border-white/28 text-[9px] font-semibold uppercase tracking-[0.17em] text-white/64 transition-colors hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {firstNationsBook ? "View Look Book" : "View online without saving"}
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>

          {activeForm === "email" ? (
            <form
              id="lookbook-email-form"
              data-clarity-mask="true"
              aria-labelledby="lookbook-email-heading"
              onSubmit={submitEmail}
              className="mt-6 max-w-3xl scroll-mt-40 bg-[#e7e3d8] p-6 text-black sm:p-9"
            >
              <div className="flex items-start justify-between gap-5">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/58">
                    Keep your Look Book
                  </p>
                  <h4 id="lookbook-email-heading" tabIndex={-1} className="mt-4 max-w-xl text-3xl font-medium leading-tight tracking-[-0.045em] sm:text-4xl">Your design. Yours to keep.</h4>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-black/70">We&apos;ll email your personalized Look Book so you can revisit your selections, share your ideas and enjoy bringing your vision together.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveForm(null)}
                  className="min-h-11 px-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-black/58"
                >
                  Close
                </button>
              </div>
              <div className="mt-7 grid gap-6 sm:grid-cols-2">
                <label className={labelClass}>
                  First name / Required
                  <input className={inputClass} name="firstName" autoComplete="given-name" maxLength={80} defaultValue={savedCustomer?.firstName} required />
                </label>
                <label className={labelClass}>
                  Email address / Required
                  <input className={inputClass} type="email" name="email" autoComplete="email" maxLength={254} defaultValue={savedEmail} required />
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Phone / Optional
                  <input className={inputClass} type="tel" name="phone" autoComplete="tel" maxLength={50} />
                </label>
              </div>
              <h5 className="mt-8 text-xl font-medium tracking-[-0.03em]">Ready to explore what&apos;s possible?</h5>
              <label className="mt-4 flex min-h-12 items-start gap-3 text-sm leading-6 text-black/72">
                <input className="mt-1 size-5 shrink-0 accent-black" type="checkbox" name="followUpRequested" />
                <span>{lookBookContactRequestText}</span>
              </label>
              <label className="hidden" aria-hidden="true">
                Company<input name="company" tabIndex={-1} autoComplete="off" />
              </label>
              <p className="mt-6 text-xs leading-5 text-black/52">
                {lookBookPrivacyText} <Link className="underline underline-offset-4" href="/privacy">Privacy &amp; Cookies</Link>
              </p>
              {error ? <p role="alert" className="mt-5 bg-amber-100 p-4 text-sm leading-6 text-amber-900">{error}</p> : null}
              <button
                type="submit"
                disabled={submitting}
                className="mt-7 flex min-h-14 w-full items-center justify-between gap-5 bg-black px-6 text-left text-[10px] font-semibold uppercase tracking-[0.17em] text-white disabled:cursor-wait disabled:opacity-55"
              >
                <span>{submitting ? "Sending…" : "Send My Look Book"}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </form>
          ) : null}

          {!firstNationsBook ? <div id="check-my-property" className="mt-12 border-t border-white/18 pt-8">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/52">Optional next step</p>
            <p className="mt-4 text-xl font-medium tracking-[-0.03em] text-white">Now, imagine coming home to it.</p>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/64">You&apos;ve explored the possibilities. You&apos;ve made it your own. Whenever you&apos;re ready, we&apos;d love to help you explore how your design could come to life.</p>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/64">{billOfMaterialsCopy}</p>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/64"><span className="font-medium text-white/84">Experience your home before it&apos;s built.</span> A personalized architectural walkthrough can bring your selected design, interiors and finishes to life. {walkthroughQualification}</p>
            <button type="button" onClick={openPropertyFormFromClosing} className="mt-5 inline-flex min-h-12 items-center gap-6 border-b border-white/50 text-[10px] font-semibold uppercase tracking-[.15em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Let&apos;s bring it to life <ArrowRight className="size-4" aria-hidden="true" /></button>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <h4 className="text-2xl font-medium tracking-[-0.04em] text-white sm:text-3xl">
                  Could this home work for your property?
                </h4>
                <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
                  Share a few project details when you’d like House Delivery to
                  review how this selected home may fit your property and discuss next steps. This is a personal review, not an instant property snapshot.
                </p>
              </div>
              <button
                type="button"
                onClick={openPropertyForm}
                aria-expanded={activeForm === "property"}
                className="flex min-h-14 items-center justify-between gap-5 border border-white/44 px-6 text-left text-[10px] font-semibold uppercase tracking-[0.17em] text-white hover:bg-white hover:text-black"
              >
                <span>Request a Review of This Home</span>
                <House className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div> : null}

          {!firstNationsBook && activeForm === "property" ? (
            <form
              id="lookbook-property-form"
              onSubmit={submitProperty}
              className="scroll-mt-40 mt-6 max-w-4xl bg-[#e7e3d8] p-6 text-black sm:p-9"
            >
              <div className="flex items-start justify-between gap-5">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/58">
                    Property feasibility
                  </p>
                  <h4 id="lookbook-property-heading" tabIndex={-1} className="mt-3 text-2xl font-medium tracking-[-0.04em] outline-none">
                    Request a review of this home
                  </h4>
                </div>
                <button type="button" onClick={() => setActiveForm(null)} className="min-h-11 px-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-black/58">Close</button>
              </div>
              {!hasSavedContact ? (
                <div className="mt-7 grid gap-6 border-b border-black/15 pb-7 sm:grid-cols-2">
                  <label className={labelClass}>First name / Required<input className={inputClass} name="firstName" autoComplete="given-name" required /></label>
                  <label className={labelClass}>Email address / Required<input className={inputClass} type="email" name="email" autoComplete="email" required /></label>
                  <label className={`${labelClass} sm:col-span-2`}>Phone / Optional<input className={inputClass} type="tel" name="phone" autoComplete="tel" /></label>
                </div>
              ) : null}
              <div className="mt-7 grid gap-6 sm:grid-cols-2">
                <label className={labelClass}>City / Municipality<input className={inputClass} name="municipality" autoComplete="address-level2" required /></label>
                <label className={labelClass}>Province<input className={inputClass} name="province" autoComplete="address-level1" defaultValue="British Columbia" required /></label>
                <label className={labelClass}>Postal code<input className={inputClass} name="postalCode" autoComplete="postal-code" required /></label>
                <label className={labelClass}>Property status<select className={selectClass} name="propertyStatus" defaultValue="" required><option value="" disabled>Select one</option><option value="owned_or_controlled">I own/control the property</option><option value="acquiring">I’m in the process of acquiring it</option><option value="identified">I have a property identified</option><option value="exploring">I’m still exploring</option></select></label>
                <label className={labelClass}>Project type<select className={selectClass} name="projectType" defaultValue="" required><option value="" disabled>Select one</option><option value="one_home">One Home</option><option value="multiple_homes">Multiple Homes</option><option value="development_project">Development Project</option><option value="first_nations_community_housing">First Nations / Community Housing</option><option value="general_contractor_builder">General Contractor / Builder</option><option value="other">Other</option></select></label>
                <label className={labelClass}>Approximate timing<select className={selectClass} name="timing" defaultValue="" required><option value="" disabled>Select one</option><option value="as_soon_as_possible">As soon as possible</option><option value="within_6_months">Within 6 months</option><option value="6_to_12_months">6 to 12 months</option><option value="12_plus_months">12+ months</option><option value="just_exploring">Just exploring</option></select></label>
                <label className={`${labelClass} sm:col-span-2`}>Property address / Optional<input className={inputClass} name="address" autoComplete="street-address" /></label>
                <label className={labelClass}>Homes / units / Optional<input className={inputClass} type="number" name="unitCount" min="1" max="10000" inputMode="numeric" /></label>
                <label className={`${labelClass} sm:col-span-2`}>Project note / Optional<textarea className={inputClass} name="notes" rows={3} /></label>
              </div>
              <label className="hidden" aria-hidden="true">Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
              <p className="mt-7 border border-black/18 p-4 text-sm leading-6 text-black/68">
                By submitting this request, you’re asking House Delivery to contact
                you about whether this home may work for your property or project.
              </p>
              {error ? <p role="alert" className="mt-5 bg-amber-100 p-4 text-sm leading-6 text-amber-900">{error}</p> : null}
              <button type="submit" disabled={submitting} className="mt-7 flex min-h-14 w-full items-center justify-between gap-5 bg-black px-6 text-left text-[10px] font-semibold uppercase tracking-[0.17em] text-white disabled:cursor-wait disabled:opacity-55"><span>{submitting ? "Submitting…" : "Request a Review of This Home"}</span><ArrowRight className="size-4" aria-hidden="true" /></button>
            </form>
          ) : null}
        </div>
      </section>

      {children(personalizedHomeTitle, print, savedCustomer, firstNationsBook ? undefined : openPropertyFormFromClosing)}

      <section
        className="look-book-screen-control bg-[#111216] px-5 pb-16 text-white sm:px-8 sm:pb-20 lg:px-12 lg:pb-24"
        data-lookbook-closing-actions
      >
        <div className="mx-auto grid max-w-[1504px] gap-8 border-t border-white/20 pt-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end lg:gap-16">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/52">
              {displayTitle} Look Book
            </p>
            <h3 className="mt-4 text-[clamp(2rem,3.5vw,3.75rem)] font-medium leading-[0.92] tracking-[-0.05em] text-white">
              Ready when you are.
            </h3>
          </div>
          <div className={`grid gap-3 ${savedView ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {!firstNationsBook && !hasSavedLookBook && !savedView ? (
              <button
                type="button"
                onClick={openEmailFormFromClosing}
                aria-expanded={activeForm === "email"}
                className="flex min-h-14 items-center justify-between gap-4 bg-white px-5 text-left text-[9px] font-semibold uppercase tracking-[0.15em] text-black hover:bg-white/84 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <span>Get My Look Book</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
            ) : null}
            {!firstNationsBook && hasSavedLookBook && !savedView ? (
              <Link
                href={hasSavedLookBook}
                className="flex min-h-14 items-center justify-between gap-4 bg-white px-5 text-[9px] font-semibold uppercase tracking-[0.15em] text-black hover:bg-white/84 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <span>Open My Saved Look Book</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={print.download}
              disabled={print.preparing}
              className={`${savedView ? "bg-white text-black hover:bg-white/84" : "border border-white/44 text-white hover:bg-white hover:text-black"} flex min-h-14 items-center justify-between gap-4 px-5 text-left text-[9px] font-semibold uppercase tracking-[0.15em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-wait disabled:opacity-60`}
            >
              <span>{print.preparing ? "Preparing PDF…" : "Download My Look Book"}</span>
              <Download className="size-4 shrink-0" aria-hidden="true" />
            </button>
            {printStatus === "error" ? <p role="alert" className="text-sm text-white/80">Some Look Book images or fonts couldn’t load. Try again to prepare the complete PDF.</p> : null}
            {firstNationsReturnHref ? (
              <a
                href={firstNationsReturnHref}
                className="flex min-h-14 items-center justify-between gap-4 border border-white/44 px-5 text-left text-[9px] font-semibold uppercase tracking-[0.15em] text-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <span>Return to My Project</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </a>
            ) : !firstNationsBook ? (
              <button
                type="button"
                onClick={openPropertyFormFromClosing}
                aria-expanded={activeForm === "property"}
                className="flex min-h-14 items-center justify-between gap-4 border border-white/44 px-5 text-left text-[9px] font-semibold uppercase tracking-[0.15em] text-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <span>Request a Review of This Home</span>
                <House className="size-4 shrink-0" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </section>
      {printFeedback}
    </>
  );
}
