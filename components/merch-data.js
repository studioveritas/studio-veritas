// §11 Merch on /index — everything you change lives here.
//
// Index only: this merch is not in the menu, the sitemap or /llms.txt, and no other page shows it.
//
// IMAGES: put them in public/merch/ (about 1400 px wide, .jpg). The first image is the one the tile
// shows; rolling over the tile shows the next ones (front, back, detail) in order. The detail view
// shows them all. An item with no images shows a placeholder.
// `fit: 'contain'` shows a whole image (e.g. a wide shot) instead of filling the frame.
//
// PRE-ORDERS: for now the button opens an email to the studio (item, colour, size filled in) and
// the studio replies with payment details. Later, set `buyUrl` per item to a Shopify checkout link
// and the button opens that instead, with the chosen size.
//
// CLOSING DATE: `preorders.closes`. After it passes, the section says pre-orders are closed and the
// button becomes "Email the studio".
//
// PRE-ORDER COUNT: update `preorders.count` by hand as orders come in, or without touching code:
// in Vercel, Settings → Environment Variables, set MERCH_PREORDERS to the number and redeploy.
// The count stays hidden until it reaches `preorders.showFrom`, so the page never says "0".
//
// FREE STICKERS: every item with `kind: 'garment'` gets the sticker set free (`gift`).
//
// Switch the whole section off with `enabled: false`.

const img = (name, alt, label, opts = {}) => ({
  src: `/merch/${name}-1400.jpg`,
  srcSet: opts.wide ? `/merch/${name}-800.jpg 1600w, /merch/${name}-1400.jpg 2000w` : `/merch/${name}-800.jpg 800w, /merch/${name}-1400.jpg 1400w`,
  alt,
  label,
  ...(opts.fit ? { fit: opts.fit } : {}),
})

const SIZES = ['S', 'M', 'L', 'XL']

const TEE_SPECS = [
  ['Fit', 'Oversized'],
  ['Fabric', 'Heavy weight, 6.5 oz, 22-singles, 100% combed cotton'],
  ['Construction', 'Neck ribbing, oversized fit with dropped shoulders, shoulder to shoulder tape, double needle hems, preshrunk to minimise shrinkage'],
]

export const MERCH = {
  enabled: true,
  currency: 'EUR',
  // the line at the top of the section and in every detail view
  availability: 'Available from spring 2027. Pre-order now.',
  note: 'Pre-orders ship from Amsterdam in spring 2027. EU and UK.',
  preorders: {
    closes: '2027-01-31T23:59:59+01:00', // end of 31 January 2027, Amsterdam time
    closesLabel: '31 January 2027',
    count: 0,
    showFrom: 10,
  },
  gift: {
    short: 'Free sticker set',
    long: 'Free Truth Stickers set with every garment pre-order. A thank-you to early buyers.',
  },
  items: [
    {
      id: 'tee-white',
      name: 'Truth Tee',
      type: 'T-shirt, white',
      price: 35,
      colours: ['White'],
      sizes: SIZES,
      kind: 'garment',
      blurb: 'The eye on the back, the wordmark on the chest. Truth brought to life, worn.',
      images: [
        img('tee-white-back', 'White Studio Veritas T-shirt, back: the eye-triangle and TRUTH BROUGHT TO LIFE in black', 'Back'),
        img('tee-white-front', 'White Studio Veritas T-shirt, front: STUDIO VERITAS. wordmark on the chest', 'Front'),
      ],
      specs: TEE_SPECS,
      buyUrl: '',
    },
    {
      id: 'tee-halftone',
      name: 'Halftone Tee',
      type: 'T-shirt, white',
      price: 35,
      colours: ['White'],
      sizes: SIZES,
      kind: 'garment',
      blurb: 'The original: the eye in halftone dots, the wordmark above it. Truth, up close.',
      images: [
        img('tee-halftone-white-back', 'White Studio Veritas T-shirt, back: STUDIO VERITAS. wordmark, the halftone eye-triangle and TRUTH BROUGHT TO LIFE', 'Back'),
      ],
      specs: TEE_SPECS,
      buyUrl: '',
    },
    {
      id: 'tee-black',
      name: 'Truth Tee',
      type: 'T-shirt, black',
      price: 35,
      colours: ['Black'],
      sizes: SIZES,
      kind: 'garment',
      blurb: 'The same eye, in white on black. For the ones who see it first.',
      images: [
        img('tee-black-back', 'Black Studio Veritas T-shirt, back: the eye-triangle and TRUTH BROUGHT TO LIFE in white', 'Back'),
        img('tee-black-front', 'Black Studio Veritas T-shirt, front: STUDIO VERITAS. wordmark on the chest', 'Front'),
      ],
      specs: TEE_SPECS,
      buyUrl: '',
    },
    {
      id: 'tee-ls',
      name: 'Truth Long Sleeve',
      type: 'Long sleeve T-shirt, black',
      price: 45,
      colours: ['Black'],
      sizes: SIZES,
      kind: 'garment',
      blurb: 'The halftone eye in white on black, with the sleeves down. For Amsterdam in October.',
      images: [
        img('longsleeve-black-back', 'Black Studio Veritas long sleeve T-shirt, back: the halftone eye-triangle and TRUTH BROUGHT TO LIFE in white', 'Back'),
      ],
      specs: [
        ['Fit', 'Relaxed'],
        ['Fabric', 'Heavy weight, 7.1 oz, 16-singles, 100% carded cotton'],
        ['Construction', 'Dropped shoulders, side neck ribbing with twin stitching, cuffed sleeves, side seamed, shoulder to shoulder tape, double needle hems, garment dyed, preshrunk to minimise shrinkage'],
      ],
      buyUrl: '',
    },
    {
      id: 'hoodie-black',
      name: 'Truth Hoodie',
      type: 'Hoodie, black',
      price: 60,
      colours: ['Black'],
      sizes: SIZES,
      kind: 'garment',
      blurb: 'The eye across the back, the line embroidered on the chest. Hood up, eyes open.',
      images: [
        img('hoodie-black-back', 'Black Studio Veritas hoodie, back: large white eye-triangle', 'Back'),
        img('hoodie-black-front', 'Black Studio Veritas hoodie, front: TRUTH BROUGHT TO LIFE on the chest', 'Front'),
        img('hoodie-black-detail', 'Close-up of the white TRUTH BROUGHT TO LIFE embroidery on the black hoodie', 'Detail'),
      ],
      specs: [
        ['Fit', 'Relaxed'],
        ['Fabric', 'Mid weight, 9.4 oz, 80% cotton 20% recycled polyester CVC fleece. Cotton facing on fleece'],
        ['Construction', 'Pre-shrunk to minimise shrinkage, pullover hood, drop shoulder, kangaroo pocket, self-fabric lined hood, no drawcord, sleeve cuff ribbing'],
      ],
      buyUrl: '',
    },
    {
      id: 'stickers',
      name: 'Truth Stickers',
      type: 'Sticker set',
      price: 15,
      colours: [],
      sizes: [],
      kind: 'accessory',
      blurb: 'The eye and the wordmark, in mirror foil and acid yellow. Put the truth on everything.',
      images: [
        img('stickers-portrait', 'Studio Veritas stickers on black: mirror-foil and yellow eye-triangles and STUDIO VERITAS. wordmarks', 'The set'),
        img('stickers-landscape', 'The Studio Veritas sticker set spread out on a black surface', 'Spread', { wide: true, fit: 'contain' }),
      ],
      specs: [
        ['Finish', 'Mirrored foil sticker, die cut'],
        ['Set', 'Mixed set of 10'],
      ],
      buyUrl: '',
    },
  ],
}
