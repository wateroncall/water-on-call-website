import {localAreas, localAreaLinks} from './local-delivery.js';
const ORIGIN = 'https://www.wateroncall.ca';

export const searchPages = {
  '/': ['Bulk Water Delivery online | Water OnCall', 'Book cistern, pool and hot tub water delivery online. Check coverage and request your delivery from approved local water haulers.'],
  '/cisterns': ['Cistern Water Delivery online | Water OnCall', 'Plan cistern water delivery online with approved local haulers. Check coverage, understand delivery amounts and request your delivery online.'],
  '/pools': ['Pool Water Delivery online | Water OnCall', 'Plan a pool fill or top-up online. Estimate imperial gallons, understand multiple loads and check your address before booking.'],
  '/service-area': ['Water Delivery Coverage | Water OnCall', 'Check your address for cistern and pool water delivery. Availability and pricing depend on your address and approved hauler coverage.'],
  '/faq': ['Bulk Water Delivery Questions | Water OnCall', 'Answers about cistern and pool delivery, imperial gallons, preferred haulers, pricing and booking water through Water OnCall.'],
  '/haulers': ['Join the Water Hauler Network | Water OnCall', 'Apply to join the Water OnCall bulk water hauler network. Set your coverage and pricing, accept requests and manage delivery work online.'],
  '/check-availability': ['Check Water Delivery Coverage & Pricing | Water OnCall', 'Check your delivery address for preliminary bulk water coverage and pricing. Checking does not place an order or take a payment.'],
  ...Object.fromEntries(Object.entries(localAreas).map(([path, area]) => [path, ['Bulk Water Delivery in '+area.name+', Ontario | Water OnCall', 'Plan cistern, pool and hot tub water delivery in '+area.name+'. Check address-based availability, preliminary pricing and local delivery access tips.']])),
  '/join': ['Water OnCall Service Updates', 'Water OnCall is live. Get service updates for your area. Join the free service updates list for cistern, pool and hot tub water delivery.']
};

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));

export function searchRoute(path) {
  if (path === '/robots.txt') return new Response('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /_funnel/\nSitemap: '+ORIGIN+'/sitemap.xml\n', {headers:{'content-type':'text/plain; charset=utf-8', 'cache-control':'public, max-age=3600'}});
  if (path === '/sitemap.xml') {
    const urls = Object.keys(searchPages).map(route => '<url><loc>'+ORIGIN+route+'</loc></url>').join('');
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls+'</urlset>', {headers:{'content-type':'application/xml; charset=utf-8', 'cache-control':'public, max-age=3600'}});
  }
  return null;
}

export function enhanceSearchMarkup(html, path) {
  const page = searchPages[path];
  if (!page) return path.startsWith('/demo/') ? html.replace('</head>', '<meta name="robots" content="noindex, follow"></head>') : html;
  const [title, description] = page;
  html = html.replace(/<title>[^<]*<\/title>/, '<title>'+escapeHtml(title)+'</title>');
  html = html.replace(/<meta name="description" content="[^"]*">/, '');
  const schema = {'@context':'https://schema.org', '@type':'Organization', name:'Water OnCall', url:ORIGIN, email:'info@wateroncall.ca', description:'A booking platform connecting customers with approved bulk water haulers. Online ordering is available, subject to local hauler coverage.'};
  const metadata = '<meta name="description" content="'+escapeHtml(description)+'">'
    +'<link rel="canonical" href="'+ORIGIN+path+'">'
    +'<meta property="og:type" content="website"><meta property="og:site_name" content="Water OnCall">'
    +'<meta property="og:title" content="'+escapeHtml(title)+'"><meta property="og:description" content="'+escapeHtml(description)+'">'
    +'<meta property="og:url" content="'+ORIGIN+path+'">'
    +'<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g, '\\u003c')+'</script>';
  return html.replace('</head>', metadata+'</head>');
}

