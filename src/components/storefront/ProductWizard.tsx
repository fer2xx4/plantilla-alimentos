"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import { formatPrice } from "@/lib/money";
import {
  bump,
  chooseOne,
  customerRule,
  extraCentsOf,
  isStepValid,
  labelsOf,
  stepKind,
  stepPrompt,
  stepTotal,
  toggleMulti,
  type Selection,
  type WizardStep,
} from "@/lib/wizard";

interface ProductWizardProps {
  product: { name: string; priceCents: number; steps: WizardStep[] };
  currency: string;
  onClose: () => void;
  onAdd: (result: { selection: Selection; quantity: number; notes: string }) => void;
}

export function ProductWizard({ product, currency, onClose, onAdd }: ProductWizardProps) {
  const { steps } = product;
  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<Selection>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onSummary = index >= steps.length;
  const step = onSummary ? null : steps[index];
  const unitCents = product.priceCents + extraCentsOf(steps, selection);
  const allValid = steps.every((s) => isStepValid(s, selection));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Armar ${product.name}`}
        className="sf-sheet w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-surface text-ink shadow-2xl"
      >
        <div className="px-5 pt-4 pb-3 border-b border-line">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-black tracking-tight leading-tight">{product.name}</h2>
              <p className="text-sm text-muted">{formatPrice(unitCents, currency)}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-full p-2 text-muted hover:bg-surface-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 flex gap-1.5" aria-hidden>
            {Array.from({ length: steps.length + 1 }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-brand" : "bg-line"}`}
              />
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {step ? (
            <StepView
              step={step}
              position={index + 1}
              total={steps.length}
              selection={selection}
              currency={currency}
              onChange={setSelection}
            />
          ) : (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Resumen</p>
                <h3 className="text-lg font-extrabold">Revisa tu pedido</h3>
              </div>

              <ul className="space-y-2">
                {steps.map((s, i) => {
                  const chosenText = labelsOf([s], selection)
                    .map((l) => (l.quantity > 1 ? `${l.optionName} x${l.quantity}` : l.optionName))
                    .join(", ");
                  return (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-line p-3.5"
                    >
                      <div className="text-sm">
                        <p className="font-bold">{s.groupName}</p>
                        <p className="text-muted">
                          {chosenText || "Ninguna"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={`Cambiar ${s.groupName}`}
                        className="text-xs font-bold text-ink underline underline-offset-2 cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1" htmlFor="wizard-notes">
                  Observaciones (opcional)
                </label>
                <input
                  id="wizard-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. sin cebolla, salsa aparte"
                  className="sf-field"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Cantidad</span>
                <div className="inline-flex items-center gap-1 rounded-full bg-surface-2 p-1">
                  <button
                    type="button"
                    aria-label="Quitar uno"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-full bg-surface border border-line flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Agregar uno más"
                    disabled={quantity >= 20}
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="w-8 h-8 rounded-full bg-brand text-on-brand flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-line p-4 flex items-center gap-3 bg-surface-2 rounded-b-3xl">
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex((i) => i - 1)}
              className="rounded-full border border-line bg-surface px-5 py-3 text-sm font-bold cursor-pointer"
            >
              Atrás
            </button>
          )}
          {step ? (
            <button
              type="button"
              disabled={!isStepValid(step, selection)}
              onClick={() => setIndex((i) => i + 1)}
              className="flex-1 rounded-full bg-brand text-on-brand px-5 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {index === steps.length - 1 ? "Revisar pedido" : "Siguiente"}
            </button>
          ) : (
            <button
              type="button"
              disabled={!allValid}
              onClick={() => onAdd({ selection, quantity, notes: notes.trim() })}
              className="flex-1 rounded-full bg-brand text-on-brand px-5 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              Agregar al pedido · {formatPrice(unitCents * quantity, currency)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StepView({
  step,
  position,
  total,
  selection,
  currency,
  onChange,
}: {
  step: WizardStep;
  position: number;
  total: number;
  selection: Selection;
  currency: string;
  onChange: (next: Selection) => void;
}) {
  const kind = stepKind(step);
  const chosen = stepTotal(step, selection);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-muted">
          Paso {position} de {total}
        </p>
        <h3 className="text-lg font-extrabold leading-snug">{stepPrompt(step)}</h3>
        <p className="text-sm text-muted">
          {customerRule(step)}
          {kind !== "single" && ` · ${chosen} de ${step.maxSelect}`}
        </p>
      </div>

      <div
        role={kind === "single" ? "radiogroup" : "group"}
        aria-label={stepPrompt(step)}
        className="space-y-2"
      >
        {step.options.map((option) => {
          const quantity = selection[option.id] ?? 0;
          const selected = quantity > 0;
          const price =
            option.priceDeltaCents > 0 ? `+${formatPrice(option.priceDeltaCents, currency)}` : null;

          if (kind === "repeat") {
            return (
              <div
                key={option.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                  selected ? "border-brand bg-brand/10" : "border-line"
                } ${option.isAvailable ? "" : "opacity-50"}`}
              >
                <div>
                  <p className="font-bold text-sm">{option.name}</p>
                  <p className="text-xs text-muted">
                    {option.isAvailable ? price ?? "\u00A0" : "Agotada"}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-surface-2 p-1">
                  <button
                    type="button"
                    aria-label={`Quitar una ${option.name}`}
                    disabled={quantity === 0}
                    onClick={() => onChange(bump(step, selection, option.id, -1))}
                    className="w-8 h-8 rounded-full bg-surface border border-line flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-7 text-center text-sm font-bold">{quantity}</span>
                  <button
                    type="button"
                    aria-label={`Agregar una ${option.name}`}
                    disabled={!option.isAvailable || chosen >= step.maxSelect}
                    onClick={() => onChange(bump(step, selection, option.id, 1))}
                    className="w-8 h-8 rounded-full bg-brand text-on-brand flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          const disabled = !option.isAvailable || (kind === "multi" && !selected && chosen >= step.maxSelect);
          return (
            <button
              key={option.id}
              type="button"
              role={kind === "single" ? "radio" : "checkbox"}
              aria-checked={selected}
              disabled={disabled}
              onClick={() =>
                onChange(
                  kind === "single"
                    ? chooseOne(step, selection, option.id)
                    : toggleMulti(step, selection, option.id)
                )
              }
              className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? "border-brand bg-brand/10" : "border-line hover:bg-surface-2"
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`flex h-5 w-5 items-center justify-center border-2 ${
                    kind === "single" ? "rounded-full" : "rounded-md"
                  } ${selected ? "border-brand bg-brand text-on-brand" : "border-muted"}`}
                >
                  {selected && <Check className="w-3 h-3" />}
                </span>
                <span className="font-bold text-sm">{option.name}</span>
              </span>
              <span className="text-xs text-muted">
                {option.isAvailable ? price : "Agotada"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
