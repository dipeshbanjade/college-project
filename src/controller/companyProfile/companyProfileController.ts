import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";

// googleRefreshToken is OAuth-managed, not an admin-editable secret like the
// Gmail/LLM credentials — it must never round-trip to the browser.
const mapAdditionalSettings = (profile: any) => {
  if (!profile) return null;
  const { googleRefreshToken, ...safeProfile } = profile;
  return {
    ...safeProfile,
    additionalSettings: profile.additionalSettings.map((s: any) => ({
      key: s.settingKey,
      value: s.settingValue,
    })),
  };
};

class companyProfileController {
  async getProfile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const profile = await prisma.companyProfile.findUnique({
        where: { id: 1 },
        include: { additionalSettings: { orderBy: { order: "asc" } } },
      });
      res.status(200).json({ success: true, data: mapAdditionalSettings(profile) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // Unauthenticated — the register page needs to know whether signups
  // are open before a visitor has any account at all. Only the toggle
  // (and a couple of harmless branding fields) is exposed here, never
  // the sensitive settings from getProfile.
  async getPublicSettings(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const profile = await prisma.companyProfile.findUnique({
        where: { id: 1 },
        select: {
          allowLearnerRegistration: true,
          schoolName: true,
          tagline: true,
          logo: true,
        },
      });
      res.status(200).json({
        success: true,
        data: {
          // No profile saved yet — default to registration allowed so a
          // fresh install isn't accidentally locked out before setup.
          allowLearnerRegistration: profile?.allowLearnerRegistration ?? true,
          schoolName: profile?.schoolName ?? "",
          tagline: profile?.tagline ?? "",
          logo: profile?.logo ?? "",
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // There is only ever one company profile row (fixed id 1) — this always
  // updates it in place (creating it on the very first save) instead
  // of accepting an id, so it can never accidentally become a list.
  async saveProfile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        logo,
        schoolName,
        tagline,
        establishedDate,
        registrationNumber,
        email,
        phoneNumber,
        landlineNumber,
        website,
        address,
        city,
        state,
        country,
        postalCode,
        gmailAddress,
        gmailAppPassword,
        llmProvider,
        llmApiKey,
        additionalSettings,
        termsAndConditions,
        privacyPolicy,
        guidance,
        allowLearnerRegistration,
        restrictDeviceRegistration,
      } = req.body;

      if (!schoolName?.trim()) {
        res.status(400).json({
          success: false,
          message: "School / institute name is required",
        });
        return;
      }

      const scalarData = {
        logo,
        schoolName,
        tagline,
        establishedDate: establishedDate ? new Date(establishedDate) : undefined,
        registrationNumber,
        email,
        phoneNumber,
        landlineNumber,
        website,
        address,
        city,
        state,
        country,
        postalCode,
        gmailAddress,
        gmailAppPassword,
        llmProvider,
        llmApiKey,
        termsAndConditions,
        privacyPolicy,
        guidance,
        allowLearnerRegistration,
        restrictDeviceRegistration,
        updatedBy: req.user?.id,
      };

      const profile = await prisma.$transaction(async (tx) => {
        // Plain upsert() fails here: this Prisma version's create input for
        // an autoincrement id rejects an explicit `id`, even wrapped in
        // "unchecked" form — so check existence and branch instead. The
        // first-ever insert into an empty table still lands on id 1.
        const existingProfile = await tx.companyProfile.findUnique({
          where: { id: 1 },
        });
        if (existingProfile) {
          await tx.companyProfile.update({ where: { id: 1 }, data: scalarData });
        } else {
          await tx.companyProfile.create({ data: scalarData });
        }

        if (Array.isArray(additionalSettings)) {
          await tx.companyProfileSetting.deleteMany({
            where: { companyProfileId: 1 },
          });
          if (additionalSettings.length) {
            await tx.companyProfileSetting.createMany({
              data: additionalSettings.map((s: any, i: number) => ({
                companyProfileId: 1,
                settingKey: s.key,
                settingValue: s.value,
                order: i,
              })),
            });
          }
        }

        return tx.companyProfile.findUnique({
          where: { id: 1 },
          include: { additionalSettings: { orderBy: { order: "asc" } } },
        });
      });

      res.status(200).json({ success: true, data: mapAdditionalSettings(profile) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new companyProfileController();
