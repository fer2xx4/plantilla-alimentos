export interface OptionSnapshot {
  id: string;
  name: string;
  priceDeltaCents: number;
  isAvailable: boolean;
}

/** Un paso de un producto, tal como se lee de la base de datos. */
export interface ProductOptionLinkSnapshot {
  minSelect: number;
  maxSelect: number;
  allowRepeat: boolean;
  group: { name: string; options: OptionSnapshot[] };
}

export interface RequestedOption {
  optionId: string;
  quantity: number;
}

export interface ResolvedOption {
  groupName: string;
  optionName: string;
  quantity: number;
  priceDeltaCents: number;
}

export class OptionSelectionError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Valida lo que el cliente eligió contra las reglas reales del producto y
 * calcula el costo extra. Nunca confía en precios que vengan del navegador.
 */
export function resolveSelections(
  links: ProductOptionLinkSnapshot[],
  requested: RequestedOption[] = []
): { options: ResolvedOption[]; extraCents: number } {
  const wanted = new Map<string, number>();
  for (const item of requested) {
    wanted.set(item.optionId, (wanted.get(item.optionId) ?? 0) + item.quantity);
  }

  const known = new Set(links.flatMap((l) => l.group.options.map((o) => o.id)));
  for (const optionId of wanted.keys()) {
    if (!known.has(optionId)) {
      throw new OptionSelectionError(
        "Una de las opciones elegidas ya no existe. Vuelve a armar ese producto."
      );
    }
  }

  const options: ResolvedOption[] = [];
  let extraCents = 0;

  for (const link of links) {
    const { name } = link.group;
    let total = 0;

    for (const option of link.group.options) {
      const quantity = wanted.get(option.id) ?? 0;
      if (quantity === 0) continue;

      if (!option.isAvailable) {
        throw new OptionSelectionError(
          `"${option.name}" ya no está disponible.`,
          409
        );
      }
      if (!link.allowRepeat && quantity > 1) {
        throw new OptionSelectionError(
          `En "${name}" solo puedes elegir "${option.name}" una vez.`
        );
      }

      total += quantity;
      extraCents += option.priceDeltaCents * quantity;
      options.push({
        groupName: name,
        optionName: option.name,
        quantity,
        priceDeltaCents: option.priceDeltaCents,
      });
    }

    if (total < link.minSelect) {
      throw new OptionSelectionError(
        link.minSelect === 1
          ? `Falta elegir: ${name}.`
          : `En "${name}" elige al menos ${link.minSelect}.`
      );
    }
    if (total > link.maxSelect) {
      throw new OptionSelectionError(
        `En "${name}" elige máximo ${link.maxSelect}.`
      );
    }
  }

  return { options, extraCents };
}

/** Texto corto por grupo: ["Cerveza: Corona x2, Modelo", "Polvo: Tajín"]. */
export function formatOptionLines(
  options: Array<{ groupName: string; optionName: string; quantity: number }>
): string[] {
  const groups = new Map<string, string[]>();
  for (const option of options) {
    const label =
      option.quantity > 1
        ? `${option.optionName} x${option.quantity}`
        : option.optionName;
    groups.set(option.groupName, [...(groups.get(option.groupName) ?? []), label]);
  }
  return Array.from(groups, ([name, labels]) => `${name}: ${labels.join(", ")}`);
}
