export type DelayRiskInput = {
  po_date: string;
  planned_fabric_inhouse: string;
  quantity: string;
  smv: string;
  planned_workers: string;
  target_efficiency: string;
  planned_sewing_days: string;
  planned_lead_time_days: string;
  prior_line_dhu: string;
  prior_line_absent_pct: string;
  is_style_change: string;
  buyer_type: string;
  style_type: string;
  factory_zone: string;
  line_id: string;
};

export type ValidatedDelayRiskPayload = {
  po_date: string;
  planned_fabric_inhouse: string;
  quantity: number;
  smv: number;
  planned_workers: number;
  target_efficiency: number;
  planned_sewing_days: number;
  planned_lead_time_days: number;
  prior_line_dhu: number;
  prior_line_absent_pct: number;
  is_style_change: 0 | 1;
  buyer_type: string;
  style_type: string;
  factory_zone: string;
  line_id: string | null;
};

export type DelayRiskPredictionResponse = {
  late_probability: number;
  late_percent: number;
  risk_label: string;
  flagged_for_review: boolean;
  review_threshold: number;
  review_threshold_note: string;
  model_version: string;
  factory_id_mode: string;
  derived_features: {
    planned_fabric_lead_days: number;
    po_month: number;
    po_week: number;
  };
  normalized_inputs: {
    buyer_type: string;
    style_type: string;
    factory_zone: string;
    line_id: string;
    factory_id: string;
  };
  disclaimer: string;
};

export type DerivedDatePreview = {
  planned_fabric_lead_days: number;
  po_month: number;
  po_week: number;
};

export const EMPTY_DELAY_RISK_FORM: DelayRiskInput = {
  po_date: '',
  planned_fabric_inhouse: '',
  quantity: '',
  smv: '',
  planned_workers: '',
  target_efficiency: '',
  planned_sewing_days: '',
  planned_lead_time_days: '',
  prior_line_dhu: '',
  prior_line_absent_pct: '',
  is_style_change: '0',
  buyer_type: '',
  style_type: '',
  factory_zone: '',
  line_id: '',
};

/**
 * Sample values copied from the illustrative planning example in the training notebook
 * (minus factory_id, because public requests always treat factory_id as Unknown).
 */
export const SAMPLE_DELAY_RISK_FORM: DelayRiskInput = {
  po_date: '2025-07-15',
  planned_fabric_inhouse: '2025-08-01',
  quantity: '8500',
  smv: '12.5',
  planned_workers: '45',
  target_efficiency: '0.80',
  planned_sewing_days: '12',
  planned_lead_time_days: '42',
  prior_line_dhu: '3.5',
  prior_line_absent_pct: '8.0',
  is_style_change: '0',
  buyer_type: 'Export',
  style_type: 'T-shirt',
  factory_zone: 'EPZ',
  line_id: '',
};

export const BUYER_TYPE_SUGGESTIONS = ['Export', 'Local'] as const;
export const STYLE_TYPE_SUGGESTIONS = ['T-shirt', 'Polo', 'Shirt', 'Trouser', 'Jacket', 'Dress'] as const;
export const FACTORY_ZONE_SUGGESTIONS = ['EPZ', 'Non-EPZ'] as const;

export const ALLOWED_INPUT_KEYS = [
  'po_date',
  'planned_fabric_inhouse',
  'quantity',
  'smv',
  'planned_workers',
  'target_efficiency',
  'planned_sewing_days',
  'planned_lead_time_days',
  'prior_line_dhu',
  'prior_line_absent_pct',
  'is_style_change',
  'buyer_type',
  'style_type',
  'factory_zone',
  'line_id',
] as const;

const ALLOWED_INPUT_KEY_SET = new Set<string>(ALLOWED_INPUT_KEYS);

export const FORBIDDEN_LEAKAGE_KEYS = new Set<string>([
  'actual_ship_date',
  'actual_shipment_date',
  'actual_sewing_date',
  'actual_sewing_start',
  'actual_sewing_end',
  'actual_efficiency',
  'actual_workers',
  'actual_fabric_inhouse',
  'delay_days',
  'delay_cause',
  'delay_reason',
  'final_quantity',
  'shipped_quantity',
  'late_flag',
  'is_late',
  'outcome',
]);

