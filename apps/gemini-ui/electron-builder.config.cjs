'use strict';

/**
 * Minimal, unsigned Windows packaging for the Gemini renderer. This is a
 * platform proof build, not a release-signed installer. The root legacy
 * Electron application and its builder configuration are untouched.
 */
module.exports = {
  appId: 'com.knoux.smartorganizer',
  productName: 'KNOuX SmartOrganizer',
  copyright: 'Copyright © 2026 Knoux Technologies',
  asar: true,
  electronVersion: '43.8.3',
  npmRebuild: false,
  directories: {
    // The Gemini renderer packages into its own folder so it can never
    // overwrite the root SmartOrganizer build that the CI release workflow
    // verifies at `release/win-unpacked`.
    output: '../../release/gemini',
  },
  files: [
    'dist/**/*',
    'electron/**/*',
    'shared/**/*',
    'package.json',
    '!node_modules/**/*',
  ],
  extraResources: [
    {
      from: '../../electron/windows-providers.cjs',
      to: 'native/windows-providers.cjs',
    },
    {
      from: '../../electron/windows-fs-metadata.cjs',
      to: 'native/windows-fs-metadata.cjs',
    },
    {
      from: '../../electron/advanced-local-services.cjs',
      to: 'native/advanced-local-services.cjs',
    },
    {
      from: '../../electron/studio',
      to: 'native/studio',
      filter: ['**/*.cjs'],
    },
  ],
  extraMetadata: {
    main: 'electron/main.cjs',
  },
  win: {
    target: ['dir'],
    signAndEditExecutable: false,
  },
};
