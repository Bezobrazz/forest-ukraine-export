export const gradeIds = ['screenings-1','screenings-2','fine','medium','coarse'] as const;
export type GradeId = typeof gradeIds[number];
export type ExportPrices = Record<GradeId, number | null>;
export type PriceSnapshot = { updatedAt: string; prices: ExportPrices };
