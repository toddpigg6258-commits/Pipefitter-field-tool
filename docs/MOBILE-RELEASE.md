# Pipefitter Field Tool — MSN Ventures LLC

This branch contains the iOS and Android app projects. It is a development build,
not a published App Store or Google Play release. The existing GitHub Pages site
continues to deploy from `pages-test`.

## App identity

- Display name: Pipefitter Field Tool
- Organization: MSN Ventures LLC (owner supplied)
- Proposed bundle/application ID: `com.msnventures.pipefitterfieldtool`
- Version: 1.0.0; initial build number/version code: 1
- No login, advertising, subscriptions or payments added.
- Confirm the identifier before registering it. Do not change it after release.

## Build and test

Use Node 22+, then:

```sh
npm ci
npm run mobile:sync
npm run test:mobile
npx tsc --noEmit
```

The web build is still `npm run build`. The mobile build uses `dist-mobile` and
loads the bundled app directly. It does not need the hosted site at launch.
All existing calculators, ISO workspace, reference tables, 69-page manual and
Creator photo are included. Online reference websites still require internet.

Android: open `android` in Android Studio 2025.2.1+ with SDK 36/JDK 21, or run
`cd android && bash gradlew assembleDebug`. Install the debug APK on a test device.
For Play, build a signed Android App Bundle using a protected upload key and Play
App Signing. No signing keys are created or committed by this project.

iOS: use macOS with Xcode 26+, run `npm run mobile:sync`, then open
`ios/App/App.xcodeproj`. Select the verified organization's development team,
register the bundle ID, choose a real-device target, archive and distribute through
App Store Connect/TestFlight. Swift packages resolve during the Xcode build.

`Mobile build checks` in GitHub Actions produces an Android test APK, an unsigned
Android App Bundle, and an unsigned iOS simulator app. The simulator ZIP cannot be
installed on an iPhone or submitted to Apple. These checks require no store account.

## Native behavior

- Photo buttons use the native camera/system photo picker, on request only.
- Drawing exports and the bundled PDF use the native share sheet and private cache.
- Old cache exports are removed on a later launch after 24 hours.
- External references open a native browser view; the field guide stays inside the app.
- Android back returns to the calculator, then minimizes the app.
- Calculations/drawings use the existing device-local storage. Website data does not
  automatically migrate into the installed app. Export drawings before uninstalling.
- iOS permission descriptions and the Filesystem required-reason privacy manifest
  are included. Android does not request broad photo-library/storage access.

## Required owner setup before store submission

1. Complete/confirm Alabama formation of MSN Ventures LLC. A reserved name alone
   is not an incorporated legal entity.
2. Obtain/verify the company's D-U-N-S record; use matching legal name and address
   in Apple, Google and Dun & Bradstreet records.
3. Enroll as an **organization** in both developer programs. The owner must complete
   identity checks, agreements and payments directly; do not put credentials in git.
4. Supply the public support email, company website, support URL and a hosted final
   privacy-policy URL. Review `PRIVACY-DRAFT.md` before publishing it.
5. Choose free vs paid distribution. No price or in-app purchase is configured.
6. Approve the initial pipe icon and listing text; capture screenshots from tested
   iPhone/iPad and Android builds. Complete age ratings and store privacy forms.
7. Review technical reference accuracy and rights to all included photos, diagrams,
   references and manuals before a commercial release.
8. Complete the device checks below, then sign and upload for store review.

## Device acceptance checklist — still required

- First launch in airplane mode: calculator, layout tools, reference tables, guide
  and Creator photo work; no blank startup/remote-site dependency.
- Confirm fractions, offsets, takeoffs and representative calculations against known results.
- Draw/edit/save an ISO, force-close and reopen, and check retained geometry.
- Grant/deny/cancel camera access and limited photo selection; verify photo orientation.
- Export a drawing with and without a photo to Files/Photos/another app.
- Open/share the bundled PDF without internet. Check all six new guide topics.
- Return from an external website; test Android back and iOS browser dismissal.
- Check small phones, notches, rotation, tablets, keyboard and larger accessibility text.
- Test install/update without losing stored drawings. Website storage is separate.
- Review final signed builds' permissions, privacy manifests and privacy disclosures.

## Official setup references

- Apple organization enrollment and $99/year membership: https://developer.apple.com/programs/enroll/
- Apple D-U-N-S guidance: https://developer.apple.com/support/D-U-N-S/
- Google Play enrollment: https://support.google.com/googleplay/android-developer/answer/6112435
- Google organization identity requirements: https://support.google.com/googleplay/android-developer/answer/13628312
- Capacitor environment: https://capacitorjs.com/docs/getting-started/environment-setup
- Apple review rules: https://developer.apple.com/app-store/review/guidelines/

Store approval is a separate review decision, not guaranteed by a successful build.

## Codemagic setup from iPhone

Choose branch `mobile-store-prep`, then **Check for configuration files**.
Select **iOS build check - no Apple signing needed**. This workflow compiles
an unsigned simulator app; it does not upload to Apple and cannot be installed
on an iPhone. The project currently includes template launcher artwork, which
must be replaced before the store release.

After the first successful compile, connect an App Store Connect API key in
Codemagic's team integration settings and configure Apple Distribution signing.
Keep private keys in Codemagic's secure settings, never in this repository or chat.
A separate signed TestFlight workflow will be added after that setup is confirmed.
