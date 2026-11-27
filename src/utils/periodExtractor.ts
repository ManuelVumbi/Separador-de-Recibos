export const PORTUGUESE_MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MONTH_ALIASES: Array<{ regex: RegExp; monthIndex: number }> = [
  { regex: /\b(?:janeiro|jan\.?|january)\b/i, monthIndex: 0 },
  { regex: /\b(?:fevereiro|fev\.?|february|feb\.?)\b/i, monthIndex: 1 },
  { regex: /\b(?:mar[çc]o|mar\.?|march)\b/i, monthIndex: 2 },
  { regex: /\b(?:abril|abr\.?|april|apr\.?)\b/i, monthIndex: 3 },
  { regex: /\b(?:maio|mai\.?|may)\b/i, monthIndex: 4 },
  { regex: /\b(?:junho|jun\.?|june)\b/i, monthIndex: 5 },
  { regex: /\b(?:julho|jul\.?|july)\b/i, monthIndex: 6 },
  { regex: /\b(?:agosto|ago\.?|august|aug\.?)\b/i, monthIndex: 7 },
  { regex: /\b(?:setembro|set\.?|september|sep\.?|sept\.?)\b/i, monthIndex: 8 },
  { regex: /\b(?:outubro|out\.?|october|oct\.?)\b/i, monthIndex: 9 },
  { regex: /\b(?:novembro|nov\.?|november)\b/i, monthIndex: 10 },
  { regex: /\b(?:dezembro|dez\.?|december|dec\.?)\b/i, monthIndex: 11 },
];

/**
 * Returns the current month and year formatted in Portuguese, e.g. "Novembro 2026"
 */
export function getCurrentMonthYearPt(date: Date = new Date()): string {
  const month = PORTUGUESE_MONTHS[date.getMonth()] || 'Novembro';
  const year = date.getFullYear();
  return `${month} ${year}`;
}

/**
 * Returns current month and year formatted with "de", e.g. "Novembro de 2026"
 */
export function getCurrentReferenceMonthYearPt(date: Date = new Date()): string {
  const month = PORTUGUESE_MONTHS[date.getMonth()] || 'Novembro';
  const year = date.getFullYear();
  return `${month} de ${year}`;
}

function findMonthIndexInText(text: string): number {
  const clean = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const item of MONTH_ALIASES) {
    if (item.regex.test(text) || item.regex.test(clean)) {
      return item.monthIndex;
    }
  }
  return -1;
}

function findValidYearInText(text: string): number | undefined {
  const match = text.match(/\b(20\d{2})\b/);
  if (match) {
    const y = parseInt(match[1], 10);
    if (y >= 2015 && y <= 2099) return y;
  }
  return undefined;
}

/**
 * Normalizes a raw period string (e.g. "11/2026", "NOV/2026", "2026-11", "30/11/2026",
 * "Novembro de 2026", "11") into standard "<Mês> <Ano>" format (e.g. "Novembro 2026").
 */
export function normalizePeriodString(
  raw?: string | null,
  fallbackYear?: number,
  allowStandaloneMonthNumber: boolean = false
): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const defaultYear = fallbackYear || new Date().getFullYear();

  // 1. Named month (full or abbreviated) + optional year
  const monthIdx = findMonthIndexInText(trimmed);
  if (monthIdx >= 0) {
    const year = findValidYearInText(trimmed) || defaultYear;
    return `${PORTUGUESE_MONTHS[monthIdx]} ${year}`;
  }

  // 2. Full date DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = trimmed.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2})\b/);
  if (dmyMatch) {
    const m = parseInt(dmyMatch[2], 10);
    const y = parseInt(dmyMatch[3], 10);
    if (m >= 1 && m <= 12) {
      return `${PORTUGUESE_MONTHS[m - 1]} ${y}`;
    }
  }

  // 3. ISO date YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = trimmed.match(/\b(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/);
  if (ymdMatch) {
    const y = parseInt(ymdMatch[1], 10);
    const m = parseInt(ymdMatch[2], 10);
    if (m >= 1 && m <= 12) {
      return `${PORTUGUESE_MONTHS[m - 1]} ${y}`;
    }
  }

  // 4. Month/Year: MM/YYYY or MM-YYYY
  const myMatch = trimmed.match(/\b(0?[1-9]|1[0-2])[\/\-.](20\d{2})\b/);
  if (myMatch) {
    const m = parseInt(myMatch[1], 10);
    const y = parseInt(myMatch[2], 10);
    if (m >= 1 && m <= 12) {
      return `${PORTUGUESE_MONTHS[m - 1]} ${y}`;
    }
  }

  // 5. Year/Month: YYYY/MM or YYYY-MM
  const ymMatch = trimmed.match(/\b(20\d{2})[\/\-.](0?[1-9]|1[0-2])\b/);
  if (ymMatch) {
    const y = parseInt(ymMatch[1], 10);
    const m = parseInt(ymMatch[2], 10);
    if (m >= 1 && m <= 12) {
      return `${PORTUGUESE_MONTHS[m - 1]} ${y}`;
    }
  }

  // 6. Standalone month number (e.g. "Período: 11" -> "Novembro 2026")
  if (allowStandaloneMonthNumber) {
    const numMatch = trimmed.match(/^(?:0?([1-9])|1[0-2])$/);
    if (numMatch) {
      const m = parseInt(trimmed, 10);
      if (m >= 1 && m <= 12) {
        return `${PORTUGUESE_MONTHS[m - 1]} ${defaultYear}`;
      }
    }
  }

  return undefined;
}

