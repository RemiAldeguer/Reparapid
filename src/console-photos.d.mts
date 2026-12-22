export interface PhotoCredit {
  readonly subject: string;
  readonly author: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly source: string;
}
export const consolePhotoNames: readonly string[];
export const consolePhotoFiles: readonly string[];
export const consolePhotoCredits: readonly PhotoCredit[];
