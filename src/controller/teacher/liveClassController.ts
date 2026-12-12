import { randomUUID } from "crypto";
import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";
import {
  GoogleNotConnectedError,
  getAuthenticatedCalendarClient,
} from "../../utils/googleClient";
import { computeLiveClassStatus } from "../../utils/liveClassStatus";

class LiveClassController {
  async createLiveClass(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const teacherId = req.user?.id;
      if (!teacherId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const { title, description, startTime, endTime, timeZone } = req.body;
      const categoryId = Number(req.body.categoryId);
      const subCategoryId = Number(req.body.subCategoryId);
      const subSubCategoryId = Number(req.body.subSubCategoryId);

      if (
        !title?.trim() ||
        !startTime ||
        !endTime ||
        !timeZone ||
        !Number.isInteger(categoryId) ||
        !Number.isInteger(subCategoryId) ||
        !Number.isInteger(subSubCategoryId)
      ) {
        res.status(400).json({
          success: false,
          message: "title, category/grade/subject and start/end time are required",
        });
        return;
      }

      const start = new Date(startTime);
      const end = new Date(endTime);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        res.status(400).json({
          success: false,
          message: "endTime must be after startTime",
        });
        return;
      }

      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (!category || category.isDeleted) {
        res.status(404).json({ success: false, message: "Category not found" });
        return;
      }

      const subSubCategory = await prisma.subSubCategory.findUnique({
        where: { id: subSubCategoryId },
      });
      if (!subSubCategory || subSubCategory.isDeleted) {
        res.status(404).json({ success: false, message: "Subject not found" });
        return;
      }
      if (!subSubCategory.googleMeetEnabled) {
        res.status(403).json({
          success: false,
          message: "Google Meet is not enabled for this subject",
        });
        return;
      }

      const assignment = await prisma.teacherAssignment.findFirst({
        where: { userId: teacherId, currentActive: true },
        include: {
          categories: { include: { grades: { include: { subjects: true } } } },
        },
      });
      const assignedCategory = assignment?.categories.find(
        (c) => c.categoryId === categoryId,
      );
      if (!assignedCategory) {
        res.status(403).json({
          success: false,
          message: "This category is not assigned to you",
        });
        return;
      }
      const assignedGrade = assignedCategory.grades.find(
        (g) => g.subCatId === subCategoryId,
      );
      if (!assignedGrade) {
        res.status(403).json({
          success: false,
          message: "This grade is not assigned to you",
        });
        return;
      }
      const assignedSubject = assignedGrade.subjects.find(
        (s) => s.subsubCatId === subSubCategoryId,
      );
      if (!assignedSubject) {
        res.status(403).json({
          success: false,
          message: "This subject is not assigned to you",
        });
        return;
      }

      let calendar;
      try {
        calendar = await getAuthenticatedCalendarClient();
      } catch (error) {
        if (error instanceof GoogleNotConnectedError) {
          res.status(409).json({
            success: false,
            message:
              "Google Meet is not connected. Ask the superadmin to connect a Google account first.",
          });
          return;
        }
        throw error;
      }

      const event = await calendar.events.insert({
        calendarId: "primary",
        conferenceDataVersion: 1,
        requestBody: {
          summary: title,
          description,
          start: { dateTime: start.toISOString(), timeZone },
          end: { dateTime: end.toISOString(), timeZone },
          conferenceData: {
            createRequest: {
              requestId: randomUUID(),
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          },
        },
      });

      if (!event.data.hangoutLink) {
        res.status(502).json({
          success: false,
          message: "Could not generate a Meet link, please retry.",
        });
        return;
      }

      const liveClass = await prisma.liveClass.create({
        data: {
          title,
          description,
          startTime: start,
          endTime: end,
          meetLink: event.data.hangoutLink,
          googleEventId: event.data.id,
          teacherId,
          categoryId,
          subCategoryId,
          subSubCategoryId,
        },
      });

      res.status(201).json({ success: true, data: liveClass });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async listMyLiveClasses(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const teacherId = req.user?.id;
      if (!teacherId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const liveClasses = await prisma.liveClass.findMany({
        where: { teacherId },
        orderBy: { startTime: "desc" },
        include: { subSubCategory: { select: { name: true } } },
      });

      const now = new Date();
      res.status(200).json({
        success: true,
        data: liveClasses.map((lc) => ({
          ...lc,
          status: computeLiveClassStatus(now, lc.startTime, lc.endTime, lc.status),
        })),
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async cancelLiveClass(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const teacherId = req.user?.id;
      const id = Number(req.params.id);
      if (!teacherId || !Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid request" });
        return;
      }

      const liveClass = await prisma.liveClass.findFirst({
        where: { id, teacherId },
      });
      if (!liveClass || liveClass.status === "cancelled") {
        res.status(404).json({ success: false, message: "Live class not found" });
        return;
      }

      if (liveClass.googleEventId) {
        try {
          const calendar = await getAuthenticatedCalendarClient();
          await calendar.events.delete({
            calendarId: "primary",
            eventId: liveClass.googleEventId,
          });
        } catch (error: any) {
          const statusCode = error?.code ?? error?.response?.status;
          if (statusCode !== 404 && statusCode !== 410) {
            console.error("Failed to delete Google Calendar event:", error);
          }
        }
      }

      await prisma.liveClass.update({
        where: { id },
        data: { status: "cancelled" },
      });

      res.status(200).json({ success: true, message: "Live class cancelled" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new LiveClassController();
