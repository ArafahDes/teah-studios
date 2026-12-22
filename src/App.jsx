import { useCallback, useEffect, useMemo, useState } from 'react';
import { claimBespokeSlot, fetchBespokeSlots, hasClaimedThisMonth } from './api/bespokeSlots.js';
import { img } from './data/images.js';

const WHATSAPP_NUMBER = '+2348130987906';
const FEATURED_NAME = 'TEÁH Hobo Crescent Bag';
const FEATURED_PRICES = { S: 'NGN 18,000', M: 'NGN 25,000', L: 'NGN 33,000' };
const NEW_IN_PRICES = { S: 'NGN 20,000', M: 'NGN 28,500', L: 'NGN 35,000' };
const SIZE_LIST = ['S', 'M', 'L'];

const TSUNO_PRINTS = [
  { id: 'nbl', name: 'NBL', src: '' },
  { id: 'fine-shyt', name: 'Fine Shyt', src: '/images/tsuno-prints/fine-shyt.webp' },
  { id: 'akatsuki', name: 'Akatsuki', src: '/images/tsuno-prints/akatsuki.webp' },
  { id: 'high-as-fuck', name: 'High as Fuck', src: '/images/tsuno-prints/high-as-fuck.webp' },
  { id: 'stay-weird', name: 'Stay Weird', src: '/images/tsuno-prints/stay-weird.webp' },
  { id: 'all-good-days', name: 'All Good Days', src: '/images/tsuno-prints/all-good-days.webp' },
  { id: 'chill', name: 'Chill', src: '/images/tsuno-prints/chill.webp' },
  { id: 'idk-idc', name: 'IDK IDC IDGAF', src: '/images/tsuno-prints/idk-idc.webp' },
  { id: 'otaku-club', name: 'Otaku Club', src: '/images/tsuno-prints/otaku-club.webp' },
  { id: 'baka', name: 'Baka', src: '/images/tsuno-prints/baka.webp' },
];

const PALETTE = [
  { name: 'Wine', hex: '#6E1B2F', slot: 'f-wine' },
  { name: 'Black', hex: '#141414', slot: 'f-black' },
  { name: 'Bone', hex: '#EFE7DF', slot: 'f-bone' },
  { name: 'Cognac', hex: '#8A5A34', slot: 'f-cognac' },
];

const EAST_WEST_PALETTE = [
  { name: 'Plum Dusk', hex: '#6B2C3A', image: 'p4-plum-dusk' },
  { name: 'Midnight Noir', hex: '#1A1A1A', image: 'p4-midnight-noir' },
  { name: 'Wild Muse', hex: '#C4A06A', image: 'p4-wild-muse' },
  { name: 'Dusk Rose', hex: '#E4B4B0', image: 'p4-dusk-rose' },
];

function paletteImageKey(productSlot, color) {
  if (color.image) return color.image;
  if (productSlot === 'f' || !productSlot) return color.slot;
  return `${productSlot}-${color.name.toLowerCase()}`;
}

const PRODUCTS = [
  {
    slot: 'p2',
    name: 'TEÁH Custom Hobo',
    desc: 'Roomy and light for daily carry, or structured and clean for the office, built the way you ask for it.',
    hasSizes: true,
  },
  {
    slot: 'p4',
    name: 'TEÁH East West Shoulder Bag',
    desc: 'A low, wide shoulder shape that sits close and keeps the look sharp.',
    price: 'NGN 38,500',
    hasSizes: false,
    backInStock: true,
    palette: EAST_WEST_PALETTE,
    contain: true,
  },
  {
    slot: 'p5',
    name: 'TEÁH Standard Tote',
    desc: 'Simple, strong and open-top. The one you reach for without thinking.',
    hasSizes: true,
  },
];

const NEW_IN = [
  {
    slot: 'roxie',
    name: 'TEÁH Roxie',
    desc: 'A rich red hobo bag designed to add a bold touch to your everyday look. Finished with delicate gold eyelet details and our signature relaxed, slouchy silhouette.',
    color: 'Roxie Red',
  },
  {
    slot: 'soleil',
    name: 'TEÁH Soleil',
    desc: 'A warm mustard hobo bag made for days when you want your everyday carry to make a statement. Finished with gold eyelet details and our signature soft, slouchy silhouette.',
    color: 'Soleil Mustard',
  },
];

const NEW_IN_PALETTE = NEW_IN.map((p) => ({
  name: p.color,
  slot: p.slot,
}));

function waLink(msg) {
  const n = WHATSAPP_NUMBER.replace(/[^0-9]/g, '');
  return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
}

function CoverImage({ src, alt, alignRight = false, contain = false, className }) {
  const imageClass = [contain ? 'img-contain' : alignRight ? 'img-right' : '', className].filter(Boolean).join(' ') || undefined;
  return (
    <div className="cover-wrap" style={{ position: 'absolute', inset: 0 }}>
      <img src={src} alt={alt} className={imageClass} />
    </div>
  );
}

function SizeButtons({ sizeKey, sizes, onPick }) {
  const current = sizes[sizeKey] ?? 'M';
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {SIZE_LIST.map((z) => {
        const on = current === z;
        return (
          <button
            key={z}
            type="button"
            className="btn-size"
            onClick={() => onPick(sizeKey, z)}
            style={{
              cursor: 'pointer',
              width: 46,
              height: 46,
              fontSize: 13,
              letterSpacing: '0.08em',
              background: on ? '#6E1B2F' : '#fff',
              color: on ? '#fff' : '#141414',
              border: `1px solid ${on ? '#6E1B2F' : 'rgba(20,20,20,0.22)'}`,
            }}
          >
            {z}
          </button>
        );
      })}
    </div>
  );
}

