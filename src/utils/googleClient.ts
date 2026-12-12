import { google } from "googleapis";
import type { OAuth2Client } from "google-auth-library";
import prisma from "../db/prismaClient";

export const GOOGLE_MEET_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
];

export class GoogleNotConnectedError extends Error {
  constructor() {
    super("Google Meet is not connected");
  }
}

export const buildOAuth2Client = (): OAuth2Client =>
  new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

export const getConnectUrl = (state: string): string => {
  const oauth2Client = buildOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    // Force the consent screen every time so Google always issues a
    // refresh token, not just on the very first-ever authorization.
    prompt: "consent",
    scope: GOOGLE_MEET_SCOPES,
    state,
  });
};

export const exchangeCodeForTokens = async (
  code: string,
): Promise<{
  refreshToken: string;
  accessToken: string | null;
  expiryDate: number | null;
  email: string;
}> => {
  const oauth2Client = buildOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  if (!tokens.refresh_token) {
    throw new Error(
      "Google did not return a refresh token. Please try connecting again.",
    );
  }
  oauth2Client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const { data } = await oauth2.userinfo.get();

  return {
    refreshToken: tokens.refresh_token,
    accessToken: tokens.access_token ?? null,
    expiryDate: tokens.expiry_date ?? null,
    email: data.email ?? "",
  };
};

export const getAuthenticatedCalendarClient = async () => {
  const profile = await prisma.companyProfile.findUnique({
    where: { id: 1 },
  });
  if (!profile?.googleMeetConnected || !profile.googleRefreshToken) {
    throw new GoogleNotConnectedError();
  }

  const oauth2Client = buildOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: profile.googleRefreshToken });

  // googleapis refreshes the access token transparently on demand; persist
  // any rotated token/expiry back so future calls reuse it.
  oauth2Client.on("tokens", (tokens) => {
    if (!tokens.refresh_token && !tokens.expiry_date) return;
    prisma.companyProfile
      .update({
        where: { id: 1 },
        data: {
          ...(tokens.refresh_token && { googleRefreshToken: tokens.refresh_token }),
          ...(tokens.expiry_date && {
            googleTokenExpiry: new Date(tokens.expiry_date),
          }),
        },
      })
      .catch((error) => console.error("Failed to persist Google tokens:", error));
  });

  return google.calendar({ version: "v3", auth: oauth2Client });
};

export const disconnectGoogleMeet = async (): Promise<void> => {
  const profile = await prisma.companyProfile.findUnique({ where: { id: 1 } });
  if (!profile) return;

  if (profile.googleRefreshToken) {
    try {
      const oauth2Client = buildOAuth2Client();
      await oauth2Client.revokeToken(profile.googleRefreshToken);
    } catch (error) {
      // Token may already be expired/revoked on Google's side — fine either way.
      console.error("Failed to revoke Google token:", error);
    }
  }

  await prisma.companyProfile.update({
    where: { id: 1 },
    data: {
      googleMeetConnected: false,
      googleAccountEmail: "",
      googleRefreshToken: "",
      googleTokenExpiry: null,
    },
  });
};
