const canonical = "https://www.housedelivery.ca/advantage/first-nations";

function replaceOnce(html: string, original: string, replacement: string) {
  if (html.split(original).length !== 2) {
    throw new Error(`Expected one Advantage template match: ${original}`);
  }
  return html.replace(original, replacement);
}

export function renderFirstNationsAdvantage(template: string) {
  let html = template;
  html = replaceOnce(
    html,
    '<meta name="robots" content="noindex, nofollow">',
    '<meta name="robots" content="index, follow">',
  );
  html = replaceOnce(
    html,
    '<meta property="og:title" content="The House Delivery Advantage — More Home. Less Waiting.">',
    '<meta property="og:title" content="The House Delivery Advantage for First Nations — More Home. Less Waiting.">',
  );
  html = replaceOnce(
    html,
    '<title>The House Delivery Advantage — Architecture Delivered.</title>',
    `<title>The House Delivery Advantage for First Nations — Architecture Delivered.</title>\n  <link rel="canonical" href="${canonical}">\n  <meta property="og:url" content="${canonical}">\n  <meta property="og:image" content="https://www.housedelivery.ca/advantage/assets/first-nations-homecoming-desktop.webp">`,
  );
  html = replaceOnce(
    html,
    '<video id="hero-video" muted loop playsinline preload="none" poster="/advantage/assets/hero-family-desktop.webp" aria-label="A family arriving at a Willow Nook laneway home" data-poster-mobile="/advantage/assets/hero-family-mobile.webp" data-desktop="/advantage/assets/hero-family-desktop.mp4" data-mobile="/advantage/assets/hero-family-mobile.mp4"></video>',
    '<video id="hero-video" muted loop playsinline preload="none" poster="/advantage/assets/first-nations-homecoming-desktop.webp" aria-label="A family arriving at their home and gathering together inside" data-poster-mobile="/advantage/assets/first-nations-homecoming-mobile.webp" data-desktop="/advantage/assets/first-nations-homecoming-desktop.mp4" data-mobile="/advantage/assets/first-nations-homecoming-mobile.mp4"></video>',
  );
  html = replaceOnce(
    html,
    '<figure><img src="/solace-1a.png" width="1992" height="1120" loading="lazy" alt="The Solace: a contemporary two-storey home with coordinated glazing, stone and warm timber detailing"><figcaption>The Solace · approved architectural collection</figcaption></figure>',
    '<figure><img src="/images/first-nations-inspired/design-center/Cedarview-Coastal.webp" width="2400" height="1350" loading="lazy" alt="Cedar View Coastal"><figcaption>Cedar View Coastal</figcaption></figure>',
  );
  return html;
}