function ColorThumbs({ palette, activeIdx, productSlot, onPick, large, alignRight = false, contain = false }) {
  const w = alignRight
    ? 'clamp(72px, 12vw, 96px)'
    : large
      ? 'clamp(40px, 7vw, 58px)'
      : 'clamp(46px, 8vw, 66px)';
  const h = large ? 'clamp(50px, 8.6vw, 72px)' : 'clamp(58px, 10vw, 82px)';

  return (
    <>
      {palette.map((c, i) => {
        const key = paletteImageKey(productSlot, c);
        const active = i === activeIdx;
        return (
          <div
            key={key}
            role="button"
            tabIndex={0}
            title={c.name}
            className="color-thumb"
            onClick={() => onPick(i)}
            onKeyDown={(e) => e.key === 'Enter' && onPick(i)}
            style={{
              width: w,
              height: h,
              border: `1px solid ${active ? '#6E1B2F' : 'rgba(20,20,20,0.14)'}`,
              outline: `1px solid ${active ? '#6E1B2F' : 'transparent'}`,
            }}
          >
            <img src={img(key)} alt={c.name} className={contain ? 'img-contain' : alignRight ? 'img-right' : undefined} />
          </div>
        );
      })}
    </>
  );
}

function ProductCarousel({ palette, activeIdx, productSlot, placeholderPrefix, alignRight = false, contain = false }) {
  return (
    <div className="carousel-track" style={{ transform: `translateX(${-activeIdx * 100}%)` }}>
      {palette.map((c) => {
        const key = paletteImageKey(productSlot, c);
        return (
          <div key={key} className="carousel-slide">
            <CoverImage
              src={img(key)}
              alt={`${placeholderPrefix} - ${c.name}`}
              alignRight={alignRight}
              contain={contain}
            />
          </div>
        );
      })}
    </div>
  );
}

