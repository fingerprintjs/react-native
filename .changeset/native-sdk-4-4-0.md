---
'@fingerprint/react-native': minor
---

Updated native Fingerprint SDKs to v4.4.0 (Android and iOS). The new versions improve origin country accuracy on Android and developer tools detection on iOS. On iOS, server errors with a code the native SDK doesn't recognize now report the raw server code in `FingerprintError.code` instead of `unknown_error`, and keep their message and event ID.
