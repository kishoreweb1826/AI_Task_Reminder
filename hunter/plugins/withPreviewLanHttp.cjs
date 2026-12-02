const { mkdir, writeFile } = require('node:fs/promises');
const { isIPv4 } = require('node:net');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const resource = 'hunter_preview_network_security';

module.exports = function withPreviewLanHttp(config) {
  if (process.env.HUNTER_ANDROID_LAN_PREVIEW !== '1') return config;

  const apiUrl = new URL(process.env.EXPO_PUBLIC_API_URL);
  if (apiUrl.protocol === 'https:') return config;

  const { hostname } = apiUrl;
  const privateAddress = /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(hostname);
  if (apiUrl.protocol !== 'http:' || !isIPv4(hostname) || !privateAddress) {
    throw new Error('The Android preview API must use HTTPS or a private IPv4 address.');
  }

  config = withAndroidManifest(config, mod => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$['android:networkSecurityConfig'] = `@xml/${resource}`;
    return mod;
  });

  return withDangerousMod(config, ['android', async mod => {
    const directory = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, `${resource}.xml`), `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">${hostname}</domain>
  </domain-config>
</network-security-config>
`);
    return mod;
  }]);
};