export default function App() {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState({});
  const [sizes, setSizes] = useState({});
  const [cart, setCart] = useState([]);
  const [bespoke, setBespoke] = useState({
    month: '',
    max: 4,
    claimed: 0,
    remaining: 4,
    full: false,
    message: '4 slots left this month',
  });
  const [bespokeBusy, setBespokeBusy] = useState(false);
  const [bespokeError, setBespokeError] = useState('');
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [tsunoPrint, setTsunoPrint] = useState('nbl');
  const [tsunoColor, setTsunoColor] = useState('');
  const [tsunoNote, setTsunoNote] = useState('');

  const idxFor = useCallback((key) => picks[key] ?? index, [picks, index]);
  const pick = useCallback(
    (key, i) => setPicks((s) => ({ ...s, [key]: i })),
    [],
  );
  const sizeOf = useCallback((key) => sizes[key] ?? 'M', [sizes]);
  const setSize = useCallback(
    (key, z) => setSizes((s) => ({ ...s, [key]: z })),
    [],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((s) => (s + 1) % PALETTE.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const postNote = (event) =>
      fetch('/api/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ event }),
        keepalive: true,
      });

    const day = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Lagos',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const visitKey = `teah-visit-${day}`;
    try {
      if (localStorage.getItem(visitKey) !== '1') {
        postNote('visit')
          .then((res) => {
            if (res.ok) localStorage.setItem(visitKey, '1');
          })
          .catch(() => {});
      }
    } catch {
      postNote('visit').catch(() => {});
    }

    const onClick = (event) => {
      const link = event.target.closest?.('a[href*="wa.me"]');
      if (!link) return;
      postNote('whatsapp').catch(() => {});
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchBespokeSlots()
      .then((data) => {
        if (!alive) return;
        setBespoke(data);
        setAlreadyClaimed(hasClaimedThisMonth(data.month));
      })
      .catch(() => {
        if (!alive) return;
        setBespokeError('Slot tracker unavailable right now.');
      });
    return () => {
      alive = false;
    };
  }, []);

  const fIdx = idxFor('featured');
  const activeColor = PALETTE[fIdx];
  const featuredSize = sizeOf('featured');
  const featuredPrice = FEATURED_PRICES[featuredSize] ?? FEATURED_PRICES.M;
  const newInIdx = Math.min(picks['new-in'] ?? 0, NEW_IN.length - 1);
  const newInItem = NEW_IN[newInIdx];
  const newInSize = sizeOf('new-in');
  const newInPrice = NEW_IN_PRICES[newInSize] ?? NEW_IN_PRICES.M;

  const cartMsg = cart.length
    ? `Hi TEÁH Studios! I would like to order:\n${cart
        .map((c, i) =>
          `${i + 1}. ${c.name} - Colour: ${c.color}${c.size ? ` - Size: ${c.size}` : ''}${c.price ? ` - Price: ${c.price}` : ''}`,
        )
        .join('\n')}\n\nPlease send me the payment details.`
    : '';

  const links = useMemo(
    () => ({
      waGeneral: waLink(
        'Hi TEÁH Studios! I would like to place a custom bag order. Please send me the payment details.',
      ),
      waFeatured: waLink(
        `Hi TEÁH Studios! I would like to order the ${FEATURED_NAME} - Colour: ${activeColor.name} - Size: ${featuredSize} - Price: ${featuredPrice}. Please send me the payment details.`,
      ),
      waCart: waLink(cartMsg),
      waSale: waLink(
        'Hi TEÁH Studios! I would like to claim a Bespoke Season slot. Please send me the payment details.',
      ),
    }),
    [activeColor.name, cartMsg, featuredSize, featuredPrice],
  );

  const selectedTsunoPrint = TSUNO_PRINTS.find((print) => print.id === tsunoPrint) ?? TSUNO_PRINTS[0];

  const orderTsuno = () => {
    const lines = [
      'Hi TEÁH Studios! I would like to order the Tsuno Bag.',
      `Print: ${selectedTsunoPrint.name}`,
    ];
    if (tsunoColor.trim()) lines.push(`Preferred colour: ${tsunoColor.trim()}`);
    if (tsunoNote.trim()) lines.push(`Write-up: ${tsunoNote.trim()}`);
    lines.push('Please send me the payment details.');
    window.open(waLink(lines.join('\n')), '_blank', 'noopener,noreferrer');
  };

  const claimSlot = useCallback(async () => {
    if (bespokeBusy || bespoke.full) return;
    if (alreadyClaimed) {
      window.open(links.waSale, '_blank', 'noopener,noreferrer');
      return;
    }
    setBespokeBusy(true);
    setBespokeError('');
    try {
      const data = await claimBespokeSlot();
      setBespoke(data);
      if (data.ok || data.alreadyClaimed) {
        setAlreadyClaimed(true);
        window.open(links.waSale, '_blank', 'noopener,noreferrer');
      }
    } catch {
      setBespokeError('Could not claim a slot. Please try again.');
    } finally {
      setBespokeBusy(false);
    }
  }, [alreadyClaimed, bespokeBusy, bespoke.full, links.waSale]);

  const addFeatured = () =>
    setCart((s) => [
      ...s,
      {
        name: FEATURED_NAME,
        color: activeColor.name,
        size: featuredSize,
        price: featuredPrice,
      },
    ]);

  const addProduct = (p) => {
    const palette = p.palette || PALETTE;
    const pIdx = idxFor(p.slot) % palette.length;
    const pColor = palette[pIdx];
    setCart((s) => [
      ...s,
      {
        name: p.name,
        color: pColor.name,
        size: p.hasSizes ? sizeOf(p.slot) : '',
        price: p.price || '',
      },
    ]);
  };

  const addNewIn = () => {
    const item = NEW_IN[newInIdx] ?? NEW_IN[0];
    setCart((s) => [
      ...s,
      {
        name: item.name,
        color: item.color,
        size: newInSize,
        price: newInPrice,
      },
    ]);
  };

  return (
    <div style={{ fontFamily: "'Jost', sans-serif", color: '#141414', background: '#FBF9F8', overflowX: 'hidden' }}>
      <div className="site-top">
      <a className="popup-bar" href="#popup">
        <strong>The Pop-Up</strong>
        <span>Sat, 19 December 2026</span>
        <span>12 PM – 7 PM</span>
        <span>5 Raymond Njoku, Ikoyi, Lagos</span>
      </a>
      {/* Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px 20px',
          padding: 'clamp(14px, 2.4vw, 20px) clamp(18px, 4vw, 48px)',
          background: 'rgba(251,249,248,0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid rgba(20,20,20,0.08)',
        }}
      >
        <a
          href="#top"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 'clamp(21px, 4.4vw, 30px)',
            letterSpacing: '0.14em',
            color: '#141414',
            fontWeight: 500,
          }}
        >
          <img
            src="/logo.png"
            alt="TS monogram"
            data-logo-mark
            style={{ height: 38, width: 'auto', mixBlendMode: 'multiply' }}
          />
          <span data-logo-text>
            TEÁH<span style={{ color: '#6E1B2F' }}> STUDIOS</span>
          </span>
        </a>
        <nav
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px clamp(14px, 2.6vw, 34px)',
            fontSize: 'clamp(11px, 1.6vw, 13px)',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          <a href="#bags" style={{ color: '#141414' }}>Bags</a>
          <a href="#new-in" style={{ color: '#141414' }}>New In</a>
          <a href="#offer" style={{ color: '#141414' }}>Offer</a>
          <a href="#about" style={{ color: '#141414' }}>About</a>
          <a href="#contact" style={{ color: '#141414' }}>Contact</a>
        </nav>
        <a
          href={links.waGeneral}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-wa-header"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
            background: '#6E1B2F',
            color: '#fff',
            padding: '12px 22px',
            fontSize: 12,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#C9A227',
              display: 'inline-block',
            }}
          />
          Order on WhatsApp
        </a>
      </header>
      </div>

      <section id="popup" className="popup-banner" aria-label="The Pop-Up">
        <div className="popup-frame">
          <div className="popup-seal" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs>
                <path id="popup-seal-path" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
              </defs>
              <circle cx="60" cy="60" r="58" fill="#F6E4EA" />
              <text>
                <textPath href="#popup-seal-path" xlinkHref="#popup-seal-path">SAVE THE DATE · SAT 19 DEC · IKOYI · </textPath>
              </text>
              <circle cx="60" cy="60" r="24" fill="#E7A8B6" />
              <g transform="translate(48 48)" fill="#7B2E3C">
                <circle cx="12" cy="3.2" r="3.1" />
                <circle cx="20.2" cy="9" r="3.1" />
                <circle cx="17" cy="18.2" r="3.1" />
                <circle cx="7" cy="18.2" r="3.1" />
                <circle cx="3.8" cy="9" r="3.1" />
                <circle cx="12" cy="11.5" r="2.6" fill="#F6E4EA" />
              </g>
            </svg>
          </div>
          <svg className="popup-flower popup-flower-corner" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="8" r="6" />
            <circle cx="32" cy="16" r="6" />
            <circle cx="28" cy="30" r="6" />
            <circle cx="12" cy="30" r="6" />
            <circle cx="8" cy="16" r="6" />
            <circle cx="20" cy="20" r="5" />
          </svg>
          <div className="popup-copy">
            <p className="popup-kicker">TEÁH Studios presents</p>
            <h2 className="popup-title">
              The Pop-Up
              <svg className="popup-flower" viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="8" r="6" />
                <circle cx="32" cy="16" r="6" />
                <circle cx="28" cy="30" r="6" />
                <circle cx="12" cy="30" r="6" />
                <circle cx="8" cy="16" r="6" />
                <circle cx="20" cy="20" r="5" />
              </svg>
            </h2>
            <p className="popup-desc">
              A day of bestseller restocks, a limited drop, new colour waves and one-of-a-kind crochet pieces. Plus customised TEÁH snacks, free polaroids with your purchase, and freebies.
            </p>
            <ul className="popup-facts">
              <li>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M8 3.5v3M16 3.5v3M4 10h16" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
                Sat, 19 December 2026
              </li>
              <li>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M12 8v4.5l3 2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
                12 PM – 7 PM
              </li>
              <li>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" fill="none" stroke="currentColor" strokeWidth="1.6"/><circle cx="12" cy="11" r="2" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
                5 Raymond Njoku, Ikoyi, Lagos
              </li>
            </ul>
            <div className="popup-actions">
              <a
                className="popup-btn solid"
                href="https://www.google.com/maps/search/?api=1&query=5%20Raymond%20Njoku%2C%20Ikoyi%2C%20Lagos"
                target="_blank"
                rel="noopener noreferrer"
              >
                Get directions <span aria-hidden="true">→</span>
              </a>
              <a
                className="popup-btn ghost"
                href="https://www.instagram.com/lagospopup/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Follow @LAGOSPOPUP
              </a>
            </div>
          </div>
        </div>
        <div className="popup-ticker" aria-hidden="true">
          <div className="popup-ticker-track">
            {[0, 1].map((copy) => (
              <p key={copy}>
                {['Bestsellers restock', 'Limited drop', 'New colour waves', 'Unique crochet pieces', 'Customised TEÁH snacks', 'Free polaroids', 'Freebies'].map((item) => (
                  <span key={`${copy}-${item}`}>{item} <i>✿</i></span>
                ))}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Hero */}
      <section id="top" className="hero-banner">
        <div className="hero-banner-media">
          <CoverImage src={img('hero')} alt="Model with a burgundy TEÁH hobo bag" className="img-hero" />
        </div>
        <div className="hero-banner-copy">
          <span style={{ fontSize: 12, letterSpacing: '0.34em', textTransform: 'uppercase', color: '#C9909F' }}>
            Custom made in Lagos
          </span>
          <h1
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 'clamp(44px, 7.2vw, 76px)',
              lineHeight: 1,
              fontWeight: 400,
              margin: 0,
              textWrap: 'balance',
            }}
          >
            Bags shaped
            <br />
            around <em style={{ color: '#C9909F', fontStyle: 'italic' }}>you</em>
          </h1>
          <p style={{ maxWidth: 430, margin: 0, fontSize: 17, lineHeight: 1.7, color: 'rgba(255,255,255,0.78)', fontWeight: 300 }}>
            Hobo silhouettes cut, stitched and finished to order. Choose your leather, your lining, your lace. We build it for you and send the payment details straight to your WhatsApp.
          </p>
          <div className="hero-banner-actions">
            <a
              href="#bags"
              className="btn-primary-wine"
              style={{
                background: '#6E1B2F',
                color: '#fff',
                padding: '17px 34px',
                fontSize: 12,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
              }}
            >
              See the collection
            </a>
            <a
              href={links.waGeneral}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-light"
              style={{
                border: '1px solid rgba(255,255,255,0.35)',
                color: '#fff',
                padding: '17px 34px',
                fontSize: 12,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
              }}
            >
              Start a custom order
            </a>
          </div>
        </div>
      </section>

      {/* Bags */}
      <section id="bags" style={{ background: '#FBF9F8', padding: '96px 0' }}>
        <div
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            marginBottom: 'clamp(28px, 4vw, 44px)',
            padding: '0 clamp(20px, 5vw, 56px)',
          }}
        >
          <span style={{ fontSize: 12, letterSpacing: '0.34em', textTransform: 'uppercase', color: '#6E1B2F' }}>
            The collection
          </span>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(34px, 6vw, 54px)', fontWeight: 400, margin: 0 }}>
            Our Bestseller
          </h2>
          <div style={{ width: 54, height: 1, background: '#6E1B2F' }} />
          <h3
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 'clamp(30px, 5.4vw, 46px)',
              fontWeight: 400,
              margin: '14px 0 0',
              lineHeight: 1.08,
            }}
          >
            TEÁH Hobo Crescent Bag
          </h3>
          <p style={{ margin: 0, maxWidth: 560, fontSize: 15.5, lineHeight: 1.7, color: 'rgba(20,20,20,0.66)', fontWeight: 300 }}>
            Offered plain or with a hand-set lace panel, in four house colours.
          </p>
        </div>

        <div className="featured-gallery">
          <div
            className="featured-carousel"
            style={{
              position: 'relative',
              width: '100%',
              height: 'clamp(360px, 58vw, 760px)',
              overflow: 'hidden',
              background: '#F2ECEA',
            }}
          >
            <ProductCarousel palette={PALETTE} activeIdx={fIdx} productSlot="f" placeholderPrefix="Crescent bag" />
            <span
              style={{
                position: 'absolute',
                top: 26,
                left: 26,
                background: '#6E1B2F',
                color: '#fff',
                padding: '9px 15px',
                fontSize: 10.5,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                pointerEvents: 'none',
              }}
            >
              Bestseller
            </span>
            <button
              type="button"
              aria-label="Previous colour"
              className="btn-carousel featured-nav featured-nav-prev"
              onClick={() => pick('featured', (fIdx - 1 + PALETTE.length) % PALETTE.length)}
              style={{
                position: 'absolute',
                left: 26,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 48,
                height: 48,
                borderRadius: '50%',
                cursor: 'pointer',
                background: 'rgba(255,255,255,0.92)',
                border: '1px solid rgba(20,20,20,0.15)',
                color: '#141414',
                fontSize: 17,
              }}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next colour"
              className="btn-carousel featured-nav featured-nav-next"
              onClick={() => pick('featured', (fIdx + 1) % PALETTE.length)}
              style={{
                position: 'absolute',
                right: 26,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 48,
                height: 48,
                borderRadius: '50%',
                cursor: 'pointer',
                background: 'rgba(255,255,255,0.92)',
                border: '1px solid rgba(20,20,20,0.15)',
                color: '#141414',
                fontSize: 17,
              }}
            >
              ›
            </button>
            <div className="featured-swatches featured-swatches-desktop">
              <ColorThumbs palette={PALETTE} activeIdx={fIdx} productSlot={null} onPick={(i) => pick('featured', i)} large />
            </div>
          </div>
          <div className="featured-swatches featured-swatches-mobile">
            <ColorThumbs palette={PALETTE} activeIdx={fIdx} productSlot={null} onPick={(i) => pick('featured', i)} large />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            marginTop: 26,
            padding: '0 clamp(20px, 5vw, 56px)',
          }}
        >
          <span
            style={{
              fontSize: 11,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: 'rgba(20,20,20,0.5)',
            }}
          >
            New prices
          </span>
          <p
            style={{
              margin: 0,
              fontSize: 20,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              fontWeight: 600,
              color: '#6E1B2F',
            }}
          >
            {featuredPrice}
          </p>
          <span style={{ fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.5)' }}>
            Size: {featuredSize}
          </span>
          <SizeButtons sizeKey="featured" sizes={sizes} onPick={setSize} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            flexWrap: 'wrap',
            marginTop: 22,
            padding: '0 clamp(20px, 5vw, 56px)',
          }}
        >
          <button
            type="button"
            className="btn-primary-dark"
            onClick={addFeatured}
            style={{
              cursor: 'pointer',
              background: '#141414',
              color: '#fff',
              border: 'none',
              padding: '16px 32px',
              fontSize: 11.5,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            Add to cart
          </button>
          <a
            href={links.waFeatured}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline-dark"
            style={{
              border: '1px solid rgba(20,20,20,0.25)',
              color: '#141414',
              padding: '16px 32px',
              fontSize: 11.5,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            Order on WhatsApp
          </a>
        </div>

        {/* New In */}
        <div id="new-in" style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 56px)' }}>
          <div style={{ marginTop: 'clamp(56px, 7vw, 84px)' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: '10px 24px',
                paddingBottom: 18,
                borderBottom: '1px solid rgba(20,20,20,0.12)',
                marginBottom: 40,
              }}
            >
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(26px, 4.4vw, 34px)', fontWeight: 400, margin: 0 }}>
                New in
              </h3>
              <span style={{ fontSize: 11.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.5)' }}>
                Just dropped
              </span>
            </div>
            <article
              className="product-card"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))',
                background: '#fff',
                border: '1px solid rgba(20,20,20,0.09)',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  minWidth: 0,
                  minHeight: 0,
                  height: 'clamp(300px, 46vw, 520px)',
                  overflow: 'hidden',
                  background: '#F2ECEA',
                }}
              >
                <ProductCarousel
                  palette={NEW_IN_PALETTE}
                  activeIdx={newInIdx}
                  productSlot={null}
                  placeholderPrefix={newInItem.name}
                />
              </div>
              <div
                style={{
                  minWidth: 0,
                  padding: 'clamp(28px, 4vw, 48px) clamp(22px, 3.4vw, 38px)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 16,
                }}
              >
                <h4
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontSize: 'clamp(26px, 4.4vw, 34px)',
                    fontWeight: 400,
                    margin: 0,
                    lineHeight: 1.12,
                  }}
                >
                  {newInItem.name}
                </h4>
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.7, color: 'rgba(20,20,20,0.62)', fontWeight: 300 }}>
                  {newInItem.desc}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 15,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    fontWeight: 500,
                    color: '#6E1B2F',
                  }}
                >
                  {newInPrice}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
                  <span style={{ fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.5)' }}>
                    Colour: {newInItem.color}
                  </span>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <ColorThumbs
                      palette={NEW_IN_PALETTE}
                      activeIdx={newInIdx}
                      productSlot={null}
                      onPick={(i) => pick('new-in', i)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
                  <span style={{ fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.5)' }}>
                    Size: {newInSize}
                  </span>
                  <SizeButtons sizeKey="new-in" sizes={sizes} onPick={setSize} />
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn-primary-dark"
                    onClick={addNewIn}
                    style={{
                      cursor: 'pointer',
                      background: '#141414',
                      color: '#fff',
                      border: 'none',
                      padding: '15px 26px',
                      fontSize: 11,
                      letterSpacing: '0.18em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Add to cart
                  </button>
                  <a
                    href={waLink(
                      `Hi TEÁH Studios! I would like to order the ${newInItem.name} - Colour: ${newInItem.color} - Size: ${newInSize} - Price: ${newInPrice}. Please send me the payment details.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline-dark"
                    style={{
                      border: '1px solid rgba(20,20,20,0.25)',
                      color: '#141414',
                      padding: '15px 26px',
                      fontSize: 11,
                      letterSpacing: '0.18em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Order on WhatsApp
                  </a>
                </div>
              </div>
            </article>
          </div>
        </div>

        {/* Rest of collection */}
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 56px)' }}>
          <div style={{ marginTop: 'clamp(56px, 7vw, 84px)' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: '10px 24px',
                paddingBottom: 18,
                borderBottom: '1px solid rgba(20,20,20,0.12)',
                marginBottom: 40,
              }}
            >
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(26px, 4.4vw, 34px)', fontWeight: 400, margin: 0 }}>
                The rest of the collection
              </h3>
              <span style={{ fontSize: 11.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.5)' }}>
                Made to order
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
              {PRODUCTS.map((p) => {
                const palette = p.palette || PALETTE;
                const pIdx = idxFor(p.slot) % palette.length;
                const pColor = palette[pIdx];
                const waProduct = waLink(
                  `Hi TEÁH Studios! I would like to order the ${p.name} - Colour: ${pColor.name}${p.hasSizes ? ` - Size: ${sizeOf(p.slot)}` : ''}${p.price ? ` - Price: ${p.price}` : ''}. Please send me the payment details.`,
                );
                return (
                  <article
                    key={p.slot}
                    className="product-card"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))',
                      background: '#fff',
                      border: '1px solid rgba(20,20,20,0.09)',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        minWidth: 0,
                        minHeight: 0,
                        height: 'clamp(300px, 46vw, 520px)',
                        overflow: 'hidden',
                        background: '#F2ECEA',
                      }}
                    >
                      <ProductCarousel
                        palette={palette}
                        activeIdx={pIdx}
                        productSlot={p.slot}
                        placeholderPrefix={p.name}
                        contain={Boolean(p.contain)}
                      />
                      {(p.soldOut || p.backInStock) && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 26,
                            left: 26,
                            zIndex: 2,
                            background: p.backInStock ? '#6E1B2F' : '#141414',
                            color: '#fff',
                            padding: '9px 15px',
                            fontSize: 10.5,
                            letterSpacing: '0.2em',
                            textTransform: 'uppercase',
                            pointerEvents: 'none',
                          }}
                        >
                          {p.backInStock ? 'Back in stock' : 'Sold out'}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        minWidth: 0,
                        padding: 'clamp(28px, 4vw, 48px) clamp(22px, 3.4vw, 38px)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: 16,
                      }}
                    >
                      <h4
                        style={{
                          fontFamily: "'Cormorant Garamond', serif",
                          fontSize: 'clamp(26px, 4.4vw, 34px)',
                          fontWeight: 400,
                          margin: 0,
                          lineHeight: 1.12,
                        }}
                      >
                        {p.name}
                      </h4>
                      {(p.soldOut || p.backInStock) && (
                        <span
                          style={{
                            fontSize: 12,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            fontWeight: 600,
                            color: p.backInStock ? '#6E1B2F' : '#141414',
                          }}
                        >
                          {p.backInStock ? 'Back in stock' : 'Sold out'}
                        </span>
                      )}
                      {p.price && (
                        <p
                          style={{
                            margin: 0,
                            fontSize: 15,
                            letterSpacing: '0.14em',
                            textTransform: 'uppercase',
                            fontWeight: 500,
                            color: '#6E1B2F',
                            opacity: p.soldOut ? 0.55 : 1,
                          }}
                        >
                          {p.price}
                        </p>
                      )}
                      <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.7, color: 'rgba(20,20,20,0.62)', fontWeight: 300 }}>
                        {p.desc}
                      </p>
                      {p.palette && (
                        <p style={{ margin: 0, fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.55)' }}>
                          Colour: {pColor.name}
                        </p>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <ColorThumbs
                            palette={palette}
                            activeIdx={pIdx}
                            productSlot={p.slot}
                            onPick={(i) => pick(p.slot, i)}
                            contain={Boolean(p.contain)}
                          />
                        </div>
                      </div>
                      {p.hasSizes && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
                          <span style={{ fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.5)' }}>
                            Size: {sizeOf(p.slot)}
                          </span>
                          <SizeButtons sizeKey={p.slot} sizes={sizes} onPick={setSize} />
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
                        {p.soldOut ? (
                          <button
                            type="button"
                            disabled
                            style={{
                              cursor: 'not-allowed',
                              background: 'rgba(20,20,20,0.35)',
                              color: '#fff',
                              border: 'none',
                              padding: '15px 26px',
                              fontSize: 11,
                              letterSpacing: '0.18em',
                              textTransform: 'uppercase',
                            }}
                          >
                            Sold out
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn-primary-dark"
                              onClick={() => addProduct(p)}
                              style={{
                                cursor: 'pointer',
                                background: '#141414',
                                color: '#fff',
                                border: 'none',
                                padding: '15px 26px',
                                fontSize: 11,
                                letterSpacing: '0.18em',
                                textTransform: 'uppercase',
                              }}
                            >
                              Add to cart
                            </button>
                            <a
                              href={waProduct}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-outline-dark"
                              style={{
                                border: '1px solid rgba(20,20,20,0.25)',
                                color: '#141414',
                                padding: '15px 26px',
                                fontSize: 11,
                                letterSpacing: '0.18em',
                                textTransform: 'uppercase',
                              }}
                            >
                              Order on WhatsApp
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Cart sidebar */}
      {cart.length > 0 && (
        <aside
          style={{
            position: 'fixed',
            right: 'clamp(12px, 3vw, 24px)',
            bottom: 'clamp(12px, 3vw, 24px)',
            zIndex: 60,
            width: 'min(316px, calc(100vw - 24px))',
            background: '#fff',
            border: '1px solid rgba(20,20,20,0.14)',
            boxShadow: '0 18px 44px rgba(20,20,20,0.18)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              background: '#141414',
              color: '#fff',
            }}
          >
            <span style={{ fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
              Your bag: {cart.length === 1 ? '1 item' : `${cart.length} items`}
            </span>
            <button
              type="button"
              className="btn-clear"
              onClick={() => setCart([])}
              style={{
                cursor: 'pointer',
                background: 'none',
                border: 'none',
                color: 'rgba(255,255,255,0.6)',
                fontSize: 11,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
              }}
            >
              Clear
            </button>
          </div>
          <div style={{ maxHeight: 216, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {cart.map((c, i) => (
              <div
                key={`${c.name}-${i}`}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '13px 18px',
                  borderBottom: '1px solid rgba(20,20,20,0.07)',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 500 }}>{c.name}</span>
                  <span style={{ fontSize: 12, color: 'rgba(20,20,20,0.55)', fontWeight: 300 }}>
                    Colour: {c.color}
                    {c.size ? ` · Size: ${c.size}` : ''}
                    {c.price ? ` · ${c.price}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Remove"
                  className="btn-remove"
                  onClick={() => setCart((s) => s.filter((_, j) => j !== i))}
                  style={{
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none',
                    color: 'rgba(20,20,20,0.4)',
                    fontSize: 15,
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <a
            href={links.waCart}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-wa-cart"
            style={{
              display: 'block',
              textAlign: 'center',
              background: '#6E1B2F',
              color: '#fff',
              padding: 16,
              fontSize: 11.5,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            Order on WhatsApp
          </a>
        </aside>
      )}

      {/* Offer */}
      <section
        id="offer"
        style={{
          background: '#6E1B2F',
          color: '#fff',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
          alignItems: 'center',
          gap: 'clamp(32px, 5vw, 64px)',
          padding: 'clamp(56px, 7vw, 88px) clamp(22px, 5vw, 72px)',
        }}
      >
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 520 }}>
          <span style={{ fontSize: 12, letterSpacing: '0.34em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)' }}>
            Limited run
          </span>
          <h2
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 'clamp(36px, 6vw, 60px)',
              lineHeight: 1.05,
              fontWeight: 400,
              margin: 0,
            }}
          >
            Bespoke Season
            <br />
            Up to 20% off
          </h2>
          <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.7, color: 'rgba(255,255,255,0.78)', fontWeight: 300 }}>
            Book a custom hobo this month and the personalisation (lace panel, monogram, lining colour) comes included. Only 4 slots each month to keep every bag hand-finished.
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: bespoke.full ? '#C9A227' : 'rgba(255,255,255,0.85)',
              fontWeight: 500,
            }}
          >
            {bespoke.full
              ? 'Slots occupied for the month'
              : `${bespoke.remaining} of ${bespoke.max} slots left`}
          </p>
          {bespoke.full ? (
            <button
              type="button"
              disabled
              style={{
                alignSelf: 'flex-start',
                marginTop: 10,
                background: 'rgba(255,255,255,0.2)',
                color: 'rgba(255,255,255,0.75)',
                border: '1px solid rgba(255,255,255,0.25)',
                padding: '16px 34px',
                fontSize: 12,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                cursor: 'not-allowed',
              }}
            >
              Slots occupied for the month
            </button>
          ) : (
            <button
              type="button"
              className="btn-offer"
              onClick={claimSlot}
              disabled={bespokeBusy}
              style={{
                alignSelf: 'flex-start',
                marginTop: 10,
                background: '#fff',
                color: '#6E1B2F',
                border: 'none',
                padding: '16px 34px',
                fontSize: 12,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                cursor: bespokeBusy ? 'wait' : 'pointer',
                opacity: bespokeBusy ? 0.75 : 1,
              }}
            >
              {bespokeBusy
                ? 'Reserving…'
                : alreadyClaimed
                  ? 'Open WhatsApp'
                  : 'Claim your slot'}
            </button>
          )}
          <p style={{ margin: '6px 0 0', fontSize: 12.5, letterSpacing: '0.06em', color: 'rgba(255,255,255,0.5)' }}>
            {bespoke.full
              ? 'All 4 Bespoke Season slots are taken this month. Check back next month.'
              : 'Payment details are sent on WhatsApp once your order is confirmed.'}
          </p>
          {bespokeError && (
            <p style={{ margin: 0, fontSize: 12.5, color: '#F4C7C3' }}>{bespokeError}</p>
          )}
        </div>
        <div
          style={{
            position: 'relative',
            minWidth: 0,
            minHeight: 0,
            width: 'min(100%, 440px)',
            marginInline: 'auto',
            aspectRatio: '9 / 16',
            background: '#8B8684',
          }}
        >
          <CoverImage src={img('offer')} alt="Leather colour and print swatches" />
        </div>
      </section>

      {/* Tsuno */}
      <section className="tsuno-section">
        <div className="tsuno-preview">
          <img src={selectedTsunoPrint.id === 'nbl' ? img('tsuno') : '/images/tsuno-blank.webp'} alt="Black Tsuno bag" />
          {selectedTsunoPrint.id !== 'nbl' && (
            <img
              className="tsuno-print-on-bag"
              src={selectedTsunoPrint.overlay || selectedTsunoPrint.src}
              alt={`${selectedTsunoPrint.name} print on the Tsuno bag`}
            />
          )}
          <p className="tsuno-print-caption">Print: {selectedTsunoPrint.name}</p>
        </div>
        <div className="tsuno-details">
          <span className="tsuno-kicker">Choose your print</span>
          <h3>Tsuno Bags</h3>
          <p className="tsuno-copy">
            Tap a print to see it on the bag. Add your preferred colour or a write-up, then send the order on WhatsApp.
          </p>
          <div className="tsuno-prints" role="list">
            {TSUNO_PRINTS.map((print) => {
              const on = print.id === tsunoPrint;
              return (
                <button
                  key={print.id}
                  type="button"
                  className={on ? 'tsuno-print is-on' : 'tsuno-print'}
                  aria-pressed={on}
                  aria-label={print.name}
                  onClick={() => setTsunoPrint(print.id)}
                >
                  {print.src ? (
                    <img src={print.src} alt="" />
                  ) : (
                    <span className="tsuno-print-nbl">NBL.</span>
                  )}
                  <span>{print.name}</span>
                </button>
              );
            })}
          </div>
          <label className="tsuno-field">
            Preferred colour
            <input
              type="text"
              value={tsunoColor}
              onChange={(event) => setTsunoColor(event.target.value)}
              placeholder="Black, or any colour you want"
              maxLength={80}
            />
          </label>
          <label className="tsuno-field">
            Write-up
            <textarea
              value={tsunoNote}
              onChange={(event) => setTsunoNote(event.target.value)}
              placeholder="Anything you want us to know before we make it"
              rows={3}
              maxLength={400}
            />
          </label>
          <button type="button" className="tsuno-order" onClick={orderTsuno}>
            Order on WhatsApp
          </button>
        </div>
      </section>

      {/* About */}
      <section
        id="about"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
          background: '#F2ECEA',
        }}
      >
        <div
          style={{
            minWidth: 0,
            padding: 'clamp(52px, 6.4vw, 80px) clamp(22px, 5vw, 72px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
            borderRight: '1px solid rgba(20,20,20,0.08)',
          }}
        >
          <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(28px, 4.4vw, 38px)', fontWeight: 400, margin: 0 }}>
            Loved by many
          </h3>
          <div style={{ display: 'flex', gap: 4, color: '#6E1B2F', fontSize: 15, letterSpacing: '0.2em' }}>
            ★★★★★
          </div>
          <p
            style={{
              margin: 0,
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 22,
              lineHeight: 1.55,
              fontStyle: 'italic',
              color: '#2A2A2A',
            }}
          >
            “I sent a photo of what I wanted and got back something better. The stitching is clean, the leather is soft, and it carries everything.”
          </p>
          <span style={{ fontSize: 12, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(20,20,20,0.55)' }}>
            Adaeze O., Lagos
          </span>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.75, color: 'rgba(20,20,20,0.66)', fontWeight: 300 }}>
            TEÁH Studios is a small business on Lagos Island making custom hobo bags. Every piece is cut by hand, one at a time, for the person who asked for it.
          </p>
        </div>
        <div
          style={{
            minWidth: 0,
            padding: 'clamp(52px, 6.4vw, 80px) clamp(22px, 5vw, 72px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 22,
            background: '#fff',
          }}
        >
          <h3
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 'clamp(30px, 4.8vw, 40px)',
              fontWeight: 400,
              margin: 0,
              lineHeight: 1.12,
            }}
          >
            Ready to carry something made for you?
          </h3>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.75, color: 'rgba(20,20,20,0.66)', fontWeight: 300, maxWidth: 480 }}>
            Tell us the style, the colour and when you need it. We confirm the price, send payment details on WhatsApp, and start cutting.
          </p>
          <a
            href={links.waGeneral}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary-dark"
            style={{
              alignSelf: 'flex-start',
              background: '#141414',
              color: '#fff',
              padding: '17px 36px',
              fontSize: 12,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            Message us now
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer
        id="contact"
        style={{
          background: '#141414',
          color: '#fff',
          padding: 'clamp(52px, 6.4vw, 72px) clamp(22px, 5vw, 72px) 0',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
            gap: 'clamp(30px, 4vw, 56px)',
            paddingBottom: 'clamp(38px, 5vw, 56px)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: 30,
                letterSpacing: '0.14em',
              }}
            >
              <img
                src="/logo.png"
                alt="TS monogram"
                style={{ height: 44, width: 'auto', filter: 'invert(1)', mixBlendMode: 'screen' }}
              />
              TEÁH STUDIOS
            </span>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.9, color: 'rgba(255,255,255,0.66)', fontWeight: 300 }}>
              Lagos Island, Nigeria
              <br />
              Email:{' '}
              <a href="mailto:teahstudios11@gmail.com" style={{ color: 'rgba(255,255,255,0.85)' }}>
                teahstudios11@gmail.com
              </a>
              <br />
              WhatsApp: {WHATSAPP_NUMBER}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#C9909F' }}>
              Quick links
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 14, fontWeight: 300 }}>
              <a href="#bags" style={{ color: 'rgba(255,255,255,0.72)' }}>Bags</a>
              <a href="#new-in" style={{ color: 'rgba(255,255,255,0.72)' }}>New In</a>
              <a href="#offer" style={{ color: 'rgba(255,255,255,0.72)' }}>Offer</a>
              <a href="#about" style={{ color: 'rgba(255,255,255,0.72)' }}>About</a>
              <a href={links.waGeneral} target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.72)' }}>
                Custom orders
              </a>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#C9909F' }}>
              Follow us
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 14, fontWeight: 300 }}>
              <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.72)' }}>
                Instagram: TEÁH Studios
              </a>
              <a href="https://www.tiktok.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.72)' }}>
                TikTok: TEÁH Studios
              </a>
            </div>
          </div>
        </div>
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.14)',
            padding: '22px 0 26px',
            textAlign: 'center',
            fontSize: 12,
            letterSpacing: '0.12em',
            color: 'rgba(255,255,255,0.45)',
          }}
        >
          © 2026 TEÁH Studios. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
