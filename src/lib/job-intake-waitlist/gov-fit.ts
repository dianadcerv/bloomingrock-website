import type { GovFitLevel, GovWorkAnswer, SamAnswer } from "./types";

export function scoreGovernmentFit(
  govWork: GovWorkAnswer,
  samRegistered?: SamAnswer,
): { level: GovFitLevel; reason: string } {
  if (govWork === "No") {
    return {
      level: "Low",
      reason: "They do not take government or defense jobs today.",
    };
  }

  if (govWork === "Not sure" || govWork === "Would like to in the future") {
    return {
      level: "Medium",
      reason:
        govWork === "Not sure"
          ? "Not sure yet about government or defense work."
          : "Would like to take government or defense work in the future.",
    };
  }

  if (govWork === "Yes") {
    if (samRegistered === "Yes") {
      return {
        level: "High",
        reason:
          "Takes government or defense work and reports SAM.gov registration.",
      };
    }
    return {
      level: "Medium",
      reason:
        samRegistered === "No"
          ? "Takes government or defense work but is not registered in SAM.gov."
          : "Takes government or defense work; SAM.gov registration is not confirmed.",
    };
  }

  return {
    level: "Low",
    reason: "Government or defense work answer was not recognized.",
  };
}