export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1).replace(".", ",")}%`;
}

export function formatRating(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

export function calcDiscountPercent(
  price: number,
  oldPrice: number | null
): number | null {
  if (oldPrice === null || oldPrice <= price || oldPrice <= 0) {
    return null;
  }
  const pct = Math.round(((oldPrice - price) / oldPrice) * 100);
  return pct > 0 ? pct : null;
}

export function formatPostedDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Sao_Paulo",
    }).format(d);
  } catch {
    return iso;
  }
}

export function storeBadgeStyle(store: string): {
  bg: string;
  text: string;
  dot: string;
} {
  switch (store) {
    case "Shopee":
      return {
        bg: "bg-[#FFF1EB] dark:bg-[#3A1E15]",
        text: "text-[#B53D13] dark:text-[#FFAB8C]",
        dot: "bg-[#EE4D2D]",
      };
    case "Mercado Livre":
      return {
        bg: "bg-[#FEF7DB] dark:bg-[#332A0B]",
        text: "text-[#7A5900] dark:text-[#FDE068]",
        dot: "bg-[#EAB308]",
      };
    case "Amazon":
      return {
        bg: "bg-[#EAF3FA] dark:bg-[#142636]",
        text: "text-[#145388] dark:text-[#93C5FD]",
        dot: "bg-[#2563EB]",
      };
    default:
      return {
        bg: "bg-surface-variant",
        text: "text-on-surface-variant",
        dot: "bg-primary",
      };
  }
}

export function categoryLabel(category: string): string {
  switch (category) {
    case "sapato_feminino":
      return "Calçados";
    case "utensilios_cozinha":
      return "Cozinha";
    default:
      return "Achados";
  }
}
