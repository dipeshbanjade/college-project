-- DropIndex
DROP INDEX `assign_menu_categories_categoryId_fkey` ON `assign_menu_categories`;

-- DropIndex
DROP INDEX `assign_menu_grades_subCatId_fkey` ON `assign_menu_grades`;

-- DropIndex
DROP INDEX `assign_menu_subjects_subsubCatId_fkey` ON `assign_menu_subjects`;

-- DropIndex
DROP INDEX `assignment_submissions_assignmentId_fkey` ON `assignment_submissions`;

-- DropIndex
DROP INDEX `assignment_submissions_chapterId_fkey` ON `assignment_submissions`;

-- DropIndex
DROP INDEX `chapter_assignments_chapterId_fkey` ON `chapter_assignments`;

-- DropIndex
DROP INDEX `chapter_contents_chapterId_fkey` ON `chapter_contents`;

-- DropIndex
DROP INDEX `chapter_pdfs_chapterId_fkey` ON `chapter_pdfs`;

-- DropIndex
DROP INDEX `chapter_practice_options_practiceId_fkey` ON `chapter_practice_options`;

-- DropIndex
DROP INDEX `chapter_practices_chapterId_fkey` ON `chapter_practices`;

-- DropIndex
DROP INDEX `chapter_videos_chapterId_fkey` ON `chapter_videos`;

-- DropIndex
DROP INDEX `chapters_categoryId_fkey` ON `chapters`;

-- DropIndex
DROP INDEX `chapters_subCategoryId_fkey` ON `chapters`;

-- DropIndex
DROP INDEX `company_profile_settings_companyProfileId_fkey` ON `company_profile_settings`;

-- DropIndex
DROP INDEX `company_profiles_updatedBy_fkey` ON `company_profiles`;

-- DropIndex
DROP INDEX `exam_paper_header_fields_paperId_fkey` ON `exam_paper_header_fields`;

-- DropIndex
DROP INDEX `exam_paper_question_options_questionId_fkey` ON `exam_paper_question_options`;

-- DropIndex
DROP INDEX `exam_paper_questions_sectionId_fkey` ON `exam_paper_questions`;

-- DropIndex
DROP INDEX `exam_paper_questions_sourceQuestionId_fkey` ON `exam_paper_questions`;

-- DropIndex
DROP INDEX `exam_paper_sections_paperId_fkey` ON `exam_paper_sections`;

-- DropIndex
DROP INDEX `exam_papers_categoryId_fkey` ON `exam_papers`;

-- DropIndex
DROP INDEX `exam_papers_createdBy_fkey` ON `exam_papers`;

-- DropIndex
DROP INDEX `exam_papers_subCategoryId_fkey` ON `exam_papers`;

-- DropIndex
DROP INDEX `exam_papers_subSubCategoryId_fkey` ON `exam_papers`;

-- DropIndex
DROP INDEX `exam_papers_templateId_fkey` ON `exam_papers`;

-- DropIndex
DROP INDEX `exam_template_fields_templateId_fkey` ON `exam_template_fields`;

-- DropIndex
DROP INDEX `exam_template_sections_templateId_fkey` ON `exam_template_sections`;

-- DropIndex
DROP INDEX `exam_templates_createdBy_fkey` ON `exam_templates`;

-- DropIndex
DROP INDEX `notices_createdBy_fkey` ON `notices`;

-- DropIndex
DROP INDEX `notices_gradeId_fkey` ON `notices`;

-- DropIndex
DROP INDEX `subcategories_createdBy_fkey` ON `subcategories`;

-- DropIndex
DROP INDEX `subsubcategories_createdBy_fkey` ON `subsubcategories`;

-- DropIndex
DROP INDEX `subsubcategories_subjectId_fkey` ON `subsubcategories`;

-- DropIndex
DROP INDEX `teacher_subject_levels_subCategoryId_fkey` ON `teacher_subject_levels`;

-- DropIndex
DROP INDEX `teacher_subject_levels_subjectId_fkey` ON `teacher_subject_levels`;

-- DropIndex
DROP INDEX `teacher_subject_levels_teacherSubjectId_fkey` ON `teacher_subject_levels`;

