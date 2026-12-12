import { getUserSubjectList } from "../controller/helper/helper";
import { signJwtForUser } from "./authUtils";

const sendJwtToken = async (user: any, statusCode: number, res: any) => {
  const token = signJwtForUser(user.id, user.userRole);
  const cookieExpireDays = Number(process.env.JWT_COOKIE_EXPIRES_TIME) || 7;
  const options = {
    expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
  };

  const {
    password,
    resetPasswordToken,
    resetPasswordExpire,
    ...userObject
  } = user;
  userObject.token = token;

  const subjectList = await getUserSubjectList(user.catId, user.subcatId);

  res.status(statusCode).cookie("token", token, options).json({
    success: true,
    loginUser: userObject, // Make sure loginStep is included here
    token,
    subjectList,
  });
};
export default sendJwtToken;
