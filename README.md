# Family Tree

An Android app to map your family: who everyone is, how they are related, and where their lives took them. It is made for Indian families first, in English and Hindi, and it needs no login.

**[Download the app](https://github.com/hvsharma63/family-tree-app/releases/download/trial-3/family-tree.apk)** (Android 6.0 or newer, 3.6 MB) · [Website](https://hvsharma63.github.io/family-tree-app/) · [Try it in your browser](https://hvsharma63.github.io/family-tree-app/www/)

<p>
<img src="site/shots/tree.webp" width="24%" alt="Tree">
<img src="site/shots/profile.webp" width="24%" alt="Profile">
<img src="site/shots/people.webp" width="24%" alt="People and birthdays">
<img src="site/shots/map.webp" width="24%" alt="Map">
</p>

> This is a trial version. It has been tested in a browser at phone size, but not yet confirmed on real phones. Save a backup of anything you want to keep.

## What it does

- **Tree:** starts with you and grows as you add relatives. It handles remarriage, separation, adoption, half-siblings and single parents.
- **Family sides:** your father's side, your mother's side, your own family and relatives by marriage each have their own colour and Indian pattern.
- **View as:** pick who you are, and the colours and family words follow that person. The tree itself does not change.
- **How are we related?** Family words such as mama, bua or devar, each with a plain explanation, for you or any two people.
- **Profiles:** photo, dates, work, education, gotra, native village, kuldevi or kuldevta, languages and phone number.
- **Birthdays and anniversaries:** what is coming up, with optional reminders at 9 in the morning.
- **Timeline:** births, weddings, moves, studies and work, for everyone or one person.
- **Map:** where the family lived, played through the years.
- **Sharing:** a picture or PDF of the tree. You can hide the names and photos of living people.
- **Safety:** undo, change history, and backup and restore.
- **Export:** a GEDCOM file that other family tree apps can read. Photos are not included.

## Privacy

There is no account, no server, no ads and no tracking. The family you enter is stored only on your phone, and Android's cloud backup is turned off for the app. If you lose the phone you lose the tree, so save a backup from **Settings**.

## Install

1. Download the APK on your phone and open it.
2. Allow installs from your browser when Android asks.
3. Play Protect may warn you, because the app is not on the Play Store.

Trial 3 will not install over trial 2 or older, because those used temporary keys. Uninstalling deletes the family you entered, so first save a backup from **Settings** and check that you can find the file. Then uninstall the old version, install the new one and restore. Later trial versions use the same key as trial 3 and can install over it.

## How it is built

Plain HTML, CSS and JavaScript, packaged for Android with [Capacitor](https://capacitorjs.com/) 7. There is no framework and no build step for the screens.

| Path | What it holds |
|---|---|
| `www/js/model.js` | The family itself: relationships, undo, tree layout, GEDCOM |
| `www/js/kin.js` | How two people are related, and the family words |
| `www/js/app.js` | The screens and movement |
| `www/js/device.js` | Saving, sharing, reminders, picture and PDF |
| `www/js/text.js` | Every word in the app, in English and Hindi |
| `www/js/sample.js` | A made-up sample family, and places the map knows |
| `www/art/` | The patterns, drawn by `native/art.py` |
| `native/prepare.cjs` | App icon, colours, privacy and signing for the Android build |
| `index.html`, `site/` | The website |

### Run it in a browser

```sh
python -m http.server 8732 --directory www
```

Then open <http://localhost:8732>. Reminders only work in the installed app.

### Check the relationship words

```sh
node test/kin.cjs
```

### Build the APK

You need Node 20 or newer, JDK 21 and the Android SDK, and a PKCS12 signing key with the alias `familytree`.

```sh
npm install
npx cap add android
export KEY_FILE=/full/path/to/key.p12 KEY_PASSWORD=your-password
node native/prepare.cjs
cd android && ./gradlew assembleRelease
```

The APK appears in `android/app/build/outputs/apk/release/`.

## Feedback

Please [open an issue](https://github.com/hvsharma63/family-tree-app/issues) with what you expected, what happened and your phone's model. Issues are public, so leave out private family details.

## Credits

- [Anek](https://github.com/EkType/Anek) typeface by Ek Type, SIL Open Font License
- [Phosphor Icons](https://phosphoricons.com/), MIT licence
- World outline from [Apache ECharts](https://echarts.apache.org/), Apache License 2.0
- [Capacitor](https://capacitorjs.com/), MIT licence

The family shown in the app and the pictures is fictional.
