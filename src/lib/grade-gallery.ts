type Photo = { src: string; label: string };
type Gallery = { photos: Photo[]; reference?: string };
const make = (slug: string, labels: string[]): Photo[] =>
  labels.map((label, i) => ({ src: `/img/grades/${slug}-${i + 1}.webp`, label }));

const archive = (slug:string,label:string): Photo => ({src:`/img/archive/${slug}.webp`,label});
const screened: Gallery = {
  photos: [...make('screenings', ['Screened pine bark in an open bag', 'Screened pine bark beside a measuring tape']), archive('screenings-archive-bag','Fine-textured bark material in an open bag · archive reference, exact particle size not verified'), archive('screenings-archive-hands','Fine-textured bark material held in hands · archive reference, exact particle size not verified')],
  reference: 'Reference only: the measured retail sample is 3–7 mm. The additional 2020 archive photos show fine-textured bark material; the exact 3–5 mm and 5–10 mm size split is not documented in those images.'
};
export const galleries: Record<string, Gallery> = {
  'screenings-1': screened,
  'screenings-2': screened,
  fine: { photos: [...make('fine', ['Fine pine bark held in both hands', 'Fine pine bark beside a measuring tape', 'Fine pine bark in an open bag']), archive('fine-archive-hands','Fine pine bark, another view in hands · archive, 1–3 cm'), archive('fine-archive-bag','Fine pine bark viewed from above · archive, 1–3 cm')] },
  medium: {
    photos: [...make('medium', ['Medium pine bark held in both hands', 'Medium pine bark beside a measuring tape', 'Medium pine bark in an open bag']), archive('medium-archive-hands','Medium pine bark, another view in hands · historical 4–6 cm sample'), archive('medium-archive-bag','Medium pine bark in an open bag · historical 4–6 cm sample')],
    reference: 'Reference only: these Forest photos show the retail medium grade (4–6 cm), not the full 3–6 cm export grade.'
  },
  coarse: { photos: [...make('coarse', ['Coarse pine bark held in both hands', 'Coarse pine bark beside a measuring tape', 'Coarse pine bark in an open bag']), archive('coarse-archive-bag','Coarse pine bark viewed from above · historical 7–12 cm sample'), archive('coarse-archive-hands','Coarse pine bark viewed from another angle · historical 7–12 cm sample')] }
};