// Only campaign labels from our prepared links are accepted. Never send form
// values, addresses, arbitrary URL parameters or search queries to Analytics.
export function analyticsConfig(location, referrer = '') {
  const result = {page_location:location.origin+location.pathname, page_referrer:referrer ? referrer.split(/[?#]/)[0] : '', allow_google_signals:false, allow_ad_personalization_signals:false};
  const campaigns = {
    utm_source:['google','partner','station','facebook','instagram','wateroncall'],
    utm_medium:['cpc','referral','offline','social','email'],
    utm_campaign:['water_delivery','cistern_delivery','customer_reactivation','customer_rewards','ptlevel','hauler_recruitment'],
    utm_content:['cistern_ad','bulk_water_ad','partner_card','station_card','customer_referral','social_post','reactivation_email','rewards_post','ptlevel_post','hauler_tools']
  };
  const params = new URLSearchParams(location.search || '');
  const names = {utm_source:'campaign_source',utm_medium:'campaign_medium',utm_campaign:'campaign_name',utm_content:'campaign_content'};
  for (const [parameter, allowed] of Object.entries(campaigns)) {
    const value = params.get(parameter);
    if (allowed.includes(value)) result[names[parameter]] = value;
  }
  return result;
}

export const googleAnalyticsTag = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-V0DES2LJNP"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-V0DES2LJNP', (${analyticsConfig.toString()})(window.location, document.referrer));
document.addEventListener('click', function(event) {
 const link = event.target.closest && event.target.closest('a[data-lead-cta]');
 if (!link) return;
 const destination = link.getAttribute('data-lead-cta');
 if (['coverage','launch_list','cisterns','service_area','order','login','continue_order'].includes(destination)) gtag('event', 'lead_cta_click', {destination:destination});
});
</script>`;

export function serviceAreaContent() {
  return `<main class="wrap content"><span class="pill">Now accepting orders</span><h1>Water delivery coverage starts with your address.</h1><p>Water OnCall connects customers with approved bulk water haulers for cistern deliveries, pool fills and hot tub top-ups.</p><div class="actions lead-actions"><a class="btn" href="https://app.wateroncall.ca/customer/orders/create">Order Water</a><a class="btn alt" data-lead-cta="coverage" href="/check-availability">Check coverage &amp; pricing</a></div><section class="card lead-section"><h2>Coverage in your area</h2><p>Enter your delivery address to check available water haulers in your area.</p><p>Coverage is based on the driving distance from an approved filling station, the hauler's service area, truck capacity and the type of delivery. A community name alone does not confirm service at a property.</p><a href="/check-availability" data-lead-cta="coverage">Check your delivery address</a></section><section class="grid lead-section"><article class="card"><h2>Cistern water</h2><p>Prepare the amount you need in imperial gallons, the distance from the truck to your fill point and any access instructions.</p><a href="/cisterns" data-lead-cta="cisterns">Plan a cistern delivery</a></article><article class="card"><h2>Pool fills and top-ups</h2><p>Estimate the water needed and allow for multiple loads. Your hauler confirms the delivery plan before you approve a pool quote.</p><a href="/pools">Plan pool water delivery</a></article></section><section class="card"><h2>What happens after checking?</h2><p>The coverage tool gives a preliminary result. It does not reserve a truck, place an order or take a payment. Sign in to request a delivery from available water haulers.</p><a class="btn" href="https://app.wateroncall.ca/customer/orders/create">Order Water</a></section>${localAreaLinks()}</main>`;
}

// The private ordering app embeds this empty, cross-origin document on confirmed
// success only. Google never receives the account DOM, order ID, token or address.
export function funnelFrame(path, publicHost, req) {
  const event = {'/_funnel/customer_registered':'sign_up','/_funnel/order_requested':'order_requested'}[path];
  if (!publicHost || !event || req.method !== 'GET' || req.headers.get('sec-fetch-dest') !== 'iframe') return new Response('Not found',{status:404});
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Water OnCall measurement</title><script async src="https://www.googletagmanager.com/gtag/js?id=G-V0DES2LJNP"></script><script>
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());
gtag('config','G-V0DES2LJNP',{send_page_view:false,page_location:'https://www.wateroncall.ca/_funnel/${event}',page_referrer:'',cookie_domain:'wateroncall.ca',allow_google_signals:false,allow_ad_personalization_signals:false});
gtag('event', '${event}', {method:'web',page_location:'https://www.wateroncall.ca/_funnel/${event}',page_referrer:''});
</script></head><body></body></html>`;
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow','x-woc-funnel-frame':'1'}});
}
