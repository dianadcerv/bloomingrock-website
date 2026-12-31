"use client";

import { useActionState, useId, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import {
  GOV_WORK_ANSWERS,
  SAM_ANSWERS,
  SHOP_SIZES,
  SHOP_TYPES,
  type ShopSize,
  type ShopType,
} from "@/lib/job-intake-waitlist/types";
import { submitWaitlistFormSafe, type WaitlistFormState } from "./actions";

const initialState: WaitlistFormState = { ok: false };

const UTM_KEYS = ["source", "medium", "campaign", "term", "content"] as const;

export function WaitlistForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const [state, formAction, pending] = useActionState(
    submitWaitlistFormSafe,
    initialState,
  );
  const searchParams = useSearchParams();
  const formId = useId();

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopType, setShopType] = useState<ShopType | "">("");
  const [shopSize, setShopSize] = useState<ShopSize | "">("");
  const [govWork, setGovWork] = useState("");
  const [samRegistered, setSamRegistered] = useState("");
  const [referrer] = useState(() =>
    typeof document === "undefined" ? "" : document.referrer,
  );

  const utm = useMemo(() => {
    const values: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const value =
        searchParams.get(`utm_${key}`) ?? searchParams.get(key) ?? "";
      if (value) values[key] = value;
    }
    return values;
  }, [searchParams]);

  const showSam = govWork === "Yes";

  if (state.ok) {
    return (
      <div className="look-form look-form--success" role="status">
        <p className="look-form__eyebrow">You&apos;re on the list</p>
        <h2 className="look-form__title">Thanks. We&apos;ll reach out for early access.</h2>
        <p className="look-form__lead">
          Check your inbox for a short confirmation from BloomingRock. Early beta
          slots go to owner-estimators who are a strong fit and who reply when we
          ask a follow-up question.
        </p>
        <p className="look-form__note" role="note">
          <strong>Your next step:</strong> Reply to that email with one sentence
          on how quote requests land in your shop today (email, phone, portal, or
          walk-in).
        </p>
        {state.duplicate ? (
          <p className="look-form__fine">
            We updated your earlier signup with these answers.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      className={`look-form look-form--waitlist${state.error ? " look-form--has-error" : ""}`}
      action={formAction}
      id={formId}
      aria-describedby={state.error ? `${formId}-error` : undefined}
    >
      {UTM_KEYS.map((key) => (
        <input key={key} type="hidden" name={`utm_${key}`} value={utm[key] ?? ""} readOnly />
      ))}
      <input type="hidden" name="referrer" value={referrer} readOnly />

      <p className="look-form__eyebrow">Early access</p>
      <h2 className="look-form__title">Join the waitlist</h2>
      <p className="look-form__lead">
        A short form for owner-estimators at fab, machine, and maker shops. We
        use it to prioritize beta invites, not to blast a newsletter.
      </p>

      {state.error ? (
        <p className="look-form__error" id={`${formId}-error`} role="alert">
          {state.error}
        </p>
      ) : null}

      <label className="look-field" htmlFor="waitlist-email">
        <span className="look-field__label">
          Work email <span className="look-field__required">Required</span>
        </span>
        <input
          id="waitlist-email"
          name="email"
          type="email"
          autoComplete="email"
          className="look-field__input"
          required
          disabled={pending}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={state.error ? true : undefined}
        />
      </label>

      <div className="look-form__grid">
        <label className="look-field" htmlFor="waitlist-name">
          <span className="look-field__label">Your name</span>
          <input
            id="waitlist-name"
            name="name"
            type="text"
            autoComplete="name"
            className="look-field__input"
            disabled={pending}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={state.error ? true : undefined}
          />
        </label>
        <label className="look-field" htmlFor="waitlist-shop">
          <span className="look-field__label">Shop name</span>
          <input
            id="waitlist-shop"
            name="shopName"
            type="text"
            autoComplete="organization"
            className="look-field__input"
            disabled={pending}
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            aria-invalid={state.error ? true : undefined}
          />
        </label>
      </div>

      <label className="look-field" htmlFor="waitlist-shop-type">
        <span className="look-field__label">
          What kind of shop are you? <span className="look-field__required">Required</span>
        </span>
        <select
          id="waitlist-shop-type"
          name="shopType"
          className="look-field__input"
          required
          disabled={pending}
          value={shopType}
          onChange={(e) => setShopType(e.target.value as ShopType | "")}
          aria-invalid={state.error ? true : undefined}
        >
          <option value="" disabled>
            Select one
          </option>
          {SHOP_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <label className="look-field" htmlFor="waitlist-shop-size">
        <span className="look-field__label">
          About how many people work there?{" "}
          <span className="look-field__required">Required</span>
        </span>
        <select
          id="waitlist-shop-size"
          name="shopSize"
          className="look-field__input"
          required
          disabled={pending}
          value={shopSize}
          onChange={(e) => setShopSize(e.target.value as ShopSize | "")}
          aria-invalid={state.error ? true : undefined}
        >
          <option value="" disabled>
            Select one
          </option>
          {SHOP_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="look-field">
        <legend className="look-field__label">
          Do you take government or defense jobs, as a prime or a subcontractor?{" "}
          <span className="look-field__required">Required</span>
        </legend>
        <div
          className="look-form__radio-group look-form__radio-group--bordered"
          role="radiogroup"
          aria-invalid={state.error ? true : undefined}
        >
          {GOV_WORK_ANSWERS.map((answer) => (
            <label key={answer} className="look-form__radio">
              <input
                type="radio"
                name="govWork"
                value={answer}
                required
                disabled={pending}
                checked={govWork === answer ? true : false}
                onChange={() => {
                  setGovWork(answer);
                  if (answer !== "Yes") setSamRegistered("");
                }}
              />
              {answer}
            </label>
          ))}
        </div>
      </fieldset>

      {showSam ? (
        <fieldset className="look-field">
          <legend className="look-field__label">
            Is your shop registered in SAM.gov?{" "}
            <span className="look-field__required">Required</span>
          </legend>
          <div
            className="look-form__radio-group look-form__radio-group--bordered"
            role="radiogroup"
            aria-invalid={state.error ? true : undefined}
          >
            {SAM_ANSWERS.map((answer) => (
              <label key={answer} className="look-form__radio">
                <input
                  type="radio"
                  name="samRegistered"
                  value={answer}
                  required
                  disabled={pending}
                  checked={samRegistered === answer ? true : false}
                  onChange={() => setSamRegistered(answer)}
                />
                {answer}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <p className="look-form__fine" role="note">
        We use your answers to prioritize beta access and to follow up about the
        Job Intake App. We do not sell this list. Government-fit flags are for
        future conversations only, not compliance advice.
      </p>

      {turnstileSiteKey ? <TurnstileWidget siteKey={turnstileSiteKey} /> : null}

      <button className="btn btn--primary" type="submit" disabled={pending}>
        {pending ? "Submitting…" : "Join the waitlist"}
      </button>
    </form>
  );
}