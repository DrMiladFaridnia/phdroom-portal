const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('PhdRoom-Share.html', 'utf8');
const validate = vm.runInNewContext(html.slice(html.indexOf('function publishedApk('), html.indexOf('async function loadPublishedApks(')) + '\npublishedApk', { URL });
const origin = 'https://phd.server';
const valid = {url:'/downloads/client/1.2.3/client.apk',version:'1.2.3',versionCode:12,sha256:'a'.repeat(64)};
assert.equal(validate(valid,'client',origin).href,origin+valid.url);
assert.equal(validate(valid,'admin',origin),null);
for (const url of ['https://other.invalid/downloads/client/1.2.3/client.apk','/downloads/client/1.2.3/../bad.apk','/downloads/client/1.2.3/client.exe','/downloads/client/1.2.3/client.apk?x=1']) {
  assert.equal(validate({...valid,url},'client',origin),null);
}
assert.equal(validate({...valid,sha256:'bad'},'client',origin),null);
assert.equal(validate(null,'client',origin),null);
assert.equal(validate({...valid,url:'/downloads/admin/1.2.3/admin.apk'},'admin',origin).href,origin+'/downloads/admin/1.2.3/admin.apk');
console.log('9 APK release manifest checks passed');
