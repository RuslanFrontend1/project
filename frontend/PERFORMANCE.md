# Storefront performance

The storefront reports CLS, INP, LCP, FCP and TTFB to `/api/metrics/web-vitals`. Reports contain only the metric name, value and a fixed page category. Automated browsers and browsers requesting Do Not Track or Global Privacy Control are excluded. The Render service writes `web_vitals` JSON events to its logs. Use the Render log search to inspect values and ratings. These logs do not provide a percentile dashboard.

## Mobile checks

From `frontend`, run `npm ci`, then `npx playwright install chromium` and `npm run test:mobile`. Set `PLAYWRIGHT_CHROME_PATH` to use an existing Chrome installation. Tests mock the API and never submit a real order.

## Netlify badge

In the project configuration, open General and turn off **Powered by Netlify badge**, then save. Availability depends on the team plan and creation date. See the [Netlify documentation](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/).

## Gallery photographs

The gallery uses locally stored Unsplash photographs of [neutral fabrics](https://unsplash.com/photos/NA_lOSxbQHY), [knitted material](https://unsplash.com/photos/YouWp12gBCQ) and [sewing details](https://unsplash.com/photos/ALpGe_m9eXE). Credits are linked in the gallery. These editorial images can be replaced with the buyer's own photography.
