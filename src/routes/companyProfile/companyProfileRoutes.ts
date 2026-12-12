import express from "express";
const router = express.Router();
import isAuthenticated, { authorize } from "../../middleware/auth";
import companyProfileController from "../../controller/companyProfile/companyProfileController";
import googleMeetConnectionController from "../../controller/companyProfile/googleMeetConnectionController";

// The full profile carries sensitive settings (Gmail app password, LLM
// API key) alongside the public-facing institute details, so read/write
// of the whole thing is kept behind the sup role.
router.get(
  "/",
  isAuthenticated,
  authorize("sup"),
  companyProfileController.getProfile,
);
router.put(
  "/",
  isAuthenticated,
  authorize("sup"),
  companyProfileController.saveProfile,
);

// Unauthenticated — just the registration toggle + basic branding, for
// the public register page to check before showing its form.
router.get("/public", companyProfileController.getPublicSettings);

router.get(
  "/google/connect-url",
  isAuthenticated,
  authorize("sup"),
  googleMeetConnectionController.getConnectUrl,
);
// Unauthenticated — Google's redirect back here carries no Authorization
// header, only the signed `state` param issued by connect-url above.
router.get("/google/callback", googleMeetConnectionController.handleCallback);
router.post(
  "/google/disconnect",
  isAuthenticated,
  authorize("sup"),
  googleMeetConnectionController.disconnect,
);

export default router;
