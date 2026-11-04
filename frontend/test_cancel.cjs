const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  page.on('dialog', async dialog => {
    console.log('Dialog popped:', dialog.message());
    await dialog.accept();
  });

  // Login
  await page.goto('http://localhost:5174/login', { waitUntil: 'networkidle2' });
  await page.waitForSelector('#email');
  await page.evaluate(() => {
    const setVal = (sel, val) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    setVal('#email', 'tester@example.com');
    setVal('#password', 'Password123');
  });
  await new Promise(r => setTimeout(r, 200));
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => window.location.pathname.includes('/dashboard'), { timeout: 10000 });

  const bookingId = 'e9b076f6-fc8d-4eb1-a9e6-a1d9e6ed77a6';
  await page.goto(`http://localhost:5174/my-trips/${bookingId}`, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  console.log('Finding Cancel Booking button...');
  const cancelBtn = await page.evaluateHandle(() => {
    return Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Cancel Booking'));
  });

  if (cancelBtn && (await cancelBtn.asElement())) {
    console.log('Clicking Cancel Booking button...');
    await cancelBtn.click();
    await new Promise(r => setTimeout(r, 3000));

    const cancelScreenshot = path.join(__dirname, 'audit_screenshots', 'post_upgrade_audit', '07_cancelled_voucher.png');
    await page.screenshot({ path: cancelScreenshot, fullPage: false });
    console.log(`Saved screenshot: ${cancelScreenshot}`);

    const res = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        isCancelled: text.includes('CANCELLED'),
        cancellationStatus: text.includes('Cancellation Status'),
        hasRefundReference: text.includes('Refund Reference') || text.includes('Development/Mock')
      };
    });
    console.log('Cancellation test result:', JSON.stringify(res, null, 2));
  } else {
    console.log('Cancel button not found or already cancelled');
    const cancelScreenshot = path.join(__dirname, 'audit_screenshots', 'post_upgrade_audit', '07_cancelled_voucher.png');
    await page.screenshot({ path: cancelScreenshot, fullPage: false });
  }

  await browser.close();
})();
