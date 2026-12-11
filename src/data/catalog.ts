import type { CleaningOption } from "../types";

export const cleaningLabels: Record<CleaningOption, string> = {
  whole: "Whole fish",
  cleaned: "Cleaned",
  sliced: "Sliced",
  custom: "Custom cutting",
};

export const allCleaningOptions: CleaningOption[] = ["whole", "cleaned", "sliced", "custom"];
