// Use the preinstalled Chromium for any Playwright version. No WebKit here.
const { createRequire } = require('node:module');
const r = createRequire('/home/user/astromatika/package.json');
const pw = r('playwright');
const orig = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o={}) => { const {channel, ...rest} = o; return orig({...rest, executablePath:'/opt/pw-browsers/chromium'}); };
// Set WEBKIT_AS_CHROMIUM=1 to exercise a WebKit suite's steps locally. It says nothing about Safari itself.
if (process.env.WEBKIT_AS_CHROMIUM) pw.webkit.launch = (o={}) => orig({...o, executablePath:'/opt/pw-browsers/chromium'});
