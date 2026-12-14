// §11 Merch on /index — everything you change lives here.
//
// Index only: this merch is not in the menu, the sitemap or /llms.txt, and no other page shows it.
//
// IMAGES: put them in public/merch/ (a 4:3 portrait, about 1400 px wide, .jpg). The first image
// is the tile; the rest show in the detail view. An item with no images shows a placeholder.
//
// BUYING: set `buyUrl` to a checkout link (a Shopify, Stripe or Lemon Squeezy payment link) and
// the button opens it with the chosen size. Leave it empty and the button opens an email order
// to the studio with the item, colour and size filled in.
//
// Switch the whole section off with `enabled: false`.

export const MERCH = {
  enabled: true,
  currency: 'EUR',
  note: 'Small runs, printed to order. Ships from Amsterdam in 2–3 weeks. EU and UK.',
  items: [
    {
      id: 'tee-ss',
      name: 'Truth Tee',
      type: 'Short sleeve T-shirt',
      price: 45,
      edition: 'Run of 100',
      colours: ['White'],
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      blurb: 'The eye on the back, the wordmark above it. Truth brought to life, worn.',
      images: [
        {
          src: '/merch/ss-tee-white-back-1400.jpg',
          srcSet: '/merch/ss-tee-white-back-800.jpg 800w, /merch/ss-tee-white-back-1400.jpg 1400w',
          alt: 'White Studio Veritas T-shirt, back: STUDIO VERITAS. wordmark, the halftone eye-triangle and TRUTH BROUGHT TO LIFE',
          label: 'Back',
        },
      ],
      specs: [
        ['Made from', '100% organic cotton, combed and ring-spun'],
        ['Weight', '240 gsm heavyweight jersey'],
        ['Fit', 'Relaxed, dropped shoulder. Take your usual size'],
        ['Print', 'Black screen print, back. Small eye on the chest'],
        ['Made in', 'Portugal'],
        ['Care', 'Wash at 30°, inside out. Do not tumble dry'],
      ],
      buyUrl: '',
    },
    {
      id: 'tee-ls',
      name: 'Truth Long Sleeve',
      type: 'Long sleeve T-shirt',
      price: 55,
      edition: 'Run of 100',
      colours: ['White'],
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      blurb: 'The same eye, the same truth, with the sleeves down. For Amsterdam in October.',
      images: [],
      specs: [
        ['Made from', '100% organic cotton, combed and ring-spun'],
        ['Weight', '240 gsm heavyweight jersey, ribbed cuffs'],
        ['Fit', 'Relaxed, dropped shoulder. Take your usual size'],
        ['Print', 'Black screen print, back. Wordmark down the left sleeve'],
        ['Made in', 'Portugal'],
        ['Care', 'Wash at 30°, inside out. Do not tumble dry'],
      ],
      buyUrl: '',
    },
  ],
}
