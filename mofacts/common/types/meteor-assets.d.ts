// Meteor 3 exposes only the asynchronous asset readers; @types/meteor still
// describes the retired synchronous API. Matches the pinned server boot API.
declare namespace Assets {
  function getTextAsync(assetPath: string): Promise<string>;
  function getBinaryAsync(assetPath: string): Promise<Uint8Array>;
}
