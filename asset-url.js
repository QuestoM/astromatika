// Stylesheets, workers and worklets that a game asks for at run time.
// The release build publishes them under a name that contains their content
// hash and lists those names in AstroAssets. The source tree uses the plain file.
export const assetUrl = name => new URL('./' + (globalThis.AstroAssets?.[name] || name), import.meta.url);
