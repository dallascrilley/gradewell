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
            height: 677
        })
    }
    {
        const targetPage = page;
        await targetPage.goto('https://www.google.com/');
    }
    {
        const targetPage = page;
        await targetPage.goto('https://console.anthropic.com/workbench/69ec14fc-3b6b-4d73-85c2-2300716ad1aa');
    }
    {
        const target = await browser.waitForTarget(t => t.url() === 'chrome-extension://aeblfdkhhhdcdjpifhhbdiojplfjncoa/inline/notification/notification.html?notificationId=18pnbmw&language=en&maxNotificationHeight=613', { timeout });
        const targetPage = await target.page();
        targetPage.setDefaultTimeout(timeout);
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Sign in using Google: dallas@dallascrilley.com) >>>> ::-p-aria([role=\\"generic\\"])'),
            targetPage.locator('li > ul span'),
            targetPage.locator('::-p-xpath(//*[@id=\\"root\\"]/div[1]/div[2]/div/div/div[1]/div/div/ul/li/ul/li/div/button/span)'),
            targetPage.locator(':scope >>> li > ul span')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 5.4375,
                y: 10.09375,
              },
            });
    }
    {
        const target = await browser.waitForTarget(t => t.url() === 'https://accounts.google.com/signin/oauth/id?authuser=0&part=AJi8hANLq3iuPUJKeGMFiFKwhCK6YgAbK7P43-uUE1jfA4lRrewwLuLSXHopl4EXRIKMJNl_l7-9708Zkv2OABDL_Os4wo4abYBBQ8V9b6SWSjJKAVuzaEHdqVUUVcXYaicstWxQYfJrvoUkLLtNS1Mwz94wo9qOZVo4O8we8O7LZdAcV3a2M1e2afSHkc4K8rLa2Pso7qdRMQUx8g_YvlspMS7iKepksc9aHG9PBpZzFQdodqnGhkJvepfQJpw0pJ4sT9BLNL1YceD4HQKK_0hlpemglySpjTYUW1UsJ4_uuiy0tHPH-R_7NFuAjLM9_2PviYNlhKnE8D3zAeSfKgFgGF1MZOlmH0S-Ypm-Sjegmi9Hym0sssygt8Jqt7eOLeRUreVGC0gsHIvwhpPMjlWJ-eYFeddpIy_Iahh5Rqfn9YU4SEk9weq5hakvVfW8FjGjLWuzggL3mkVun0mQbDi-IPRzp0soALxNwrfMbXI4aBuxiy72fsP_RkRmaxl6PwQCmkTrmgh8ZS4AKl3qftCgNnakv18Vm_v8tIy-pWBA7sp-CKfWdvOFxrt5PjyDaGLVKsDTR5qxwqxYMiU0c1oGL8dONYglq6n72WwVeeFDAZJoVCDDvSw7kDyqo0JA_aw3kGdBI3Nfz48UE97fbonA-R2L8jjSFT4UQxM6O0BuibIOOSgHACjkl4GvH0JoMcxQJkrhFiR9LmYVx7XwfI_zu1skUXQNgL-MpDCdJiY8weecGt-NORvmrhmGWU9JLhkNR1r0Q-kV864Bqsu6r2VYr8SIsMjUwiKMJMwRiphWN0KyPRySWvvjx2xgBqFDKbFht9lzwBgp5_vnFgEimcwpHsXiAqJ99pKVLB182rY32RaOdliALGmx-VFjwoD_WfGohdCEOMaBFbzkTMAUZ6wRbp03fmA3nBVi1IkM5Vis83H4gPClTAYvtohfulkWczhBn4G6Bxmhd52529IX3jpxOR-ueXmEMs6TfORTamgazfdoPDmK6M0&flowName=GeneralOAuthFlow&as=S219770614%3A1766406680072745&client_id=1062961139910-l2m55cb9h51u5cuc9c56eb3fevouidh9.apps.googleusercontent.com&rapt=AEjHL4PwoiU6G3IJwp4bwXdpdbbTUes6BhPb7kK91lzaJuOnV6KChihQj0Ht48p2Y9L3tPIeD8VQp3aZYSfgH9LM2Joa51On6SXYdzAsCh6Z2ZbcTQtuHyY&requestPath=%2Fsignin%2Foauth%2Fconsent', { timeout });
        const targetPage = await target.page();
        targetPage.setDefaultTimeout(timeout);
        await puppeteer.Locator.race([
            targetPage.locator('div.JYXaTc > div > div > div:nth-of-type(2) div.VfPpkd-RLmnJb'),
            targetPage.locator('::-p-xpath(//*[@id=\\"yDmH0d\\"]/c-wiz/main/div[3]/div/div/div[2]/div/div/button/div[3])'),
            targetPage.locator(':scope >>> div.JYXaTc > div > div > div:nth-of-type(2) div.VfPpkd-RLmnJb')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 102.5,
                y: 11,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generate Prompt)'),
            targetPage.locator('div.border-0\\.5 > div > div:nth-of-type(1) button'),
            targetPage.locator('::-p-xpath(//*[@data-testid=\\"structured-composer-container\\"]/div[2]/div[2]/div/div[1]/div[2]/div/div/div/div[1]/button)'),
            targetPage.locator(':scope >>> div.border-0\\.5 > div > div:nth-of-type(1) button'),
            targetPage.locator('::-p-text(Generate Prompt)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 65.9623031616211,
                y: 10.260009765625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Describe your task...)'),
            targetPage.locator('#\\33 '),
            targetPage.locator('::-p-xpath(//*[@id=\\"3\\"])'),
            targetPage.locator(':scope >>> #\\33 ')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 48,
                y: 56.5,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Describe your task...)'),
            targetPage.locator('#\\33 '),
            targetPage.locator('::-p-xpath(//*[@id=\\"3\\"])'),
            targetPage.locator(':scope >>> #\\33 ')
        ])
            .setTimeout(timeout)
            .fill('Hello, world!');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('1');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Generate)'),
            targetPage.locator('form:nth-of-type(1) > div.flex > div > button'),
            targetPage.locator('::-p-xpath(//*[@id=\\"radix-_r_2a_\\"]/div/div[2]/form[1]/div[5]/div/button)'),
            targetPage.locator(':scope >>> form:nth-of-type(1) > div.flex > div > button')
        ])
            .setTimeout(timeout)
            .click({
              delay: 427.39999997615814,
              offset: {
                x: 44.44622802734375,
                y: 24.230010986328125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Continue)'),
            targetPage.locator('form:nth-of-type(3) button.transition-transform'),
            targetPage.locator('::-p-xpath(//*[@id=\\"radix-_r_2a_\\"]/div/div[2]/form[3]/div[4]/button[2])'),
            targetPage.locator(':scope >>> form:nth-of-type(3) button.transition-transform'),
            targetPage.locator('::-p-text(Continue)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 37.5333251953125,
                y: 23.72998046875,
              },
            });
    }

    await browser.close();

})().catch(err => {
    console.error(err);
    process.exit(1);
});
