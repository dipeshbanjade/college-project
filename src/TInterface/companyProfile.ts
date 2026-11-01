import { Document, Types } from "mongoose";

// The whole company/institute profile — always exactly one document
// (see model/companyProfile.ts, which enforces that with an upsert-only
// save). Split across three tabs on the frontend: basic info, settings
// (mail/LLM keys), and legal/guidance documents — mirrored here as
// grouped fields so the shape stays easy to follow.
export interface ICompanyProfile extends Document {
  // Basic information
  logo: string;
  schoolName: string;
  tagline?: string;
  establishedDate?: Date;
  registrationNumber?: string;
  email?: string;
  phoneNumber?: string;
  landlineNumber?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;

  // Settings — integration keys
  gmailAddress?: string;
  gmailAppPassword?: string;
  llmProvider?: string;
  llmApiKey?: string;
  additionalSettings?: { key: string; value: string }[];

  // Legal / guidance documents (rich text HTML)
  termsAndConditions?: string;
  privacyPolicy?: string;
  guidance?: string;

  // Platform behavior toggles
  allowLearnerRegistration: boolean;

  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
