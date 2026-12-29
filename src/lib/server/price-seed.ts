import type {PriceSnapshot} from '../price-types';
// Verified production ERP export response retrieved on 29 Dec 2026 at 23:01 Kyiv.
// Emergency baseline only; never refresh this timestamp without an actual ERP response.
export const seed:PriceSnapshot = {
  updatedAt:'2026-12-29T21:01:42.000Z',
  prices:{'screenings-1':303,'screenings-2':309,fine:276,medium:309,coarse:309}
};