const TEXT_PATTERN = /^[A-Za-z0-9 /&(),.'-]+$/;
const INTEGER_PATTERN = /^\d{1,6}$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

export function parsePlanningDate(raw: string): Date | null {
  const text = raw.trim();
  let year: number;
  let month: number;
  let day: number;

  const iso = ISO_DATE_PATTERN.exec(text);
  const dmy = DMY_DATE_PATTERN.exec(text);
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else {
    return null;
  }

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getIsoWeek(date: Date): number {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

export function computeDerivedDatePreview(poDateRaw: string, fabricDateRaw: string): DerivedDatePreview | null {
  const poDate = parsePlanningDate(poDateRaw);
  const fabricDate = parsePlanningDate(fabricDateRaw);
  if (!poDate || !fabricDate) return null;
  const leadDays = Math.round((fabricDate.getTime() - poDate.getTime()) / 86_400_000);
  return {
    planned_fabric_lead_days: leadDays,
    po_month: poDate.getUTCMonth() + 1,
    po_week: getIsoWeek(poDate),
  };
}

function parseNumberField(
  raw: unknown,
  label: string,
  min: number,
  max: number,
  customHint?: string
): { value?: number; error?: string } {
  if (typeof raw === 'boolean' || raw === null || raw === undefined || String(raw).trim() === '') {
    return { error: `${label} is required.` };
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    return { error: `Enter a valid number for ${label}.` };
  }
  if (num < min || num > max) {
    return { error: customHint ?? `${label} must be between ${min} and ${max}.` };
  }
  return { value: num };
}

function parseCategoryField(raw: unknown, label: string): { value?: string; error?: string } {
  if (typeof raw !== 'string') return { error: `${label} is required.` };
  const cleaned = raw.trim();
  if (!cleaned) return { error: `${label} is required.` };
  if (cleaned.length > 50) return { error: `${label} must be 50 characters or fewer.` };
  if (!TEXT_PATTERN.test(cleaned)) {
    return { error: `Use letters, numbers, spaces, or basic punctuation for ${label}.` };
  }
  return { value: cleaned };
}

export function validateDelayRiskInput(raw: unknown): {
  payload?: ValidatedDelayRiskPayload;
  errors: Record<string, string>;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { errors: { form: 'Request body must be a JSON object.' } };
  }

  const record = raw as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const normalized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(record)) {
    const cleanKey = key.trim().toLowerCase();
    if (FORBIDDEN_LEAKAGE_KEYS.has(cleanKey) || cleanKey.startsWith('actual_')) {
      errors.form = `Post-planning or outcome fields are not allowed (${cleanKey}).`;
      return { errors };
    }
    if (cleanKey === 'factory_id') {
      errors.form = 'Do not include factory_id. Public requests treat every factory as Unknown.';
      return { errors };
    }
    if (!ALLOWED_INPUT_KEY_SET.has(cleanKey)) {
      errors.form = `Unexpected field: ${cleanKey}.`;
      return { errors };
    }
    normalized[cleanKey] = value;
  }

  const poDateStr = typeof normalized.po_date === 'string' ? normalized.po_date.trim() : '';
  const fabricDateStr =
    typeof normalized.planned_fabric_inhouse === 'string'
      ? normalized.planned_fabric_inhouse.trim()
      : '';
  const poDate = poDateStr ? parsePlanningDate(poDateStr) : null;
  const fabricDate = fabricDateStr ? parsePlanningDate(fabricDateStr) : null;

  if (!poDateStr) {
    errors.po_date = 'PO date is required.';
  } else if (!poDate) {
    errors.po_date = 'Enter a valid date (YYYY-MM-DD or DD/MM/YYYY) between 2000 and 2100.';
  }

  if (!fabricDateStr) {
    errors.planned_fabric_inhouse = 'Planned fabric in-house date is required.';
  } else if (!fabricDate) {
    errors.planned_fabric_inhouse = 'Enter a valid date (YYYY-MM-DD or DD/MM/YYYY) between 2000 and 2100.';
  }

  if (poDate && fabricDate) {
    const leadDays = Math.round((fabricDate.getTime() - poDate.getTime()) / 86_400_000);
    if (leadDays < -365 || leadDays > 730) {
      errors.planned_fabric_inhouse =
        'Planned fabric in-house date must be within -365 to 730 days of the PO date.';
    }
  }

  const quantity = parseNumberField(normalized.quantity, 'Order quantity', 1, 10_000_000);
  const smv = parseNumberField(normalized.smv, 'SMV', 0.1, 500);
  const plannedWorkers = parseNumberField(normalized.planned_workers, 'Planned workers', 1, 10_000);
  const targetEfficiency = parseNumberField(
    normalized.target_efficiency,
    'Target efficiency',
    0,
    1,
    'Enter target efficiency as a decimal between 0 and 1 (for example 0.80 for 80%).'
  );
  const plannedSewingDays = parseNumberField(normalized.planned_sewing_days, 'Planned sewing days', 0.5, 365);
  const plannedLeadTimeDays = parseNumberField(normalized.planned_lead_time_days, 'Planned lead time', 1, 730);
  const priorLineDhu = parseNumberField(normalized.prior_line_dhu, 'Prior line DHU', 0, 100);
  const priorLineAbsentPct = parseNumberField(
    normalized.prior_line_absent_pct,
    'Prior line absenteeism',
    0,
    100,
    'Enter prior line absenteeism on a 0 to 100 percentage scale (for example 8.0 for 8%).'
  );

  if (quantity.error) errors.quantity = quantity.error;
  if (smv.error) errors.smv = smv.error;
  if (plannedWorkers.error) errors.planned_workers = plannedWorkers.error;
  if (targetEfficiency.error) errors.target_efficiency = targetEfficiency.error;
  if (plannedSewingDays.error) errors.planned_sewing_days = plannedSewingDays.error;
  if (plannedLeadTimeDays.error) errors.planned_lead_time_days = plannedLeadTimeDays.error;
  if (priorLineDhu.error) errors.prior_line_dhu = priorLineDhu.error;
  if (priorLineAbsentPct.error) errors.prior_line_absent_pct = priorLineAbsentPct.error;

  let isStyleChange: 0 | 1 | undefined;
  const rawChange = normalized.is_style_change;
  if (rawChange === 0 || rawChange === '0' || rawChange === false) {
    isStyleChange = 0;
  } else if (rawChange === 1 || rawChange === '1' || rawChange === true) {
    isStyleChange = 1;
  } else {
    errors.is_style_change = 'Choose whether this order involves a style change (0 or 1).';
  }

  const buyerType = parseCategoryField(normalized.buyer_type, 'Buyer type');
  const styleType = parseCategoryField(normalized.style_type, 'Style type');
  const factoryZone = parseCategoryField(normalized.factory_zone, 'Factory zone');
  if (buyerType.error) errors.buyer_type = buyerType.error;
  if (styleType.error) errors.style_type = styleType.error;
  if (factoryZone.error) errors.factory_zone = factoryZone.error;

  let lineId: string | null = null;
  const rawLine = normalized.line_id;
  if (rawLine === undefined || rawLine === null) {
    lineId = null;
  } else if (typeof rawLine === 'boolean') {
    errors.line_id = 'Leave Line ID blank, enter "Unknown", or use a whole number.';
  } else if (typeof rawLine === 'number') {
    if (Number.isInteger(rawLine) && rawLine >= 0 && rawLine <= 999_999) {
      lineId = String(rawLine);
    } else {
      errors.line_id = 'Line ID must be a whole number between 0 and 999999.';
    }
  } else if (typeof rawLine === 'string') {
    const cleaned = rawLine.trim();
    if (cleaned === '' || cleaned.toLowerCase() === 'unknown') {
      lineId = null;
    } else if (INTEGER_PATTERN.test(cleaned)) {
      lineId = String(Number(cleaned));
    } else {
      errors.line_id = 'Leave Line ID blank, enter "Unknown", or use a whole number (0–999999).';
    }
  } else {
    errors.line_id = 'Leave Line ID blank, enter "Unknown", or use a whole number.';
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    errors: {},
    payload: {
      po_date: poDateStr,
      planned_fabric_inhouse: fabricDateStr,
      quantity: quantity.value!,
      smv: smv.value!,
      planned_workers: plannedWorkers.value!,
      target_efficiency: targetEfficiency.value!,
      planned_sewing_days: plannedSewingDays.value!,
      planned_lead_time_days: plannedLeadTimeDays.value!,
      prior_line_dhu: priorLineDhu.value!,
      prior_line_absent_pct: priorLineAbsentPct.value!,
      is_style_change: isStyleChange!,
      buyer_type: buyerType.value!,
      style_type: styleType.value!,
      factory_zone: factoryZone.value!,
      line_id: lineId,
    },
  };
}

export function buildReviewPrompts(
  payload: ValidatedDelayRiskPayload,
  result: DelayRiskPredictionResponse
): string[] {
  const prompts: string[] = [
    'Confirm fabric and trim readiness dates with suppliers, including lab-dip or mill-booking milestones.',
    'Verify that buyer tech packs, size specs, and pre-production sample approvals are on track before cutting.',
    'Review whether planned line staffing, target efficiency, and working days leave practical buffer for disruption.',
  ];

  if (payload.is_style_change === 1) {
    prompts.push('Because a style change is planned, consider checking changeover preparation and early-day output assumptions.');
  }
  if (result.derived_features.planned_fabric_lead_days < 0) {
    prompts.push('The planned fabric in-house date is earlier than the PO date—confirm that greige or finished stock is already reserved.');
  } else if (result.derived_features.planned_fabric_lead_days >= payload.planned_lead_time_days) {
    prompts.push('Planned fabric lead time meets or exceeds the total order lead time—double-check the entered dates.');
  }
  if (payload.prior_line_dhu >= 5) {
    prompts.push('Recent line DHU is relatively elevated—confirm whether inline quality checks and rework time are factored into the schedule.');
  }
  if (payload.prior_line_absent_pct >= 10) {
    prompts.push('Prior line absenteeism is above 10%—verify whether backup operators are planned if absences repeat.');
  }
  return prompts;
}
