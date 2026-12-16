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

// CocoaPods trunk is read-only, so load the Fingerprint-iOS podspec from its git tag.
// Use `:podspec`, not `:git`: the xcframework is in the podspec's zip source, not in the repo.
// The version is the lower bound in Package.swift, which RNFingerprint.podspec also reads.
// https://blog.cocoapods.org/CocoaPods-Specs-Repo/
function fingerprintIosPod(): string {
  const packageSwift = readFileSync(join(__dirname, '..', '..', 'Package.swift'), 'utf8')
  const version = /\.upToNextMinor\(\s*from:\s*"([\d.]+)"\s*\)/m.exec(packageSwift)?.[1]
  if (version === undefined) {
    throw new Error('Could not read the Fingerprint-iOS version from Package.swift')
  }
  return `pod 'Fingerprint-iOS', :podspec => 'https://raw.githubusercontent.com/fingerprintjs/fingerprint-ios/${version}/Fingerprint-iOS.podspec'`
}

const EXISTING_POD_REGEX = /^([ \t]*)pod\s+['"]Fingerprint-iOS['"].*$/m

export function updatePodfileContents(contents: string, podLine = fingerprintIosPod()): string {
  if (EXISTING_POD_REGEX.test(contents)) {
    return contents.replace(EXISTING_POD_REGEX, (_line, indent: string) => `${indent}${podLine}`)
  }
  return contents.replace(/^([ \t]*)use_expo_modules!.*$/m, (line, indent: string) => `${line}\n${indent}${podLine}`)
}

const withFingerprintIosPod: ConfigPlugin = (config) =>
  withPodfile(config, (config) => {
    config.modResults.contents = updatePodfileContents(config.modResults.contents)
    return config
  })

const withFingerprint: ConfigPlugin = (config) => withPlugins(config, [withFingerprintMavenRepo, withFingerprintIosPod])

export default withFingerprint
