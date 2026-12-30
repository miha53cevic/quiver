// A page in a browser nobody sees, at the size every picture has, and a picture of it as WebP.
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { PICTURES } from '../src/build.ts';

export async function openBrowser(): Promise<Browser> {
  try {
    return await chromium.launch();
  } catch (error) {
    if (!String(error).includes("Executable doesn't exist")) throw error;
    throw new Error(
      'no browser to take pictures with: run `bunx playwright-core install --no-remove chromium-headless-shell` once',
    );
  }
}

/** 1200 × 750, at twice the pixels: what the page's <img>s say */
export const openPage = (browser: Browser): Promise<Page> =>
  browser.newPage({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 2 });

/** Saves the page as pictures/<id>.webp once it has come to rest. Chromium only takes PNGs, so it converts its own. */
export async function shoot(page: Page, id: string): Promise<void> {
  await page.mouse.move(600, 745);
  await page.waitForTimeout(700);
  const png = (await page.screenshot()).toString('base64');
  const blank = await page.context().browser()!.newPage();
  const webp = await blank.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.9).split(',')[1]!;
  }, png);
  await blank.close();
  await Bun.write(join(PICTURES, `${id}.webp`), Buffer.from(webp, 'base64'));
  console.log(`  ${id}`);
}
