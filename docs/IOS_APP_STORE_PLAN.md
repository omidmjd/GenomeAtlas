# GenomeAtlas iOS / App Store release plan

## Current implementation

- The existing Next.js app is exported as a static site for the iOS bundle.
- The export includes the bundled research snapshot, so the app's snapshot-backed
  content can work without a running copy of the user's Windows PC.
- Capacitor configuration is in `frontend/capacitor.config.ts`.
- `.github/workflows/ios-simulator.yml` uses a GitHub-hosted macOS runner to
  generate and compile an unsigned iOS Simulator app. It does not require the
  project owner to own a Mac.

## What this first workflow does not do

The workflow creates a simulator build for engineering checks only. It does
not create an App Store-ready IPA, sign the app, upload to App Store Connect,
or submit the app for review. Those steps require Apple Developer Program
membership and signing credentials controlled by the account holder.

## Release gates

1. Confirm the static export builds and the iOS simulator build succeeds.
2. Test navigation, search, knowledge graphs, chromosome views, accessibility,
   external links, offline behaviour, and small-screen layouts.
3. Add and test meaningful native value (for example, reliable offline access
   to the bundled evidence snapshot, native share/export, and native navigation)
   rather than submitting a thin website wrapper.
4. Complete the privacy inventory for all data sources, analytics, and any
   third-party SDKs; prepare the privacy policy and App Store privacy answers.
5. The owner creates or uses an Apple Account and enrolls in the Apple Developer
   Program. Never put Apple passwords, certificates, or private keys in source.
6. Configure App Store signing and App Store Connect upload through protected
   GitHub Actions secrets, or use a trusted Mac for the final archive/upload.
7. Prepare App Store screenshots, description, support URL, privacy-policy URL,
   age rating, export-compliance answers, and App Review notes.
8. Upload to TestFlight, test on real iPhones, then submit to App Review.

## Identifiers

- Display name: GenomeAtlas
- Bundle identifier: com.genomeatlas.app
- Category candidate: Medical or Education (confirm after final feature scope)
- Product positioning: research and education; not a medical device and not
  intended to provide individual diagnosis or treatment recommendations.

## Important

Do not claim App Store availability until Apple has approved the app and the
store listing is live. Do not publish signing secrets in repository files,
issues, screenshots, or chat.
