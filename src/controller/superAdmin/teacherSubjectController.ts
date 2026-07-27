import { Request, Response, NextFunction } from "express";
import teacherSubject from "../../model/teacherSubject";
import {
  checkMyValidation,
  checkCategoryValidation,
  checkEmailExists,
} from "../helper/helper";
import User from "../../model/user";
import { IUser } from "../../TInterface/interfaceList";

class teacherSubjectController {
  async assignTeacherInSubject() {}

  async fetchTeacherSubjectData() {}

  async fetchAllSubject() {}
}

export default new teacherSubjectController();
