import { updatePodfileContents } from '../plugin/src/withFingerprint'

const pod = (version: string) =>
  `pod 'Fingerprint-iOS', :podspec => 'https://raw.githubusercontent.com/fingerprintjs/fingerprint-ios/${version}/Fingerprint-iOS.podspec'`

const PODFILE = `target 'App' do
  use_expo_modules!
  config = use_native_modules!
end
`

describe('updatePodfileContents', () => {
  it('adds the pod after use_expo_modules!', () => {
    expect(updatePodfileContents(PODFILE, pod('4.4.0'))).toBe(`target 'App' do
  use_expo_modules!
  ${pod('4.4.0')}
  config = use_native_modules!
end
`)
  })

  it('is idempotent', () => {
    const once = updatePodfileContents(PODFILE, pod('4.4.0'))
    expect(updatePodfileContents(once, pod('4.4.0'))).toBe(once)
  })

  it('replaces an older version in place', () => {
    const old = updatePodfileContents(PODFILE, pod('4.4.0'))
    expect(updatePodfileContents(old, pod('4.5.0'))).toBe(updatePodfileContents(PODFILE, pod('4.5.0')))
  })

  it('replaces a double-quoted pod line', () => {
    const quoted = PODFILE.replace('  config', '  pod "Fingerprint-iOS", "4.3.0"\n  config')
    const result = updatePodfileContents(quoted, pod('4.4.0'))
    expect(result.match(/pod ['"]Fingerprint-iOS/g)).toHaveLength(1)
    expect(result).toContain(`  ${pod('4.4.0')}`)
  })

  it('reads the default version from Package.swift', () => {
    expect(updatePodfileContents(PODFILE)).toMatch(/fingerprint-ios\/\d+\.\d+\.\d+\/Fingerprint-iOS\.podspec/)
  })
})
