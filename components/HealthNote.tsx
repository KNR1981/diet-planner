import { label } from "@/lib/options";

/** Doctor note shown when someone ticks pregnancy, diabetes, heart or kidney conditions. */
export function HealthNote({ health }: { health: string[] }) {
  if (!health.length) return null;
  return (
    <p className="note" role="note">
      <b>Please check with your doctor first.</b> You told us about: {health.map((h) => label("health", h).toLowerCase()).join(", ")}.
      Calorie targets and meal plans here are general estimates and may not suit you. Your doctor or a registered dietitian can set safe targets.
    </p>
  );
}

export const DISCLAIMER =
  "These are estimates, not medical advice. If you are pregnant, have diabetes, a heart or kidney condition, or take regular medication, check with a doctor before starting.";
