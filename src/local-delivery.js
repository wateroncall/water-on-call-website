// Geographic guides are not coverage promises: the existing address checker is authoritative.
export const localAreas = {
  '/water-delivery/wainfleet': {
    name:'Wainfleet', intro:'For homes and cottages around Wainfleet that rely on a cistern, put your delivery address and fill-point instructions together before requesting a load.',
    tip:'If your property has a long rural driveway or a seasonal access road, describe where the truck can safely stop and measure the hose run from that spot.',
    timing:'Check your water level well before a holiday weekend or a planned visit to your cottage.'
  },
  '/water-delivery/pelham': {
    name:'Pelham', intro:'Planning a cistern delivery near Fonthill, Fenwick or the surrounding countryside? Water OnCall lets you check your property address rather than relying on the town name alone.',
    tip:'If your fill point is downhill from the driveway or behind a building, include the actual hose distance and access details in your request.',
    timing:'If you are filling a pool, use the pool volume calculator and ask for a quote rather than assuming one truckload is enough.'
  },
  '/water-delivery/lincoln': {
    name:'Lincoln', intro:'Homeowners around Beamsville, Vineland, Campden and Jordan can use the address checker to plan water deliveries to rural properties.',
    tip:'For properties with narrow laneways, slopes or vineyard access, let the hauler know about parking, turning space and the cistern fill location.',
    timing:'Save the address and fill instructions in your account so repeat cistern requests take less time.'
  },
  '/water-delivery/niagara-on-the-lake': {
    name:'Niagara-on-the-Lake', intro:'If your property near Niagara-on-the-Lake uses a cistern or needs a pool fill, check the full delivery address for current hauler coverage.',
    tip:'For a guest property or seasonal rental, make sure someone can provide access to the fill point and that the hauler has clear private instructions.',
    timing:'Plan pool fills or top-ups ahead of guest arrivals; a request does not guarantee a particular delivery date.'
  },
  '/water-delivery/west-lincoln': {
    name:'West Lincoln', intro:'For cistern customers around Smithville and rural West Lincoln, check your address, load size and hose requirements together before you book.',
    tip:'A township can span a wide driving area. Pricing and coverage depend on the property’s driving distance from an approved filling station, not just the postal community.',
    timing:'For regular household use, save a preferred hauler and check your tank level early enough to allow flexible scheduling.'
  }
};
export const localAreaLinks = () => '<section class="card lead-section"><h2>Local water delivery guides</h2><p>Choose your community for delivery planning tips. Always check the full property address to confirm availability.</p><ul>'+Object.entries(localAreas).map(([path, area])=>'<li><a href="'+path+'">'+area.name+' water delivery</a></li>').join('')+'</ul></section>';
export function localAreaContent(path) {
  const area = localAreas[path];
  if (!area) return null;
  return `<main class="wrap content"><p><a href="/service-area">Water delivery coverage</a> / ${area.name}</p><h1>Bulk water delivery in ${area.name}, Ontario</h1><p>${area.intro}</p><div class="actions lead-actions"><a class="btn" data-lead-cta="coverage" href="/check-availability">Check pricing &amp; availability</a><a class="btn alt" data-lead-cta="order" href="https://app.wateroncall.ca/customer/orders/create">Order Water</a></div><section class="card"><h2>Prepare for your delivery</h2><p>${area.tip}</p><p>${area.timing}</p><p>Have your delivery address, the volume needed and hose distance ready. All pricing and scheduling depend on the available hauler and your property's requirements.</p></section><section class="grid lead-section"><article class="card"><h2>Cistern water</h2><p>Choose an amount in imperial gallons. If you order regularly, save your delivery details and preferred hauler.</p><a href="/cisterns">Plan a cistern delivery</a></article><article class="card"><h2>Pool and hot tub water</h2><p>Estimate the water you need and check whether a quote or multiple loads are required.</p><a href="/pools">Estimate pool water</a></article></section><section class="card"><h2>Is water delivery available at my address?</h2><p>Water OnCall connects customers with independent haulers. A town name does not guarantee service, price or delivery date. Check your address for a preliminary result before creating an account. No payment is taken when you check.</p><a class="btn" data-lead-cta="coverage" href="/check-availability">Check my address</a></section>${localAreaLinks()}</main>`;
}
