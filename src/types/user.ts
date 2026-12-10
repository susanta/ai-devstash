/** Display data for the signed-in user. Never includes tokens. */
export interface SessionUser {
  name: string | null;
  email: string | null;
  image: string | null;
  isPro: boolean;
}
