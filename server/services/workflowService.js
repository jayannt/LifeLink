import {
  DONOR_APPLICATION_TRANSITIONS,
  WAITING_LIST_TRANSITIONS,
  TRANSPLANT_TRANSITIONS,
  ORGAN_OFFER_TRANSITIONS,
} from "../config/constants.js";

// Generic transition validator. Throws a 400-error if the transition is not
// permitted by the relevant state machine.
export const assertTransition = (model, transitionsMap, current, next) => {
  const allowed = transitionsMap[current] || [];
  if (!allowed.includes(next)) {
    const err = new Error(
      `Invalid status transition for ${model}: ${current} -> ${next}. Allowed: ${
        allowed.length ? allowed.join(", ") : "(terminal status)"
      }`,
    );
    err.status = 400;
    throw err;
  }
};

export const assertDonorApplicationTransition = (current, next) =>
  assertTransition(
    "DonorApplication",
    DONOR_APPLICATION_TRANSITIONS,
    current,
    next,
  );

export const assertWaitingListTransition = (current, next) =>
  assertTransition(
    "WaitingListEntry",
    WAITING_LIST_TRANSITIONS,
    current,
    next,
  );

export const assertTransplantTransition = (current, next) =>
  assertTransition("TransplantCase", TRANSPLANT_TRANSITIONS, current, next);

export const assertOrganOfferTransition = (current, next) =>
  assertTransition("OrganOffer", ORGAN_OFFER_TRANSITIONS, current, next);

export default assertTransition;
