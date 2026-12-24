export default async (page) => { console.log(Object.entries(await page.evaluate(() => __bell.audit())).map(([k, v]) => '  ' + k.padEnd(26) + v).join('\n')); };