/**
 * Extracts and normalizes the payroll period from spatially sorted lines of a PDF receipt page.
 */
export function extractPeriodFromLines(lines: string[]): string | undefined {
  if (!lines || lines.length === 0) return undefined;

  const fullText = lines.join('\n');
  const pageYear = findValidYearInText(fullText) || new Date().getFullYear();

  // Pass 1: Explicit Period / Month labels (same line or next line)
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const nextLine = lines[idx + 1] || '';

    const labelMatch = line.match(
      /(?:Per[íi]odo(?:\s+de\s+(?:Processamento|Vencimento|Pagamento|Sal[áa]rio))?|M[êe]s(?:\s+de\s+(?:Refer[êe]ncia|Processamento|Vencimento|Pagamento|Sal[áa]rio))?|Referente\s+a|Compet[êe]ncia|Vencimento\s+de|Sal[áa]rio\s+de)\s*[:.]?\s*(.*)$/i
    );

    if (labelMatch) {
      let afterLabel = (labelMatch[1] || '')
        .replace(/\s*(?:Data(?:\s+de)?\s+Fecho|Data\s+Processamento|Dias|N\.?[ºo°]|Venc\.?|Benef|Contrib).*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (afterLabel) {
        const parsed = normalizePeriodString(afterLabel, pageYear, true);
        if (parsed) return parsed;
      }

      // Check if label had its value on the next line (common in Primavera table headers)
      if (!afterLabel && nextLine) {
        const nextParsed = normalizePeriodString(nextLine, pageYear, true);
        if (nextParsed) return nextParsed;
      }
    }
  }

  // Pass 2: Any explicit "<MonthName> <Year>" or "<MonthName> de <Year>" or "<MonthName>/<Year>" anywhere on the page
  for (const line of lines) {
    const monthYearPattern =
      /\b(?:janeiro|jan|fevereiro|fev|mar[çc]o|mar|abril|abr|maio|mai|junho|jun|julho|jul|agosto|ago|setembro|set|outubro|out|novembro|nov|dezembro|dez)\b(?:\s+de|\s*[\/\-.]|\s+)\s*(20\d{2})\b/i;
    const m = line.match(monthYearPattern);
    if (m) {
      const parsed = normalizePeriodString(m[0], pageYear, false);
      if (parsed) return parsed;
    }
  }

  // Pass 3: Closing / Processing / Payment date (e.g. "Data Fecho: 30/11/2026" or "30-11-2026")
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const nextLine = lines[idx + 1] || '';

    if (/(?:Data(?:\s+de)?\s*(?:Fecho|Processamento|Pagamento|Emiss[ãa]o|Vencimento)|Fecho)/i.test(line)) {
      const parsed =
        normalizePeriodString(line, pageYear, false) ||
        normalizePeriodString(nextLine, pageYear, false);
      if (parsed) return parsed;
    }
  }

  // Pass 4: Standalone MM/YYYY or YYYY-MM anywhere in top portion or body
  for (const line of lines) {
    const myMatch = line.match(/\b(?:0?[1-9]|1[0-2])[\/\-](20\d{2})\b|\b(20\d{2})[\/\-](?:0?[1-9]|1[0-2])\b/);
    if (myMatch) {
      const parsed = normalizePeriodString(myMatch[0], pageYear, false);
      if (parsed) return parsed;
    }
  }

  // Pass 5: Standalone full month name anywhere (e.g. "Novembro")
  const standaloneMonthRegex =
    /\b(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i;
  for (const line of lines) {
    const m = line.match(standaloneMonthRegex);
    if (m) {
      const parsed = normalizePeriodString(m[1], pageYear, false);
      if (parsed) return parsed;
    }
  }

  // Pass 6: Any valid DD/MM/YYYY date on the page
  for (const line of lines) {
    const dateMatch = line.match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]20\d{2}\b/);
    if (dateMatch) {
      const parsed = normalizePeriodString(dateMatch[0], pageYear, false);
      if (parsed) return parsed;
    }
  }

  return undefined;
}

/**
 * Extracts period hint from a PDF filename or batch title (e.g. "Recibos_Novembro_2026.pdf", "Folha_11_2026.pdf")
 */
export function extractPeriodFromFileName(fileName?: string | null): string | undefined {
  if (!fileName) return undefined;
  const spaced = fileName.replace(/[_\-.]+/g, ' ').replace(/\bpdf\b/gi, '').trim();
  return normalizePeriodString(spaced, new Date().getFullYear(), false);
}

/**
 * Formats a stored period string into "Mês de Ano" in Portuguese for messages (e.g. "Novembro de 2026").
 */
export function formatReferenceMonthYearPt(period?: string): string {
  if (!period || !period.trim()) {
    return getCurrentReferenceMonthYearPt();
  }

  const normalized = normalizePeriodString(period, new Date().getFullYear(), true);
  if (normalized) {
    const parts = normalized.split(/\s+/);
    if (parts.length === 2 && /^\d{4}$/.test(parts[1])) {
      return `${parts[0]} de ${parts[1]}`;
    }
    return normalized;
  }

  const trimmed = period.trim();
  if (/^[A-Za-zÀ-ÿ]+\s+de\s+\d{4}$/i.test(trimmed)) {
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }

  return trimmed;
}
