type Photo = { src: string; label: string };
type Gallery = { photos: Photo[]; reference?: string };
const make = (slug: string, labels: string[]): Photo[] =>
  labels.map((label, i) => ({ src: `/img/grades/${slug}-${i + 1}.webp`, label }));

const screened: Gallery = {
  photos: make('screenings', ['Screened pine bark in an open bag', 'Screened pine bark beside a measuring tape']),
  reference: 'Reference only: these Forest photos show retail screenings (3–7 mm), not this exact export grade.'
};
export const galleries: Record<string, Gallery> = {
  'screenings-1': screened,
  'screenings-2': screened,
  fine: { photos: make('fine', ['Fine pine bark held in both hands', 'Fine pine bark beside a measuring tape', 'Fine pine bark in an open bag']) },
  medium: {
    photos: make('medium', ['Medium pine bark held in both hands', 'Medium pine bark beside a measuring tape', 'Medium pine bark in an open bag']),
    reference: 'Reference only: these Forest photos show the retail medium grade (4–6 cm), not the full 3–6 cm export grade.'
  },
  coarse: { photos: make('coarse', ['Coarse pine bark held in both hands', 'Coarse pine bark beside a measuring tape', 'Coarse pine bark in an open bag']) }
};
