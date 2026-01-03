const puppeteer = require('puppeteer'); // v23.0.0 or later

(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    const timeout = 5000;
    page.setDefaultTimeout(timeout);

    {
        const targetPage = page;
        await targetPage.setViewport({
            width: 1920,
            height: 791
        })
    }
    {
        const targetPage = page;
        await targetPage.goto('https://console.anthropic.com/workbench/69ec14fc-3b6b-4d73-85c2-2300716ad1aa');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Meta');
    }
    {
        const targetPage = page;
        const promises = [];
        const startWaitingForEvents = () => {
            promises.push(targetPage.waitForNavigation());
        }
        await targetPage.keyboard.up('Meta');
        await Promise.all(promises);
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.overflow-x-visible > div.relative div.min-w-0'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"structured-composer-container\\"]/div[2]/div[1]/div/div/div[1]/div[2])'),
            targetPage.locator(':scope >>> div.overflow-x-visible > div.relative div.min-w-0'),
            targetPage.locator('::-p-text(Define a role,)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 130.90625,
                y: 13.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click to open system prompt) >>>> ::-p-aria([role=\\"paragraph\\"])'),
            targetPage.locator('div.overflow-x-visible > div.relative p'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p)'),
            targetPage.locator(':scope >>> div.overflow-x-visible > div.relative p')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 228,
                y: 9.5,
              },
            });
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Shift');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Shift');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click to open system prompt) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator("div.overflow-x-visible > div.relative [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.relative [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You are a helpful AI');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('i');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click to open system prompt) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator("div.overflow-x-visible > div.relative [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.relative [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You are a helpful AI ');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Shift');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Shift');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click to open system prompt) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator("div.overflow-x-visible > div.relative [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.relative [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You are a helpful AI assistant. T');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('t');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click to open system prompt) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator("div.overflow-x-visible > div.relative [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.relative [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You are a helpful AI assistant. This is your system prompt.');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator("[data-testid='menu-sidebar'] > div.bottom-0 > div.flex > div.flex button"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"menu-sidebar\\"]/div[2]/div[2]/div[1]/div/div/button)'),
            targetPage.locator(":scope >>> [data-testid='menu-sidebar'] > div.bottom-0 > div.flex > div.flex button")
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 16.361663818359375,
                y: 6.361663818359375,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.overflow-x-visible > div.border-0\\.5 p:nth-of-type(1)'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p[1])'),
            targetPage.locator(':scope >>> div.overflow-x-visible > div.border-0\\.5 p:nth-of-type(1)'),
            targetPage.locator('::-p-text(You will be outputting)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 162,
                y: 13.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('p:nth-of-type(5)'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p[5])'),
            targetPage.locator(':scope >>> p:nth-of-type(5)'),
            targetPage.locator('::-p-text(Provide your)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 294,
                y: 14.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator("div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You will be outputting a simple greeting message.Please output the text "Hello, world!" exactly as written, including the comma and exclamation mark.Provide your output inside <answer> tags. T');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('t');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator("div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You will be outputting a simple greeting message.Please output the text "Hello, world!" exactly as written, including the comma and exclamation mark.Provide your output inside <answer> tags. This is your message field.');
    }

    await browser.close();

})().catch(err => {
    console.error(err);
    process.exit(1);
});
