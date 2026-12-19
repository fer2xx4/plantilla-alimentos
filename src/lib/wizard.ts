import type { RequestedOption } from "@/lib/options";

/** Lo que la tienda necesita saber de un paso para dejar que el cliente elija. */
export interface WizardOption {
  id: string;
  name: string;
  priceDeltaCents: number;
  isAvailable: boolean;
}

export interface WizardStep {
  title: string | null;
  groupName: string;
  minSelect: number;
  maxSelect: number;
  allowRepeat: boolean;
  options: WizardOption[];
}

/** optionId -> cantidad elegida. */
export type Selection = Record<string, number>;

export type StepKind = "single" | "multi" | "repeat";

export function stepKind(step: WizardStep): StepKind {
  if (step.maxSelect === 1) return "single";
  return step.allowRepeat ? "repeat" : "multi";
}

export function stepTotal(step: WizardStep, selection: Selection): number {
  return step.options.reduce((sum, o) => sum + (selection[o.id] ?? 0), 0);
}

export function isStepValid(step: WizardStep, selection: Selection): boolean {
  const total = stepTotal(step, selection);
  return total >= step.minSelect && total <= step.maxSelect;
}

/** ¿Hay opciones suficientes para cumplir los pasos obligatorios? */
export function canCompleteSteps(steps: WizardStep[]): boolean {
  return steps.every((step) => {
    if (step.minSelect === 0) return true;
    const available = step.options.filter((o) => o.isAvailable).length;
    return step.allowRepeat ? available >= 1 : available >= step.minSelect;
  });
}

function without(selection: Selection, step: WizardStep): Selection {
  const next = { ...selection };
  for (const option of step.options) delete next[option.id];
  return next;
}

/** Paso de una sola opción: elegir reemplaza; tocar la elegida la quita si es opcional. */
export function chooseOne(step: WizardStep, selection: Selection, optionId: string): Selection {
  if ((selection[optionId] ?? 0) > 0) {
    return step.minSelect === 0 ? without(selection, step) : selection;
  }
  return { ...without(selection, step), [optionId]: 1 };
}

/** Paso de varias opciones distintas (casillas). */
export function toggleMulti(step: WizardStep, selection: Selection, optionId: string): Selection {
  if ((selection[optionId] ?? 0) > 0) {
    const next = { ...selection };
    delete next[optionId];
    return next;
  }
  if (stepTotal(step, selection) >= step.maxSelect) return selection;
  return { ...selection, [optionId]: 1 };
}

/** Paso con cantidades (por ejemplo, 6 cervezas que se pueden repetir). */
export function bump(step: WizardStep, selection: Selection, optionId: string, delta: number): Selection {
  const current = selection[optionId] ?? 0;
  const next = current + delta;
  if (next < 0) return selection;
  if (delta > 0 && stepTotal(step, selection) >= step.maxSelect) return selection;
  const result = { ...selection };
  if (next === 0) delete result[optionId];
  else result[optionId] = next;
  return result;
}

export function toRequested(selection: Selection): RequestedOption[] {
  return Object.entries(selection)
    .filter(([, quantity]) => quantity > 0)
    .map(([optionId, quantity]) => ({ optionId, quantity }));
}

export function extraCentsOf(steps: WizardStep[], selection: Selection): number {
  return steps.reduce(
    (sum, step) =>
      sum +
      step.options.reduce(
        (stepSum, o) => stepSum + o.priceDeltaCents * (selection[o.id] ?? 0),
        0
      ),
    0
  );
}

/** Lo elegido, en el orden de los pasos, para mostrarlo en el carrito. */
export function labelsOf(steps: WizardStep[], selection: Selection) {
  return steps.flatMap((step) =>
    step.options
      .filter((o) => (selection[o.id] ?? 0) > 0)
      .map((o) => ({
        groupName: step.groupName,
        optionName: o.name,
        quantity: selection[o.id],
      }))
  );
}

export function stepPrompt(step: WizardStep): string {
  return step.title?.trim() || `Elige: ${step.groupName}`;
}

/** La regla en lenguaje del cliente. */
export function customerRule(step: WizardStep): string {
  const { minSelect: min, maxSelect: max, allowRepeat } = step;
  const repeat = allowRepeat && max > 1 ? " (puedes repetir)" : "";
  if (min === max) return max === 1 ? "Elige 1" : `Elige ${max}${repeat}`;
  if (min === 0) return max === 1 ? "Opcional · elige 1" : `Opcional · hasta ${max}${repeat}`;
  return `Elige de ${min} a ${max}${repeat}`;
}
