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
        await puppeteer.Locator.race([
            targetPage.locator('div.pt-5 > div.items-start'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[1])'),
            targetPage.locator(':scope >>> div.pt-5 > div.items-start')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 512,
                y: 13.796875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.pt-5'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1])'),
            targetPage.locator(':scope >>> div.pt-5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1777,
                y: 16,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Run ⌘ + ⏎)'),
            targetPage.locator("[data-testid='run-button']"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"run-button\\"])'),
            targetPage.locator(":scope >>> [data-testid='run-button']"),
            targetPage.locator('::-p-text(Run⌘ + ⏎)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 49.903076171875,
                y: 8.763214111328125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('p:nth-of-type(5)'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p[5])'),
            targetPage.locator(':scope >>> p:nth-of-type(5)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 522,
                y: 2.5,
              },
            });
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator("div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You will be outputting a simple greeting message.Please output the text "Hello, world!" exactly as written, including the comma and exclamation mark.Provide your output inside <answer> tags. This is your message field.{{dynamic_content}}');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator("div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You will be outputting a simple greeting message.Please output the text "Hello, world!" exactly as written, including the comma and exclamation mark.Provide your output inside <answer> tags. This is your message field.{{dynamic_content}}Important: need dynamic variable or evaluate tab will not be available to click.');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.pt-5 button > div > span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.pt-5 button > div > span')
        ])
            .setTimeout(timeout)
            .click({
              delay: 386.60000002384186,
              offset: {
                x: 40.84375,
                y: 10,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.flex > div > div.relative > div.h-full'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2])'),
            targetPage.locator(':scope >>> div.flex > div > div.relative > div.h-full')
        ])
            .setTimeout(timeout)
            .click({
              delay: 697.4000000357628,
              offset: {
                x: 1119,
                y: 534,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Prompt) >>>> ::-p-aria([role=\\"generic\\"])'),
            targetPage.locator('div.bg-bg-200 > div > div:nth-of-type(1) div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[1]/button/div)'),
            targetPage.locator(':scope >>> div.bg-bg-200 > div > div:nth-of-type(1) div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 27.328125,
                y: 6,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.items-start button > div'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p[7]/button/div)'),
            targetPage.locator(':scope >>> div.items-start button > div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 14.765625,
                y: 8.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria({{dynamic_content}})'),
            targetPage.locator("[data-testid='variable-input']"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"variable-input\\"])'),
            targetPage.locator(":scope >>> [data-testid='variable-input']")
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 232,
                y: 23.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria({{dynamic_content}})'),
            targetPage.locator("[data-testid='variable-input']"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"variable-input\\"])'),
            targetPage.locator(":scope >>> [data-testid='variable-input']")
        ])
            .setTimeout(timeout)
            .fill('My variable content is here');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria({{dynamic_content}})'),
            targetPage.locator("[data-testid='variable-input']"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"variable-input\\"])'),
            targetPage.locator(":scope >>> [data-testid='variable-input']")
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 266,
                y: 58.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generate)'),
            targetPage.locator('form > div.border-border-300 button.font-base-bold'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[4]/div/div/form/div[1]/div/button[1])'),
            targetPage.locator(':scope >>> form > div.border-border-300 button.font-base-bold'),
            targetPage.locator('::-p-text(Generate)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 34.0421142578125,
                y: 15.763916015625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.bg-bg-200 span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.bg-bg-200 span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 25.84375,
                y: 10,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Prompt) >>>> ::-p-aria([role=\\"generic\\"])'),
            targetPage.locator('div.bg-bg-200 > div > div:nth-of-type(1) div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[1]/button/div)'),
            targetPage.locator(':scope >>> div.bg-bg-200 > div > div:nth-of-type(1) div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 8.328125,
                y: 9,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.pb-4 > button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[4]/div/div/form/div[3]/button)'),
            targetPage.locator(':scope >>> div.pb-4 > button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 367.7535400390625,
                y: 4.7314453125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.pt-5 button > div > span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.pt-5 button > div > span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 26.84375,
                y: 19,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Prompt) >>>> ::-p-aria([role=\\"generic\\"])'),
            targetPage.locator('div.bg-bg-200 > div > div:nth-of-type(1) div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[1]/button/div)'),
            targetPage.locator(':scope >>> div.bg-bg-200 > div > div:nth-of-type(1) div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 32.328125,
                y: 14,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('p:nth-of-type(8)'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p[8])'),
            targetPage.locator(':scope >>> p:nth-of-type(8)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 739,
                y: 15.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('p:nth-of-type(9)'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div/p[9])'),
            targetPage.locator(':scope >>> p:nth-of-type(9)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 756,
                y: 7.5,
              },
            });
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator("div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"editor\\"]/div)'),
            targetPage.locator(":scope >>> div.overflow-x-visible > div.border-0\\.5 [data-testid='editor'] > div")
        ])
            .setTimeout(timeout)
            .fill('You will be outputting a simple greeting message.Please output the text "Hello, world!" exactly as written, including the comma and exclamation mark.Provide your output inside <answer> tags. This is your message field.{{dynamic_contentTest case #42: Verify exact string matching with punctuation. Expected output should match precisely with no variations.}}Important: need dynamic variable or evaluate tab will not be available to click.Once the dynamic variable has been changed from previous version, an entry is added to the evaluate tab.');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.bg-bg-200 span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.bg-bg-200 span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 13.84375,
                y: 6,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Save Changes as v4)'),
            targetPage.locator('div.overflow-x-visible > div > div.w-full button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div[1]/div/button)'),
            targetPage.locator(':scope >>> div.overflow-x-visible > div > div.w-full button'),
            targetPage.locator('::-p-text(Save Changes)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 36.8963623046875,
                y: 18.736328125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1791,
                y: 303,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1791,
                y: 303,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #42: Verify exact string matching with punctuation. Expected output should match precisely with no variations.) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator('#\\31 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"15\\"])'),
            targetPage.locator(':scope >>> #\\31 5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 75.546875,
                y: 16,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #42: Verify exact string matching with punctuation. Expected output should match precisely with no variations.) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator('#\\31 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"15\\"])'),
            targetPage.locator(':scope >>> #\\31 5')
        ])
            .setTimeout(timeout)
            .click({
              delay: 1185.199999988079,
              offset: {
                x: 730.546875,
                y: 13,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #42: Verify exact string matching with punctuation. Expected output should match precisely with no variations.) >>>> ::-p-aria([role=\\"textbox\\"])'),
            targetPage.locator('#\\31 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"15\\"])'),
            targetPage.locator(':scope >>> #\\31 5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 744.546875,
                y: 13,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Run[role=\\"button\\"])'),
            targetPage.locator('td:nth-of-type(3) button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[1]/table/tbody/tr/td[3]/div/button)'),
            targetPage.locator(':scope >>> td:nth-of-type(3) button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 38.52001953125,
                y: 22.760009765625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1715,
                y: 303,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(3 — Good)'),
            targetPage.locator('div:nth-of-type(6) div:nth-of-type(3)'),
            targetPage.locator('::-p-xpath(//*[@id=\\"radix-_r_94_\\"]/div/div/div/div[3])'),
            targetPage.locator(':scope >>> div:nth-of-type(6) div:nth-of-type(3)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 30,
                y: 35,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1792,
                y: 302,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1814,
                y: 245,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Add comparison[role=\\"button\\"])'),
            targetPage.locator('thead button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[1]/table/thead/tr[1]/th[4]/div/button)'),
            targetPage.locator(':scope >>> thead button'),
            targetPage.locator('::-p-text(Add Comparison)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 25.7825927734375,
                y: 18.808868408203125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 1375,
                y: 200,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('th.group > span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[1]/table/thead/tr[2]/th[4]/span)'),
            targetPage.locator(':scope >>> th.group > span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 54.375,
                y: 9.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generate Test Case)'),
            targetPage.locator('div.inline-flex > div > button.px-3'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[2]/div/button[1])'),
            targetPage.locator(':scope >>> div.inline-flex > div > button.px-3'),
            targetPage.locator('::-p-text(Generate Test)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 72.32408142089844,
                y: 18.7783203125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 318,
                y: 437,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 416,
                y: 498,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Export to CSV)'),
            targetPage.locator('div.flex > div > div.relative button:nth-of-type(3)'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[2]/button[3])'),
            targetPage.locator(':scope >>> div.flex > div > div.relative button:nth-of-type(3)'),
            targetPage.locator('::-p-text(Export to CSV)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 81.2802734375,
                y: 16.760009765625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('body > div.fixed'),
            targetPage.locator('::-p-xpath(/html/body/div[6])'),
            targetPage.locator(':scope >>> body > div.fixed')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 536,
                y: 576,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('label:nth-of-type(1) div.bg-bg-500'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[1]/label[1]/div[2]/div[1])'),
            targetPage.locator(':scope >>> label:nth-of-type(1) div.bg-bg-500')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 17.515625,
                y: 15,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('label:nth-of-type(1) div.bg-bg-500'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[1]/label[1]/div[2]/div[1])'),
            targetPage.locator(':scope >>> label:nth-of-type(1) div.bg-bg-500')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 17.515625,
                y: 15,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('label:nth-of-type(2) div.bg-bg-500'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[1]/label[2]/div[2]/div[1])'),
            targetPage.locator(':scope >>> label:nth-of-type(2) div.bg-bg-500')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 21.390625,
                y: 8,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('label:nth-of-type(2) div.absolute'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[1]/label[2]/div[2]/div[2])'),
            targetPage.locator(':scope >>> label:nth-of-type(2) div.absolute')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 3.390625,
                y: 6,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.flex > div > div.relative > div.h-full > div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div)'),
            targetPage.locator(':scope >>> div.flex > div > div.relative > div.h-full > div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 299,
                y: 406,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.flex > div > div.relative > div.h-full > div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div)'),
            targetPage.locator(':scope >>> div.flex > div > div.relative > div.h-full > div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 238,
                y: 472,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Run Remaining ⌘ + ⏎)'),
            targetPage.locator("[data-testid='run-all-button']"),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"run-all-button\\"])'),
            targetPage.locator(":scope >>> [data-testid='run-all-button']"),
            targetPage.locator('::-p-text(Run Remaining⌘)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 85.8798828125,
                y: 23.76458740234375,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generating...[role=\\"textbox\\"])'),
            targetPage.locator('#\\31 6'),
            targetPage.locator('::-p-xpath(//*[@id=\\"16\\"])'),
            targetPage.locator(':scope >>> #\\31 6')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 82.03125,
                y: 25,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.flex > div > div.relative > div.h-full > div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div)'),
            targetPage.locator(':scope >>> div.flex > div > div.relative > div.h-full > div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 241,
                y: 515,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('span.bg-accent-secondary-100\\/70'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/button/div/div/span/span[1])'),
            targetPage.locator(':scope >>> span.bg-accent-secondary-100\\/70')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 14.4134521484375,
                y: 7.757148742675781,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generating...[role=\\"textbox\\"])'),
            targetPage.locator('#\\31 6'),
            targetPage.locator('::-p-xpath(//*[@id=\\"16\\"])'),
            targetPage.locator(':scope >>> #\\31 6')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 180.03125,
                y: 46,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 322,
                y: 450,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 322,
                y: 453,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 314,
                y: 447,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Edit generation logic)'),
            targetPage.locator('#radix-_r_98_ > div'),
            targetPage.locator('::-p-xpath(//*[@id=\\"radix-_r_98_\\"]/div)'),
            targetPage.locator(':scope >>> #radix-_r_98_ > div')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 149,
                y: 26,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.absolute div.group > div > div > div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[4]/div/div/form/div[2]/div[2]/div/div/div)'),
            targetPage.locator(':scope >>> div.absolute div.group > div > div > div'),
            targetPage.locator('::-p-text(Variable generation)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 146,
                y: 15.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click Generate to populate with some initial logic...)'),
            targetPage.locator('#\\32 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"25\\"])'),
            targetPage.locator(':scope >>> #\\32 5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 173,
                y: 42.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click Generate to populate with some initial logic...)'),
            targetPage.locator('#\\32 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"25\\"])'),
            targetPage.locator(':scope >>> #\\32 5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 91,
                y: 30.40625,
              },
            });
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Meta');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('a');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Meta');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click Generate to populate with some initial logic...)'),
            targetPage.locator('#\\32 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"25\\"])'),
            targetPage.locator(':scope >>> #\\32 5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 211,
                y: 106.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click Generate to populate with some initial logic...)'),
            targetPage.locator('#\\32 5'),
            targetPage.locator('::-p-xpath(//*[@id=\\"25\\"])'),
            targetPage.locator(':scope >>> #\\32 5')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 501,
                y: 146.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.bg-bg-200 span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.bg-bg-200 span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 25.84375,
                y: 2,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generating...[role=\\"textbox\\"])'),
            targetPage.locator('#\\31 6'),
            targetPage.locator('::-p-xpath(//*[@id=\\"16\\"])'),
            targetPage.locator(':scope >>> #\\31 6')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 330.03125,
                y: 44,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Prompt)'),
            targetPage.locator('div.bg-bg-200 div:nth-of-type(1) > button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[1]/button)'),
            targetPage.locator(':scope >>> div.bg-bg-200 div:nth-of-type(1) > button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 44.328125,
                y: 28,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.bg-bg-200 span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.bg-bg-200 span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 14.84375,
                y: 5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Export to CSV)'),
            targetPage.locator('div.flex > div > div.relative button:nth-of-type(3)'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[2]/button[3])'),
            targetPage.locator(':scope >>> div.flex > div > div.relative button:nth-of-type(3)'),
            targetPage.locator('::-p-text(Export to CSV)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 59.34637451171875,
                y: 15.778106689453125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Export)'),
            targetPage.locator('#radix-_r_9c_ > div > div.w-full button'),
            targetPage.locator('::-p-xpath(//*[@id=\\"radix-_r_9c_\\"]/div/div[2]/div[4]/button)'),
            targetPage.locator(':scope >>> #radix-_r_9c_ > div > div.w-full button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 104.5457763671875,
                y: 15.2611083984375,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Add Row)'),
            targetPage.locator('div.overflow-x-visible > div > div > div.inline-flex > button:nth-of-type(1)'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[2]/button[1])'),
            targetPage.locator(':scope >>> div.overflow-x-visible > div > div > div.inline-flex > button:nth-of-type(1)'),
            targetPage.locator('::-p-text(Add Row)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 56.360862731933594,
                y: 26.76397705078125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('html'),
            targetPage.locator('::-p-xpath(/html)'),
            targetPage.locator(':scope >>> html')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 321,
                y: 510,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('form > div.overflow-x-visible'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[4]/div/div/form/div[2])'),
            targetPage.locator(':scope >>> form > div.overflow-x-visible')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 93,
                y: 111,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.absolute div.group > div > div > div'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[4]/div/div/form/div[2]/div[2]/div/div/div)'),
            targetPage.locator(':scope >>> div.absolute div.group > div > div > div'),
            targetPage.locator('::-p-text(Variable generation)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 78,
                y: 2.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click Generate to populate with some initial logic...)'),
            targetPage.locator('#\\33 1'),
            targetPage.locator('::-p-xpath(//*[@id=\\"31\\"])'),
            targetPage.locator(':scope >>> #\\33 1')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 232,
                y: 139.40625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Click Generate to populate with some initial logic...)'),
            targetPage.locator('#\\33 1'),
            targetPage.locator('::-p-xpath(//*[@id=\\"31\\"])'),
            targetPage.locator(':scope >>> #\\33 1')
        ])
            .setTimeout(timeout)
            .fill('1. **Summary of the prompt template:**\n   The goal of this prompt template is to test a simple greeting output system. The core instruction asks the AI to output "Hello, world!" exactly as written. The template includes a `{{dynamic_content}}` variable placeholder, which appears after the main instructions. The comment at the end suggests this is a testing template where the dynamic_content variable is necessary for some UI functionality (making an "evaluate tab" clickable), even though the actual task is straightforward. Editing generation logic.\n\n2. **Analysis of the `dynamic_content` variable:**\n   - Looking at the example provided, the variable section is empty, suggesting that `dynamic_content` might be intentionally left blank or contain minimal content\n   - However, the comment "Important: need dynamic variable or evaluate tab will not be available to click" suggests this field exists primarily for technical/UI reasons\n   - In a realistic production scenario, this variable would likely be:\n     - Supplied by a human user or developer testing the system\n     - Could contain additional instructions, context, or test parameters\n     - Given this is a test template, it might contain test-specific metadata, comments, or additional validation instructions\n   - Format: Likely plain text, possibly containing instructions or notes\n   - Length: Could be empty (as in the example) or contain a brief instruction/note\n   - Tone: Technical/instructional\n\n   For my test case, I\'ll provide a realistic scenario where the dynamic_content contains a simple test note or additional instruction that a developer might add when testing the system. This differs from the empty example while remaining realistic for a testing context.');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.pb-4 > button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[4]/div/div/form/div[3]/button)'),
            targetPage.locator(':scope >>> div.pb-4 > button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 421.7349853515625,
                y: 11.72998046875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.bg-bg-200 span'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[1]/div[2]/div/div[2]/div/button/div/span)'),
            targetPage.locator(':scope >>> div.bg-bg-200 span')
        ])
            .setTimeout(timeout)
            .click({
              count: 2,
              offset: {
                x: 2.84375,
                y: 18,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('#\\32 8'),
            targetPage.locator('::-p-xpath(//*[@id=\\"28\\"])'),
            targetPage.locator(':scope >>> #\\32 8')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 501.03125,
                y: 28,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generate Test Case)'),
            targetPage.locator('div.inline-flex > div > button.px-3'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[2]/div/button[1])'),
            targetPage.locator(':scope >>> div.inline-flex > div > button.px-3'),
            targetPage.locator('::-p-text(Generate Test)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 108.23983764648438,
                y: 23.760009765625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\33 2'),
            targetPage.locator('::-p-xpath(//*[@id=\\"32\\"])'),
            targetPage.locator(':scope >>> #\\33 2')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 284.640625,
                y: 31,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\33 2'),
            targetPage.locator('::-p-xpath(//*[@id=\\"32\\"])'),
            targetPage.locator(':scope >>> #\\33 2')
        ])
            .setTimeout(timeout)
            .click({
              count: 2,
              offset: {
                x: 290.640625,
                y: 37,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\33 2'),
            targetPage.locator('::-p-xpath(//*[@id=\\"32\\"])'),
            targetPage.locator(':scope >>> #\\33 2')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 297.640625,
                y: 38,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\33 2'),
            targetPage.locator('::-p-xpath(//*[@id=\\"32\\"])'),
            targetPage.locator(':scope >>> #\\33 2')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 302.640625,
                y: 39,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Additional test context: This is test run #5 verifying baseline functionality before adding complexity.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\31 6'),
            targetPage.locator('::-p-xpath(//*[@id=\\"16\\"])'),
            targetPage.locator(':scope >>> #\\31 6')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 305.640625,
                y: 40,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Additional test context: This is test run #5 verifying baseline functionality before adding complexity.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\31 6'),
            targetPage.locator('::-p-xpath(//*[@id=\\"16\\"])'),
            targetPage.locator(':scope >>> #\\31 6')
        ])
            .setTimeout(timeout)
            .fill('Additional test context: This is test run #5 verifying baseline functionality before adding complexity. finally loaded!');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('1');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\33 2'),
            targetPage.locator('::-p-xpath(//*[@id=\\"32\\"])'),
            targetPage.locator(':scope >>> #\\33 2')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 602.640625,
                y: 34,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content.) >>>> ::-p-aria(Generating...)'),
            targetPage.locator('#\\33 2'),
            targetPage.locator('::-p-xpath(//*[@id=\\"32\\"])'),
            targetPage.locator(':scope >>> #\\33 2')
        ])
            .setTimeout(timeout)
            .fill('Test case #7: Basic functionality check - no special characters in dynamic field. Should still output standard greeting regardless of this content. this loaded faster.');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Export to CSV)'),
            targetPage.locator('div.flex > div > div.relative button:nth-of-type(3)'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div/div[2]/div[2]/div/div[2]/div/div/div[2]/button[3])'),
            targetPage.locator(':scope >>> div.flex > div > div.relative button:nth-of-type(3)'),
            targetPage.locator('::-p-text(Export to CSV)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 95.34927368164062,
                y: 16.7789306640625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Export)'),
            targetPage.locator('#radix-_r_9c_ > div > div.w-full button'),
            targetPage.locator('::-p-xpath(//*[@id=\\"radix-_r_9c_\\"]/div/div[2]/div[4]/button)'),
            targetPage.locator(':scope >>> #radix-_r_9c_ > div > div.w-full button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 100.8193359375,
                y: 14.28955078125,
              },
            });
    }

    await browser.close();

})().catch(err => {
    console.error(err);
    process.exit(1);
});
