// Root entrypoint for OpenCode V2 directory-form plugin registration.
//
// OpenCode V2 hosts (2.0.4 or later) require config plugin entries to be
// directories with an index entrypoint and reject bare file paths. npm/git
// package installs resolve via package.json `main`; this file only serves the
// directory form, an absolute path such as
// `"plugins": ["/path/to/storycraft-skills"]` (`~` is not expanded).
export { default } from './.opencode/plugins/storycraft.js';
