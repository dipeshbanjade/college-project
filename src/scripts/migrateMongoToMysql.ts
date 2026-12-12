// One-off data migration: copies every document out of the old MongoDB
// "elearning" database into the new MySQL schema via Prisma, remapping
// ObjectIds to the new auto-increment integer ids and flattening Mongo's
// embedded arrays into the relational child tables defined in
// prisma/schema.prisma. Safe to re-run against an empty MySQL database;
// NOT idempotent against a partially-populated one (it always inserts).
//
// Usage: npx ts-node src/scripts/migrateMongoToMysql.ts
import { MongoClient, ObjectId } from "mongodb";
import prisma from "../db/prismaClient";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const MONGO_DB = process.env.MONGO_DB || "elearning";

const idOf = (v: unknown): string | undefined =>
  v === null || v === undefined ? undefined : (v as ObjectId).toString();

const dateOf = (v: unknown): Date | undefined =>
  v ? new Date(v as string) : undefined;

async function main() {
  const mongo = new MongoClient(MONGO_URI);
  await mongo.connect();
  const db = mongo.db(MONGO_DB);
  console.log(`Connected to Mongo db "${MONGO_DB}", migrating into MySQL...`);

  const userIds = new Map<string, number>();
  const categoryIds = new Map<string, number>();
  const subCategoryIds = new Map<string, number>();
  const subjectIds = new Map<string, number>();
  const subSubCategoryIds = new Map<string, number>();
  const chapterIds = new Map<string, number>();
  // key: `${oldChapterId}:${embeddedAssignmentId}`
  const chapterAssignmentIds = new Map<string, number>();
  // key: `${oldChapterId}:${embeddedPracticeId}`
  const chapterPracticeIds = new Map<string, number>();
  const examTemplateIds = new Map<string, number>();

  // -------------------------------------------------------------------
  // 1. Users (catId/subcatId/subsubCatId patched in step 6, after the
  //    category tree exists)
  // -------------------------------------------------------------------
  const users = await db.collection("users").find().toArray();
  for (const u of users) {
    const created = await prisma.user.create({
      data: {
        fullname: u.fullname ?? "",
        username: (u.username ?? "").toLowerCase(),
        password: u.password ?? "",
        phoneNo: u.phoneNo ?? null,
        userRole: u.userRole ?? "user",
        loginStep: u.loginStep ?? 1,
        isActive: u.isActive ?? true,
        isDeleted: u.isDeleted ?? false,
        isApproved: u.isApproved ?? false,
        deviceId: u.deviceId ?? null,
        registrationIp: u.registrationIp ?? null,
        resetPasswordToken: u.resetPasswordToken ?? null,
        resetPasswordExpire: dateOf(u.resetPasswordExpire) ?? null,
        createdAt: dateOf(u.createdAt) ?? new Date(),
        updatedAt: dateOf(u.updatedAt) ?? new Date(),
      },
    });
    userIds.set(u._id.toString(), created.id);

    for (const pic of u.profilePic ?? []) {
      await prisma.userProfilePic.create({
        data: {
          userId: created.id,
          publicId: pic.public_id ?? null,
          url: pic.url ?? null,
        },
      });
    }
  }
  console.log(`Users: ${users.length}`);

  // -------------------------------------------------------------------
  // 2. Categories (createdBy is a free-text name, not a relation)
  // -------------------------------------------------------------------
  const categories = await db.collection("categories").find().toArray();
  for (const c of categories) {
    const created = await prisma.category.create({
      data: {
        name: c.name,
        description: c.description ?? null,
        createdBy: c.createdBy ?? null,
        thumbnailPublicId: c.thumbnail?.public_id ?? null,
        thumbnailUrl: c.thumbnail?.url ?? null,
        isActive: c.isActive ?? true,
        isDeleted: c.isDeleted ?? false,
        createdAt: dateOf(c.createdAt) ?? new Date(),
        updatedAt: dateOf(c.updatedAt) ?? new Date(),
      },
    });
    categoryIds.set(c._id.toString(), created.id);
  }
  console.log(`Categories: ${categories.length}`);

  // -------------------------------------------------------------------
  // 3. Subjects (no deps; old field is "isDelete", new column is "isDeleted")
  // -------------------------------------------------------------------
  const subjects = await db.collection("subjects").find().toArray();
  for (const s of subjects) {
    const created = await prisma.subject.create({
      data: {
        subjectName: s.subjectName,
        createdBy: s.createdBy ?? null,
        isActive: s.isActive ?? true,
        isDeleted: s.isDelete ?? false,
        createdAt: dateOf(s.createdAt) ?? new Date(),
        updatedAt: dateOf(s.updatedAt) ?? new Date(),
      },
    });
    subjectIds.set(s._id.toString(), created.id);
  }
  console.log(`Subjects: ${subjects.length}`);

  // -------------------------------------------------------------------
  // 4. SubCategories (needs users + categories)
  // -------------------------------------------------------------------
  const subCategories = await db.collection("subcategories").find().toArray();
  for (const sc of subCategories) {
    const createdBy = userIds.get(idOf(sc.createdBy) ?? "");
    if (!createdBy) {
      console.warn(`SubCategory ${sc._id}: unknown creator, skipping`);
      continue;
    }
    const created = await prisma.subCategory.create({
      data: {
        name: sc.name,
        description: sc.description ?? null,
        thumbnailPublicId: sc.thumbnail?.public_id ?? null,
        thumbnailUrl: sc.thumbnail?.url ?? null,
        isActive: sc.isActive ?? true,
        isDeleted: sc.isDeleted ?? false,
        createdBy,
        categoryId: sc.categoryId
          ? categoryIds.get(idOf(sc.categoryId)!) ?? null
          : null,
        createdAt: dateOf(sc.createdAt) ?? new Date(),
        updatedAt: dateOf(sc.updatedAt) ?? new Date(),
      },
    });
    subCategoryIds.set(sc._id.toString(), created.id);
  }
  console.log(`SubCategories: ${subCategories.length}`);

  // -------------------------------------------------------------------
  // 5. SubSubCategories (needs subjects + users + categories + subCategories)
  // -------------------------------------------------------------------
  const subSubCategories = await db
    .collection("subsubcategories")
    .find()
    .toArray();
  for (const ssc of subSubCategories) {
    const subjectId = subjectIds.get(idOf(ssc.subjectId) ?? "");
    const createdBy = userIds.get(idOf(ssc.createdBy) ?? "");
    const categoryId = categoryIds.get(idOf(ssc.categoryId) ?? "");
    const subCategoryId = subCategoryIds.get(idOf(ssc.subCategoryId) ?? "");
    if (!subjectId || !createdBy || !categoryId || !subCategoryId) {
      console.warn(`SubSubCategory ${ssc._id}: missing dependency, skipping`);
      continue;
    }
    const created = await prisma.subSubCategory.create({
      data: {
        name: ssc.name ?? null,
        description: ssc.description ?? null,
        thumbnailPublicId: ssc.thumbnail?.public_id ?? null,
        thumbnailUrl: ssc.thumbnail?.url ?? null,
        isActive: ssc.isActive ?? true,
        isDeleted: ssc.isDeleted ?? false,
        subjectId,
        createdBy,
        categoryId,
        subCategoryId,
        createdAt: dateOf(ssc.createdAt) ?? new Date(),
        updatedAt: dateOf(ssc.updatedAt) ?? new Date(),
      },
    });
    subSubCategoryIds.set(ssc._id.toString(), created.id);
  }
  console.log(`SubSubCategories: ${subSubCategories.length}`);

  // -------------------------------------------------------------------
  // 6. Patch users with catId/subcatId + explode subsubCatId[] into the
  //    UserSubSubCategory join table
  // -------------------------------------------------------------------
  for (const u of users) {
    const newUserId = userIds.get(u._id.toString())!;
    await prisma.user.update({
      where: { id: newUserId },
      data: {
        catId: u.catId ? categoryIds.get(idOf(u.catId)!) ?? null : null,
        subcatId: u.subcatId
          ? subCategoryIds.get(idOf(u.subcatId)!) ?? null
          : null,
      },
    });
    const subsubCatIds = Array.isArray(u.subsubCatId)
      ? u.subsubCatId
      : u.subsubCatId
        ? [u.subsubCatId]
        : [];
    for (const ssid of subsubCatIds) {
      const subSubCategoryId = subSubCategoryIds.get(idOf(ssid) ?? "");
      if (!subSubCategoryId) continue;
      await prisma.userSubSubCategory.create({
        data: { userId: newUserId, subSubCategoryId },
      });
    }
  }

  // -------------------------------------------------------------------
  // 7. Chapters + embedded content/pdf/video/assignment/practice(+options)
  // -------------------------------------------------------------------
  const chapters = await db.collection("chapters").find().toArray();
  for (const ch of chapters) {
    const createdBy = userIds.get(idOf(ch.createdBy) ?? "");
    const categoryId = categoryIds.get(idOf(ch.categoryId) ?? "");
    const subCategoryId = subCategoryIds.get(idOf(ch.subCategoryId) ?? "");
    if (!createdBy || !categoryId || !subCategoryId) {
      console.warn(`Chapter ${ch._id}: missing dependency, skipping`);
      continue;
    }
    const created = await prisma.chapter.create({
      data: {
        chapterTitle: ch.chapterTitle,
        chapterDesc: ch.chapterDesc ?? null,
        chapterThumbnail: ch.chapterThumbnail ?? null,
        orderColumn: ch.orderColumn ?? null,
        isActive: ch.isActive ?? true,
        isDeleted: ch.isDeleted ?? false,
        isEnable: ch.isEnable ?? true,
        createdBy,
        categoryId,
        subCategoryId,
        subSubCategoryId: ch.subSubCategoryId
          ? subSubCategoryIds.get(idOf(ch.subSubCategoryId)!) ?? null
          : null,
        createdAt: dateOf(ch.createdAt) ?? new Date(),
        updatedAt: dateOf(ch.updatedAt) ?? new Date(),
      },
    });
    chapterIds.set(ch._id.toString(), created.id);

    for (const content of ch.chapterContent ?? []) {
      await prisma.chapterContent.create({
        data: {
          chapterId: created.id,
          title: content.title,
          content: content.content ?? null,
        },
      });
    }
    for (const pdf of ch.chapterPdf ?? []) {
      await prisma.chapterPdf.create({
        data: {
          chapterId: created.id,
          title: pdf.title ?? null,
          filePublicId: pdf.file?.public_id ?? null,
          fileUrl: pdf.file?.url ?? null,
        },
      });
    }
    for (const video of ch.chapterVideo ?? []) {
      await prisma.chapterVideo.create({
        data: {
          chapterId: created.id,
          title: video.title ?? null,
          videoLinkPublicId: video.videoLink?.public_id ?? null,
          videoLinkUrl: video.videoLink?.url ?? null,
          order: video.order ?? null,
        },
      });
    }
    for (const assignment of ch.chapterAssignment ?? []) {
      const createdAssignment = await prisma.chapterAssignment.create({
        data: {
          chapterId: created.id,
          title: assignment.title ?? null,
          hint: assignment.hint ?? null,
          deadline: dateOf(assignment.deadline) ?? null,
        },
      });
      const oldAssignmentId = idOf(assignment._id);
      if (oldAssignmentId) {
        chapterAssignmentIds.set(
          `${ch._id.toString()}:${oldAssignmentId}`,
          createdAssignment.id,
        );
      }
    }
    for (const practice of ch.chapterPractice ?? []) {
      const createdPractice = await prisma.chapterPractice.create({
        data: {
          chapterId: created.id,
          question: practice.question ?? null,
          answer: practice.answer ?? null,
        },
      });
      const oldPracticeId = idOf(practice._id);
      if (oldPracticeId) {
        chapterPracticeIds.set(
          `${ch._id.toString()}:${oldPracticeId}`,
          createdPractice.id,
        );
      }
      let order = 0;
      for (const optionText of practice.option ?? []) {
        await prisma.chapterPracticeOption.create({
          data: {
            practiceId: createdPractice.id,
            optionText,
            order: order++,
          },
        });
      }
    }
  }
  console.log(`Chapters: ${chapters.length}`);

  // -------------------------------------------------------------------
  // 8. TeacherSubject + TeacherSubjectLevel
  // -------------------------------------------------------------------
  const teacherSubjects = await db.collection("teachersubjects").find().toArray();
  for (const ts of teacherSubjects) {
    const categoryId = categoryIds.get(idOf(ts.categoryId) ?? "");
    if (!categoryId) {
      console.warn(`TeacherSubject ${ts._id}: missing category, skipping`);
      continue;
    }
    const created = await prisma.teacherSubject.create({
      data: {
        isActive: ts.isActive ?? true,
        userId: ts.userId ? userIds.get(idOf(ts.userId)!) ?? null : null,
        categoryId,
        createdAt: dateOf(ts.createdAt) ?? new Date(),
        updatedAt: dateOf(ts.updatedAt) ?? new Date(),
      },
    });
    for (const level of ts.teachingLevelSubject ?? []) {
      await prisma.teacherSubjectLevel.create({
        data: {
          teacherSubjectId: created.id,
          subCategoryId: level.subcategoryId
            ? subCategoryIds.get(idOf(level.subcategoryId)!) ?? null
            : null,
          subjectId: level.subjectId
            ? subjectIds.get(idOf(level.subjectId)!) ?? null
            : null,
        },
      });
    }
  }
  console.log(`TeacherSubjects: ${teacherSubjects.length}`);

  // -------------------------------------------------------------------
  // 9. ExamTemplate (+fields/sections)
  // -------------------------------------------------------------------
  const examTemplates = await db.collection("examtemplates").find().toArray();
  for (const et of examTemplates) {
    const createdBy = userIds.get(idOf(et.createdBy) ?? "");
    if (!createdBy) {
      console.warn(`ExamTemplate ${et._id}: missing creator, skipping`);
      continue;
    }
    const created = await prisma.examTemplate.create({
      data: {
        name: et.name,
        isDeleted: et.isDeleted ?? false,
        createdBy,
        createdAt: dateOf(et.createdAt) ?? new Date(),
        updatedAt: dateOf(et.updatedAt) ?? new Date(),
      },
    });
    examTemplateIds.set(et._id.toString(), created.id);

    for (const field of et.fields ?? []) {
      await prisma.examTemplateField.create({
        data: {
          templateId: created.id,
          fieldId: field.fieldId,
          type: field.type,
          label: field.label ?? "",
          value: field.value ?? null,
          x: field.x ?? 0,
          y: field.y ?? 0,
          width: field.width ?? 20,
          height: field.height ?? 8,
          fontSize: field.fontSize ?? 16,
          textAlign: field.textAlign ?? "center",
        },
      });
    }
    for (const section of et.sections ?? []) {
      await prisma.examTemplateSection.create({
        data: {
          templateId: created.id,
          sectionId: section.sectionId,
          title: section.title,
          numQuestions: section.numQuestions,
          marksPerQuestion: section.marksPerQuestion,
        },
      });
    }
  }
  console.log(`ExamTemplates: ${examTemplates.length}`);

  // -------------------------------------------------------------------
  // 10. ExamPaper (+headerFields/sections/questions/options)
  // -------------------------------------------------------------------
  const examPapers = await db.collection("exampapers").find().toArray();
  for (const ep of examPapers) {
    const categoryId = categoryIds.get(idOf(ep.categoryId) ?? "");
    const subCategoryId = subCategoryIds.get(idOf(ep.subCategoryId) ?? "");
    const subSubCategoryId = subSubCategoryIds.get(idOf(ep.subSubCategoryId) ?? "");
    const templateId = examTemplateIds.get(idOf(ep.templateId) ?? "");
    const createdBy = userIds.get(idOf(ep.createdBy) ?? "");
    if (!categoryId || !subCategoryId || !subSubCategoryId || !templateId || !createdBy) {
      console.warn(`ExamPaper ${ep._id}: missing dependency, skipping`);
      continue;
    }
    const created = await prisma.examPaper.create({
      data: {
        title: ep.title,
        status: ep.status ?? "draft",
        isDeleted: ep.isDeleted ?? false,
        categoryId,
        subCategoryId,
        subSubCategoryId,
        templateId,
        createdBy,
        createdAt: dateOf(ep.createdAt) ?? new Date(),
        updatedAt: dateOf(ep.updatedAt) ?? new Date(),
      },
    });

    for (const field of ep.headerFields ?? []) {
      await prisma.examPaperHeaderField.create({
        data: {
          paperId: created.id,
          fieldId: field.fieldId,
          type: field.type,
          label: field.label ?? "",
          value: field.value ?? null,
          x: field.x ?? 0,
          y: field.y ?? 0,
          width: field.width ?? 20,
          height: field.height ?? 8,
          fontSize: field.fontSize ?? 16,
          textAlign: field.textAlign ?? "center",
        },
      });
    }
    for (const section of ep.sections ?? []) {
      const createdSection = await prisma.examPaperSection.create({
        data: {
          paperId: created.id,
          sectionId: section.sectionId,
          title: section.title,
          numQuestions: section.numQuestions,
          marksPerQuestion: section.marksPerQuestion,
        },
      });
      for (const question of section.questions ?? []) {
        let sourceQuestionId: number | undefined;
        if (question.sourceQuestionId) {
          // sourceQuestionId pointed at an embedded chapterPractice subdoc;
          // search across every migrated chapter's practice ids for a match
          for (const [key, newId] of chapterPracticeIds) {
            if (key.endsWith(`:${idOf(question.sourceQuestionId)}`)) {
              sourceQuestionId = newId;
              break;
            }
          }
        }
        const createdQuestion = await prisma.examPaperQuestion.create({
          data: {
            sectionId: createdSection.id,
            questionId: question.questionId,
            text: question.text ?? null,
            answer: question.answer ?? null,
            sourceQuestionId: sourceQuestionId ?? null,
          },
        });
        let order = 0;
        for (const optionText of question.options ?? []) {
          await prisma.examPaperQuestionOption.create({
            data: {
              questionId: createdQuestion.id,
              optionText,
              order: order++,
            },
          });
        }
      }
    }
  }
  console.log(`ExamPapers: ${examPapers.length}`);

  // -------------------------------------------------------------------
  // 11. Notices
  // -------------------------------------------------------------------
  const notices = await db.collection("notices").find().toArray();
  for (const n of notices) {
    const createdBy = userIds.get(idOf(n.createdBy) ?? "");
    if (!createdBy) {
      console.warn(`Notice ${n._id}: missing creator, skipping`);
      continue;
    }
    await prisma.notice.create({
      data: {
        title: n.title,
        description: n.description,
        image: n.image ?? null,
        video: n.video ?? null,
        tag: n.tag,
        gradeId: n.gradeId ? subCategoryIds.get(idOf(n.gradeId)!) ?? null : null,
        startDate: dateOf(n.startDate) ?? null,
        endDate: dateOf(n.endDate) ?? null,
        authorName: n.authorName,
        authorRole: n.authorRole,
        isActive: n.isActive ?? true,
        createdBy,
        createdAt: dateOf(n.createdAt) ?? new Date(),
        updatedAt: dateOf(n.updatedAt) ?? new Date(),
      },
    });
  }
  console.log(`Notices: ${notices.length}`);

  // -------------------------------------------------------------------
  // 12. CompanyProfile (+additionalSettings) — normally a singleton
  // -------------------------------------------------------------------
  const companyProfiles = await db.collection("companyprofiles").find().toArray();
  for (const cp of companyProfiles) {
    const created = await prisma.companyProfile.create({
      data: {
        logo: cp.logo ?? "",
        schoolName: cp.schoolName ?? "",
        tagline: cp.tagline ?? "",
        establishedDate: dateOf(cp.establishedDate) ?? null,
        registrationNumber: cp.registrationNumber ?? "",
        email: cp.email ?? "",
        phoneNumber: cp.phoneNumber ?? "",
        landlineNumber: cp.landlineNumber ?? "",
        website: cp.website ?? "",
        address: cp.address ?? "",
        city: cp.city ?? "",
        state: cp.state ?? "",
        country: cp.country ?? "",
        postalCode: cp.postalCode ?? "",
        gmailAddress: cp.gmailAddress ?? "",
        gmailAppPassword: cp.gmailAppPassword ?? "",
        llmProvider: cp.llmProvider ?? "",
        llmApiKey: cp.llmApiKey ?? "",
        termsAndConditions: cp.termsAndConditions ?? "",
        privacyPolicy: cp.privacyPolicy ?? "",
        guidance: cp.guidance ?? "",
        allowLearnerRegistration: cp.allowLearnerRegistration ?? true,
        updatedBy: cp.updatedBy ? userIds.get(idOf(cp.updatedBy)!) ?? null : null,
        createdAt: dateOf(cp.createdAt) ?? new Date(),
        updatedAt: dateOf(cp.updatedAt) ?? new Date(),
      },
    });
    let order = 0;
    for (const setting of cp.additionalSettings ?? []) {
      await prisma.companyProfileSetting.create({
        data: {
          companyProfileId: created.id,
          settingKey: setting.key ?? null,
          settingValue: setting.value ?? null,
          order: order++,
        },
      });
    }
  }
  console.log(`CompanyProfiles: ${companyProfiles.length}`);

  // -------------------------------------------------------------------
  // 13. AssignmentSubmission (assignmentId pointed at an embedded
  //     chapterAssignment subdoc, resolved via chapterId + embedded id)
  // -------------------------------------------------------------------
  const submissions = await db.collection("assignmentsubmissions").find().toArray();
  let skippedSubmissions = 0;
  for (const sub of submissions) {
    const userId = userIds.get(idOf(sub.userId) ?? "");
    const chapterId = chapterIds.get(idOf(sub.chapterId) ?? "");
    const assignmentId = chapterId
      ? chapterAssignmentIds.get(`${idOf(sub.chapterId)}:${idOf(sub.assignmentId)}`)
      : undefined;
    if (!userId || !chapterId || !assignmentId) {
      skippedSubmissions++;
      continue;
    }
    await prisma.assignmentSubmission.create({
      data: {
        userId,
        chapterId,
        assignmentId,
        answerText: sub.answerText,
        submittedAt: dateOf(sub.submittedAt) ?? new Date(),
        createdAt: dateOf(sub.createdAt) ?? new Date(),
        updatedAt: dateOf(sub.updatedAt) ?? new Date(),
      },
    });
  }
  console.log(`AssignmentSubmissions: ${submissions.length} (${skippedSubmissions} skipped)`);

  // -------------------------------------------------------------------
  // 14. UserCurrentAssign -> TeacherAssignment + AssignMenuCategory/Grade/Subject
  // -------------------------------------------------------------------
  const userCurrentAssigns = await db.collection("usercurrentassigns").find().toArray();
  for (const uca of userCurrentAssigns) {
    const userId = userIds.get(idOf(uca.userId) ?? "");
    if (!userId) {
      console.warn(`UserCurrentAssign ${uca._id}: missing user, skipping`);
      continue;
    }
    const createdAssignment = await prisma.teacherAssignment.create({
      data: {
        userId,
        currentActive: uca.currentActive ?? true,
        createdAt: dateOf(uca.createdAt) ?? new Date(),
        updatedAt: dateOf(uca.updatedAt) ?? new Date(),
      },
    });
    for (const cat of uca.assignMenu ?? []) {
      const categoryId = categoryIds.get(idOf(cat.categoryId) ?? "");
      if (!categoryId) continue;
      const createdCat = await prisma.assignMenuCategory.create({
        data: {
          teacherAssignmentId: createdAssignment.id,
          categoryName: cat.categoryName,
          isActive: cat.isActive ?? true,
          categoryId,
        },
      });
      for (const sub of cat.submenu ?? []) {
        const subCatId = subCategoryIds.get(idOf(sub.subCatId) ?? "");
        if (!subCatId) continue;
        const createdGrade = await prisma.assignMenuGrade.create({
          data: {
            assignMenuCategoryId: createdCat.id,
            subCatName: sub.subCatName,
            isActive: sub.isActive ?? true,
            subCatId,
          },
        });
        for (const subj of sub.subjectMenu ?? []) {
          const subsubCatId = subSubCategoryIds.get(idOf(subj.subsubCatId) ?? "");
          if (!subsubCatId) continue;
          await prisma.assignMenuSubject.create({
            data: {
              assignMenuGradeId: createdGrade.id,
              subsubcatName: subj.subsubcatName,
              isActive: subj.isActive ?? true,
              subsubCatId,
            },
          });
        }
      }
    }
  }
  console.log(`UserCurrentAssigns: ${userCurrentAssigns.length}`);

  await mongo.close();
  await prisma.$disconnect();
  console.log("Migration complete.");
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