-- DropIndex
DROP INDEX `teacher_subjects_categoryId_fkey` ON `teacher_subjects`;

-- DropIndex
DROP INDEX `teacher_subjects_userId_fkey` ON `teacher_subjects`;

-- DropIndex
DROP INDEX `user_profile_pics_userId_fkey` ON `user_profile_pics`;

-- DropIndex
DROP INDEX `user_subsubcategories_subSubCategoryId_fkey` ON `user_subsubcategories`;

-- DropIndex
DROP INDEX `users_catId_fkey` ON `users`;

-- DropIndex
DROP INDEX `users_subcatId_fkey` ON `users`;

-- AlterTable
ALTER TABLE `categories` ADD COLUMN `googleMeetEnabled` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `company_profiles` ADD COLUMN `googleAccountEmail` VARCHAR(191) NOT NULL DEFAULT '',
    ADD COLUMN `googleMeetConnected` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `googleRefreshToken` TEXT NOT NULL DEFAULT '',
    ADD COLUMN `googleTokenExpiry` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `live_classes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `startTime` DATETIME(3) NOT NULL,
    `endTime` DATETIME(3) NOT NULL,
    `meetLink` TEXT NULL,
    `googleEventId` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'scheduled',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `teacherId` INTEGER NOT NULL,
    `categoryId` INTEGER NOT NULL,
    `subCategoryId` INTEGER NOT NULL,
    `subSubCategoryId` INTEGER NOT NULL,

    INDEX `live_classes_categoryId_subCategoryId_subSubCategoryId_statu_idx`(`categoryId`, `subCategoryId`, `subSubCategoryId`, `status`),
    INDEX `live_classes_teacherId_idx`(`teacherId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_catId_fkey` FOREIGN KEY (`catId`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_subcatId_fkey` FOREIGN KEY (`subcatId`) REFERENCES `subcategories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_profile_pics` ADD CONSTRAINT `user_profile_pics_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_subsubcategories` ADD CONSTRAINT `user_subsubcategories_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_subsubcategories` ADD CONSTRAINT `user_subsubcategories_subSubCategoryId_fkey` FOREIGN KEY (`subSubCategoryId`) REFERENCES `subsubcategories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subcategories` ADD CONSTRAINT `subcategories_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subcategories` ADD CONSTRAINT `subcategories_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subsubcategories` ADD CONSTRAINT `subsubcategories_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subsubcategories` ADD CONSTRAINT `subsubcategories_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subsubcategories` ADD CONSTRAINT `subsubcategories_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subsubcategories` ADD CONSTRAINT `subsubcategories_subCategoryId_fkey` FOREIGN KEY (`subCategoryId`) REFERENCES `subcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapters` ADD CONSTRAINT `chapters_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapters` ADD CONSTRAINT `chapters_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapters` ADD CONSTRAINT `chapters_subCategoryId_fkey` FOREIGN KEY (`subCategoryId`) REFERENCES `subcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapters` ADD CONSTRAINT `chapters_subSubCategoryId_fkey` FOREIGN KEY (`subSubCategoryId`) REFERENCES `subsubcategories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapter_contents` ADD CONSTRAINT `chapter_contents_chapterId_fkey` FOREIGN KEY (`chapterId`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapter_pdfs` ADD CONSTRAINT `chapter_pdfs_chapterId_fkey` FOREIGN KEY (`chapterId`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapter_videos` ADD CONSTRAINT `chapter_videos_chapterId_fkey` FOREIGN KEY (`chapterId`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapter_assignments` ADD CONSTRAINT `chapter_assignments_chapterId_fkey` FOREIGN KEY (`chapterId`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapter_practices` ADD CONSTRAINT `chapter_practices_chapterId_fkey` FOREIGN KEY (`chapterId`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chapter_practice_options` ADD CONSTRAINT `chapter_practice_options_practiceId_fkey` FOREIGN KEY (`practiceId`) REFERENCES `chapter_practices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teacher_subjects` ADD CONSTRAINT `teacher_subjects_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teacher_subjects` ADD CONSTRAINT `teacher_subjects_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teacher_subject_levels` ADD CONSTRAINT `teacher_subject_levels_teacherSubjectId_fkey` FOREIGN KEY (`teacherSubjectId`) REFERENCES `teacher_subjects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teacher_subject_levels` ADD CONSTRAINT `teacher_subject_levels_subCategoryId_fkey` FOREIGN KEY (`subCategoryId`) REFERENCES `subcategories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teacher_subject_levels` ADD CONSTRAINT `teacher_subject_levels_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teacher_assignments` ADD CONSTRAINT `teacher_assignments_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assign_menu_categories` ADD CONSTRAINT `assign_menu_categories_teacherAssignmentId_fkey` FOREIGN KEY (`teacherAssignmentId`) REFERENCES `teacher_assignments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assign_menu_categories` ADD CONSTRAINT `assign_menu_categories_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assign_menu_grades` ADD CONSTRAINT `assign_menu_grades_assignMenuCategoryId_fkey` FOREIGN KEY (`assignMenuCategoryId`) REFERENCES `assign_menu_categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assign_menu_grades` ADD CONSTRAINT `assign_menu_grades_subCatId_fkey` FOREIGN KEY (`subCatId`) REFERENCES `subcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assign_menu_subjects` ADD CONSTRAINT `assign_menu_subjects_assignMenuGradeId_fkey` FOREIGN KEY (`assignMenuGradeId`) REFERENCES `assign_menu_grades`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assign_menu_subjects` ADD CONSTRAINT `assign_menu_subjects_subsubCatId_fkey` FOREIGN KEY (`subsubCatId`) REFERENCES `subsubcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_templates` ADD CONSTRAINT `exam_templates_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_template_fields` ADD CONSTRAINT `exam_template_fields_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `exam_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_template_sections` ADD CONSTRAINT `exam_template_sections_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `exam_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_papers` ADD CONSTRAINT `exam_papers_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_papers` ADD CONSTRAINT `exam_papers_subCategoryId_fkey` FOREIGN KEY (`subCategoryId`) REFERENCES `subcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_papers` ADD CONSTRAINT `exam_papers_subSubCategoryId_fkey` FOREIGN KEY (`subSubCategoryId`) REFERENCES `subsubcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_papers` ADD CONSTRAINT `exam_papers_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `exam_templates`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_papers` ADD CONSTRAINT `exam_papers_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_paper_header_fields` ADD CONSTRAINT `exam_paper_header_fields_paperId_fkey` FOREIGN KEY (`paperId`) REFERENCES `exam_papers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_paper_sections` ADD CONSTRAINT `exam_paper_sections_paperId_fkey` FOREIGN KEY (`paperId`) REFERENCES `exam_papers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_paper_questions` ADD CONSTRAINT `exam_paper_questions_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `exam_paper_sections`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_paper_questions` ADD CONSTRAINT `exam_paper_questions_sourceQuestionId_fkey` FOREIGN KEY (`sourceQuestionId`) REFERENCES `chapter_practices`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_paper_question_options` ADD CONSTRAINT `exam_paper_question_options_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `exam_paper_questions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notices` ADD CONSTRAINT `notices_gradeId_fkey` FOREIGN KEY (`gradeId`) REFERENCES `subcategories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notices` ADD CONSTRAINT `notices_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_profiles` ADD CONSTRAINT `company_profiles_updatedBy_fkey` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_profile_settings` ADD CONSTRAINT `company_profile_settings_companyProfileId_fkey` FOREIGN KEY (`companyProfileId`) REFERENCES `company_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assignment_submissions` ADD CONSTRAINT `assignment_submissions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assignment_submissions` ADD CONSTRAINT `assignment_submissions_chapterId_fkey` FOREIGN KEY (`chapterId`) REFERENCES `chapters`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assignment_submissions` ADD CONSTRAINT `assignment_submissions_assignmentId_fkey` FOREIGN KEY (`assignmentId`) REFERENCES `chapter_assignments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `live_classes` ADD CONSTRAINT `live_classes_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `live_classes` ADD CONSTRAINT `live_classes_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `live_classes` ADD CONSTRAINT `live_classes_subCategoryId_fkey` FOREIGN KEY (`subCategoryId`) REFERENCES `subcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `live_classes` ADD CONSTRAINT `live_classes_subSubCategoryId_fkey` FOREIGN KEY (`subSubCategoryId`) REFERENCES `subsubcategories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
