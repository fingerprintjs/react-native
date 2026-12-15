import { AndroidConfig, ConfigPlugin, withPlugins, withPodfile } from 'expo/config-plugins'
import { readFileSync } from 'fs'
import { join } from 'path'

const MAVEN_REPO = 'https://maven.fpregistry.io/releases'

const { createBuildGradlePropsConfigPlugin } = AndroidConfig.BuildProperties

type Repo = { url: string }

const withFingerprintMavenRepo: ConfigPlugin = createBuildGradlePropsConfigPlugin([
  {
    propName: 'android.extraMavenRepos',
    propValueGetter: (config) => {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions,@typescript-eslint/no-unsafe-member-access
      const extraMavenRepos = (config.android?.extraMavenRepos ?? []) as Repo[]

      extraMavenRepos.push({
        url: MAVEN_REPO,
      })

      return JSON.stringify(extraMavenRepos)
    },
  },
])

// CocoaPods trunk is read-only, so new Fingerprint-iOS versions are only on their git tags.
// The tag is the lower bound in Package.swift, which RNFingerprint.podspec also reads.
// https://blog.cocoapods.org/CocoaPods-Specs-Repo/
function fingerprintIosPod(): string {
  const packageSwift = readFileSync(join(__dirname, '..', '..', 'Package.swift'), 'utf8')
  const version = /\.upToNextMinor\(\s*from:\s*"([\d.]+)"\s*\)/m.exec(packageSwift)?.[1]
  if (version === undefined) {
    throw new Error('Could not read the Fingerprint-iOS version from Package.swift')
  }
  return `pod 'Fingerprint-iOS', :git => 'https://github.com/fingerprintjs/fingerprint-ios.git', :tag => '${version}'`
}

const withFingerprintIosPod: ConfigPlugin = (config) =>
  withPodfile(config, (config) => {
    const contents = config.modResults.contents
    if (!contents.includes("pod 'Fingerprint-iOS'")) {
      config.modResults.contents = contents.replace(
        /^(\s*)use_expo_modules!.*$/m,
        (line, indent: string) => `${line}\n${indent}${fingerprintIosPod()}`
      )
    }
    return config
  })

const withFingerprint: ConfigPlugin = (config) => withPlugins(config, [withFingerprintMavenRepo, withFingerprintIosPod])

export default withFingerprint
