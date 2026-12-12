import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../../db/prismaClient";
import {
  disconnectGoogleMeet,
  exchangeCodeForTokens,
  getConnectUrl,
} from "../../utils/googleClient";

const STATE_PURPOSE = "google-meet-connect";

class GoogleMeetConnectionController {
  async getConnectUrl(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const state = jwt.sign(
        { purpose: STATE_PURPOSE, sup: req.user?.id },
        process.env.JWT_SECRET as string,
        { expiresIn: "10m" },
      );
      res.status(200).json({ success: true, url: getConnectUrl(state) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // Mounted without isAuthenticated — Google's redirect back to this URL
  // carries no Authorization header, only the signed `state` we handed it.
  async handleCallback(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const frontendUrl = process.env.frontend_url || "http://localhost:3000";
    const failureRedirect = () =>
      res.redirect(`${frontendUrl}/admin/company-profile?googleMeetError=1`);

    try {
      const { code, state, error } = req.query;
      if (error || typeof code !== "string" || typeof state !== "string") {
        failureRedirect();
        return;
      }

      const decoded = jwt.verify(state, process.env.JWT_SECRET as string) as {
        purpose?: string;
      };
      if (decoded.purpose !== STATE_PURPOSE) {
        failureRedirect();
        return;
      }

      const { refreshToken, expiryDate, email } =
        await exchangeCodeForTokens(code);

      await prisma.companyProfile.upsert({
        where: { id: 1 },
        update: {
          googleMeetConnected: true,
          googleAccountEmail: email,
          googleRefreshToken: refreshToken,
          googleTokenExpiry: expiryDate ? new Date(expiryDate) : null,
        },
        create: {
          id: 1,
          schoolName: "",
          googleMeetConnected: true,
          googleAccountEmail: email,
          googleRefreshToken: refreshToken,
          googleTokenExpiry: expiryDate ? new Date(expiryDate) : null,
        },
      });

      res.redirect(`${frontendUrl}/admin/company-profile?googleMeetConnected=1`);
    } catch (error) {
      console.error("Google Meet connect callback failed:", error);
      failureRedirect();
    }
  }

  async disconnect(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await disconnectGoogleMeet();
      res.status(200).json({ success: true, message: "Google account disconnected" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new GoogleMeetConnectionController();
