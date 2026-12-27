// Runs on the build machine after "cap add android": app icon, status bar colours, privacy and signing.
const fs = require('fs'), path = require('path'), app = 'android/app', res = app + '/src/main/res';
const edit = (f, pairs) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${f}: expected "${a}"`); s = s.replace(a, b); } fs.writeFileSync(f, s); };
const put = (f, s) => { fs.mkdirSync(path.dirname(res + '/' + f), { recursive: true }); fs.writeFileSync(res + '/' + f, '<?xml version="1.0" encoding="utf-8"?>\n' + s); };
const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const circle = (x, y, r, c) => `<path android:fillColor="${c}" android:pathData="M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0"/>`;
const mark = (line, dot, you) => `<path android:strokeColor="${line}" android:strokeWidth="4" android:pathData="M40,42H68M54,42V66"/>` + circle(40, 42, 9, dot) + circle(68, 42, 9, dot) + circle(54, 68, 10, you);
const vector = body => `<vector ${ns} android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">${body}</vector>`;

for (const d of fs.readdirSync(res)) if (d.startsWith('mipmap')) fs.rmSync(`${res}/${d}`, { recursive: true });
put('drawable/tree_mark.xml', vector(mark('#FFFFFF', '#FFFFFF', '#F2A900')));
put('drawable/ic_stat_tree.xml', `<vector ${ns} android:width="24dp" android:height="24dp" android:viewportWidth="54" android:viewportHeight="54"><group android:translateX="-27" android:translateY="-28">${mark('#FFFFFF', '#FFFFFF', '#FFFFFF')}</group></vector>`);
put('values/tree_colors.xml', '<resources><color name="tree_back">#B8135A</color></resources>');
for (const n of ['ic_launcher', 'ic_launcher_round']) {
  put(`mipmap-anydpi-v26/${n}.xml`, `<adaptive-icon ${ns}><background android:drawable="@color/tree_back"/><foreground android:drawable="@drawable/tree_mark"/></adaptive-icon>`);
  put(`mipmap/${n}.xml`, `<layer-list ${ns}><item android:drawable="@color/tree_back"/><item android:drawable="@drawable/tree_mark"/></layer-list>`);
}
// Dark clock and battery icons on our white bar, light ones in dark mode.
const bars = light => `<resources><bool name="light_bars">${light}</bool><color name="page">${light ? '#FFFFFF' : '#1A1217'}</color></resources>`;
put('values/tree_bars.xml', bars(true)); put('values-night/tree_bars.xml', bars(false));
edit(res + '/values/styles.xml', [['<item name="android:background">@null</item>', '<item name="android:background">@null</item>\n        <item name="android:windowBackground">@color/page</item>\n        <item name="android:windowLightStatusBar">@bool/light_bars</item>\n        <item name="android:statusBarColor">@color/page</item>']]);
// The app says everything stays on this phone, so do not copy it to the owner's cloud account.
edit(app + '/src/main/AndroidManifest.xml', [['android:allowBackup="true"', 'android:allowBackup="false"']]);
edit(app + '/build.gradle', [
  ['versionCode 1', `versionCode ${process.env.GITHUB_RUN_NUMBER || 1}`],
  ['buildTypes {', 'signingConfigs {\n        release {\n            storeFile file(System.getenv("KEY_FILE"))\n            storeType "PKCS12"\n            storePassword System.getenv("KEY_PASSWORD")\n            keyAlias "familytree"\n            keyPassword System.getenv("KEY_PASSWORD")\n        }\n    }\n    buildTypes {'],
  ['release {\n            minifyEnabled', 'release {\n            signingConfig signingConfigs.release\n            minifyEnabled']
]);
