import { Request, Response, NextFunction } from "express";
import companyProfile from "../../model/companyProfile";

class companyProfileController {
  async getProfile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const profile = await companyProfile.findOne();
      res.status(200).json({ success: true, data: profile ?? null });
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
      const profile = await companyProfile.findOne().select(
        "allowLearnerRegistration schoolName logo",
      );
      res.status(200).json({
        success: true,
        data: {
          // No profile saved yet — default to registration allowed so a
          // fresh install isn't accidentally locked out before setup.
          allowLearnerRegistration: profile?.allowLearnerRegistration ?? true,
          schoolName: profile?.schoolName ?? "",
          logo: profile?.logo ?? "",
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // There is only ever one company profile document — this always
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
      } = req.body;

      if (!schoolName?.trim()) {
        res.status(400).json({
          success: false,
          message: "School / institute name is required",
        });
        return;
      }

      const profile = await companyProfile.findOneAndUpdate(
        {},
        {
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
          updatedBy: req.user?.id,
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      );

      res.status(200).json({ success: true, data: profile });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new companyProfileController();
