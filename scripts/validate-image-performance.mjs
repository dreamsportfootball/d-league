import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseUrl = process.env.AUDIT_BASE_URL ?? 'http://127.0.0.1:4173/d-league';
const report = JSON.parse(await readFile('image-optimization-report.json', 'utf8'));

const fail = (message) => {
  throw new Error(`Image performance validation failed: ${message}`);
};

if (!report.optimized) fail(`optimizer did not run: ${report.reason ?? 'unknown reason'}`);
if (!Number.isFinite(report.fileCount) || report.fileCount < 1) fail('no raster images were optimized');
if (!Number.isFinite(report.savedPercent) || report.savedPercent <= 0) fail('optimized images did not reduce transfer size');

const browser = await chromium.launch({ headless: true });
const mobileContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  locale: 'zh-TW',
  timezoneId: 'Asia/Taipei',
  serviceWorkers: 'block',
});
const desktopContext = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  locale: 'zh-TW',
  timezoneId: 'Asia/Taipei',
  serviceWorkers: 'block',
});

const inspectRoute = async (context, route) => {
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  try {
    await page.goto(`${baseUrl}/#${route}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForSelector('#root > *', { timeout: 12000 });
    await page.waitForTimeout(700);

    const result = await page.evaluate(() => {
      const homeHeroPreload = document.querySelector('link[data-home-hero-preload="true"]');
      const homeHeroPreloadHref = homeHeroPreload?.href ?? '';

      return {
        viewportHeight: window.innerHeight,
        externalHeroPreloadScripts: [
          ...document.querySelectorAll('script[src*="hero-preload.js"]'),
        ].map((script) => script.getAttribute('src') ?? ''),
        heroBootstrapResources: performance
          .getEntriesByType('resource')
          .filter((entry) => entry.name.includes('hero-preload.js'))
          .map((entry) => ({
            name: entry.name,
            initiatorType: entry.initiatorType,
            startTime: entry.startTime,
            duration: entry.duration,
            transferSize: 'transferSize' in entry ? entry.transferSize : 0,
          })),
        preloads: [...document.querySelectorAll('link[data-home-hero-preload="true"]')].map((link) => ({
          href: link.href,
          as: link.getAttribute('as') ?? '',
          type: link.getAttribute('type') ?? '',
          fetchPriority: link.getAttribute('fetchpriority') ?? '',
        })),
        homeHeroPreloadResources: performance
          .getEntriesByType('resource')
          .filter((entry) => homeHeroPreloadHref !== '' && entry.name === homeHeroPreloadHref)
          .map((entry) => ({
            name: entry.name,
            initiatorType: entry.initiatorType,
            startTime: entry.startTime,
            duration: entry.duration,
            transferSize: 'transferSize' in entry ? entry.transferSize : 0,
          })),
        posterResources: performance
          .getEntriesByType('resource')
          .filter((entry) => entry.name.includes('registration-poster-'))
          .map((entry) => ({
            name: entry.name,
            initiatorType: entry.initiatorType,
            startTime: entry.startTime,
            duration: entry.duration,
            transferSize: 'transferSize' in entry ? entry.transferSize : 0,
          })),
        registrationPictureClass:
          document.querySelector('img[fetchpriority="high"][src*="registration-poster-"]')?.parentElement?.getAttribute('class') ?? '',
        images: [...document.images].map((image) => {
          const rect = image.getBoundingClientRect();
          return {
            alt: image.alt,
            src: image.getAttribute('src') ?? '',
            currentSrc: image.currentSrc,
            loading: image.loading,
            decoding: image.decoding,
            fetchPriority: image.getAttribute('fetchpriority') ?? '',
            width: image.getAttribute('width') ?? '',
            height: image.getAttribute('height') ?? '',
            top: rect.top,
            bottom: rect.bottom,
            complete: image.complete,
            naturalWidth: image.naturalWidth,
          };
        }),
      };
    });

    if (pageErrors.length > 0) fail(`${route}: ${pageErrors.join(' | ')}`);

    if (result.externalHeroPreloadScripts.length > 0 || result.heroBootstrapResources.length > 0) {
      fail(`${route}: homepage hero preload must not require an external blocking script`);
    }

    const visibleBroken = result.images.filter(
      (image) => image.bottom > 0 && image.top < result.viewportHeight && image.complete && image.naturalWidth === 0,
    );
    if (visibleBroken.length > 0) {
      fail(`${route}: visible broken image ${visibleBroken.map((image) => image.alt || image.src).join(', ')}`);
    }

    const deferredWithoutLazy = result.images.filter(
      (image) => image.top >= result.viewportHeight * 1.25 && image.loading !== 'lazy',
    );
    if (deferredWithoutLazy.length > 0) {
      fail(`${route}: below-fold images are not lazy loaded`);
    }

    const withoutAsyncDecoding = result.images.filter((image) => image.decoding !== 'async');
    if (withoutAsyncDecoding.length > 0) {
      fail(`${route}: images missing async decoding`);
    }

    return result;
  } finally {
    await page.close();
  }
};

const validateHomeHero = (result) => {
  const hero = result.images.find(
    (image) => image.fetchPriority === 'high' && image.loading === 'eager',
  );
  if (!hero) fail('homepage hero image was not found');
  if (!/\.webp(?:$|\?)/.test(hero.currentSrc)) fail(`homepage hero is not WebP: ${hero.currentSrc}`);
  if (hero.fetchPriority !== 'high') fail('homepage hero is not prioritized');

  const isRegistrationPoster = hero.currentSrc.includes('/assets/seasons/2026-27/registration-poster-');
  if (isRegistrationPoster) {
    if (hero.width !== '1920' || hero.height !== '800') {
      fail(`homepage hero dimensions are not reserved: ${hero.width}x${hero.height}`);
    }
    if (result.registrationPictureClass.includes('opacity-0') || result.registrationPictureClass.includes('transition-opacity')) {
      fail('registration hero still starts hidden behind an opacity transition');
    }
  }

  if (result.preloads.length !== 1) {
    fail(`homepage should create exactly one hero preload, received ${result.preloads.length}`);
  }
  const preload = result.preloads[0];
  if (preload.as !== 'image' || preload.type !== 'image/webp' || preload.fetchPriority !== 'high') {
    fail('homepage hero preload is missing image type or high priority');
  }
  if (hero.currentSrc !== preload.href) {
    fail(`hero preload does not match the rendered image: ${preload.href} vs ${hero.currentSrc}`);
  }

  if (result.homeHeroPreloadResources.length !== 1) {
    fail(`homepage created ${result.homeHeroPreloadResources.length} hero preload requests instead of one`);
  }
  const preloadResource = result.homeHeroPreloadResources[0];
  if (preloadResource.name !== preload.href || preloadResource.initiatorType !== 'link') {
    fail(`homepage hero preload resource is incorrect: ${preloadResource.name}`);
  }

  if (!isRegistrationPoster) {
    const stalePosterPreloads = result.posterResources.filter(
      (resource) => resource.initiatorType === 'link',
    );
    if (stalePosterPreloads.length > 0) {
      fail(`active homepage still preloads a registration poster: ${stalePosterPreloads[0].name}`);
    }
  }
};

try {
  const mobileHome = await inspectRoute(mobileContext, '/');
  const desktopHome = await inspectRoute(desktopContext, '/');

  await writeFile(
    'hero-performance-diagnostics.json',
    JSON.stringify({ mobileHome, desktopHome }, null, 2),
    'utf8',
  );

  validateHomeHero(mobileHome);
  validateHomeHero(desktopHome);

  const news = await inspectRoute(mobileContext, '/news');
  if (news.preloads.length !== 0 || news.posterResources.some((resource) => resource.initiatorType === 'link')) {
    fail('non-home routes should not preload the homepage poster');
  }
  const localNewsImage = news.images.find((image) => image.currentSrc.includes('/assets/'));
  if (localNewsImage && !/\.webp(?:$|\?)/.test(localNewsImage.currentSrc)) {
    fail(`news image is not WebP: ${localNewsImage.currentSrc}`);
  }

  const media = await inspectRoute(mobileContext, '/media?season=2025-26');
  const localMediaImage = media.images.find((image) => image.currentSrc.includes('/assets/'));
  if (localMediaImage && !/\.webp(?:$|\?)/.test(localMediaImage.currentSrc)) {
    fail(`media image is not WebP: ${localMediaImage.currentSrc}`);
  }

  // Team kits must request optimized images immediately and render only one pair
  // at every breakpoint, including a cold mobile navigation.
  for (const width of [375, 390, 768, 1024, 1280, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      locale: 'zh-TW',
      timezoneId: 'Asia/Taipei',
      serviceWorkers: 'block',
    });
    try {
      const page = await context.newPage();
      await page.goto(baseUrl + '/#/teams/kuromi?season=2026-27', {
        waitUntil: 'domcontentloaded', timeout: 20000,
      });
      const kits = page.locator('[data-team-kit] img');
      await kits.first().waitFor({ state: 'attached', timeout: 15000 });
      if (await kits.count() !== 2) fail(width + ': expected exactly two kit images');
      const initial = await kits.evaluateAll((images) => images.map((image) => ({
        src: image.getAttribute('src'), loading: image.loading,
        priority: image.getAttribute('fetchpriority'), decoding: image.decoding,
      })));
      for (const image of initial) {
        if (!/\.webp$/.test(image.src ?? '') || image.loading !== 'eager' ||
            image.priority !== 'high' || image.decoding !== 'async') {
          fail(width + ': kit is not an eager, high-priority WebP image');
        }
      }
      await page.waitForFunction(() => [...document.querySelectorAll('[data-team-kit] img')]
        .every((image) => image.complete && image.naturalWidth > 0 &&
          getComputedStyle(image).visibility === 'visible'), null, { timeout: 15000 });
      const fits = await kits.evaluateAll((images) => images.every((image) => {
        const rect = image.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.left >= 0 &&
          rect.right <= window.innerWidth + 1;
      }));
      if (!fits) fail(width + ': kit images are outside the viewport');
      // Restore the approved icon dimensions, not the much larger generic
      // shirt-image CSS rules. Verify the image and its wrapper independently.
      const sizes = await kits.evaluateAll((images) => images.map((image) => {
        const imageRect = image.getBoundingClientRect();
        const wrapperRect = image.parentElement.getBoundingClientRect();
        return {
          width: imageRect.width, height: imageRect.height,
          wrapperWidth: wrapperRect.width, wrapperHeight: wrapperRect.height,
        };
      }));
      const expectedWidth = width < 640 ? 32 : 40;
      const expectedHeight = width < 640 ? 44 : 52;
      if (sizes.length !== 2 || sizes.some((size) =>
        Math.abs(size.width - expectedWidth) > 1 ||
        Math.abs(size.height - expectedHeight) > 1 ||
        Math.abs(size.wrapperWidth - expectedWidth) > 1 ||
        Math.abs(size.wrapperHeight - expectedHeight) > 1)) {
        fail(width + ': team kit size changed from approved dimensions: ' + JSON.stringify(sizes));
      }
    } finally {
      await context.close();
    }
  }

  // Test the actual roster on both sizes without changing the approved crops.
  for (const context of [mobileContext, desktopContext]) {
    const page = await context.newPage();
    try {
      await page.goto(baseUrl + '/#/teams/kuromi?season=2026-27', {
        waitUntil: 'domcontentloaded', timeout: 20000,
      });
      const badge = page.getByRole('img', { name: 'KUROMI 隊徽' });
      await badge.waitFor({ state: 'visible', timeout: 15000 });
      if (await badge.getAttribute('fetchpriority') !== 'high') fail('team badge not prioritized');
      await page.waitForFunction(() => {
        const badge = document.querySelector('img[alt="KUROMI 隊徽"]');
        return badge?.complete && badge.naturalWidth > 0;
      }, null, { timeout: 15000 });
      const roster = page.getByRole('heading', { name: '球員名單', exact: true }).locator('xpath=ancestor::section[1]');
      const portraits = roster.locator('a[href*="/players/"] img');
      await portraits.first().waitFor({ state: 'attached', timeout: 15000 });
      const items = await portraits.evaluateAll((images) => images.map((image) => ({
        src: image.getAttribute('src') ?? '',
        lazy: image.loading === 'lazy',
        transformed: Boolean(image.style.transform),
        width: image.parentElement.getBoundingClientRect().width,
        height: image.parentElement.getBoundingClientRect().height,
      })));
      if (!items.some((item) => /\.thumb-192\.webp$/.test(item.src))) fail('compact roster thumbnails missing');
      if (items.some((item) => !item.lazy || Math.abs(item.width - 48) > 1 || Math.abs(item.height - 48) > 1)) {
        fail('roster loading or avatar size changed');
      }
      if (items.some((item) => item.transformed && /\.thumb-192\.webp$/.test(item.src))) {
        fail('magnified portraits must retain the larger thumbnail');
      }
      const first = roster.locator('img[src$=".thumb-192.webp"]').first();
      await first.scrollIntoViewIfNeeded();
      const loaded = await first.evaluate(async (image) => {
        try { await image.decode(); } catch { return false; }
        return image.naturalWidth > 0 && /\.thumb-192\.webp$/.test(image.currentSrc);
      });
      if (!loaded) fail('compact roster thumbnail failed to load');
    } finally {
      await page.close();
    }
  }

  await inspectRoute(mobileContext, '/cup');
  await inspectRoute(mobileContext, '/about');
  console.log(`Image performance validation passed: ${report.fileCount} images, ${report.savedPercent}% saved`);
} finally {
  await mobileContext.close();
  await desktopContext.close();
  await browser.close();
}