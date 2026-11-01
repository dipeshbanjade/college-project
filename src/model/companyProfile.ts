import mongoose, { Schema } from "mongoose";
import { ICompanyProfile } from "../TInterface/companyProfile";

const companyProfileSchema = new Schema<ICompanyProfile>(
  {
    logo: { type: String, default: "" },
    schoolName: { type: String, default: "", trim: true },
    tagline: { type: String, default: "", trim: true },
    establishedDate: { type: Date },
    registrationNumber: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    phoneNumber: { type: String, default: "", trim: true },
    landlineNumber: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    city: { type: String, default: "", trim: true },
    state: { type: String, default: "", trim: true },
    country: { type: String, default: "", trim: true },
    postalCode: { type: String, default: "", trim: true },

    gmailAddress: { type: String, default: "", trim: true },
    gmailAppPassword: { type: String, default: "" },
    llmProvider: { type: String, default: "", trim: true },
    llmApiKey: { type: String, default: "" },
    additionalSettings: {
      type: [
        {
          key: { type: String, trim: true },
          value: { type: String },
          _id: false,
        },
      ],
      default: [],
    },

    termsAndConditions: { type: String, default: "" },
    privacyPolicy: { type: String, default: "" },
    guidance: { type: String, default: "" },

    allowLearnerRegistration: { type: Boolean, default: true },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

export default mongoose.model<ICompanyProfile>(
  "CompanyProfile",
  companyProfileSchema,
);
