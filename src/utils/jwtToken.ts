import { getUserSubjectList } from "../controller/helper/helper";

const sendJwtToken = async (user: any, statusCode: number, res: any) => {
  const token = user.getJwtToken();
  const cookieExpireDays = Number(process.env.JWT_COOKIE_EXPIRES_TIME) || 7;
  const options = {
    expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
  };

  // Convert user to object and add token
  const userObject = user.toObject ? user.toObject() : { ...user };
  userObject.token = token;

  const subjectList = await getUserSubjectList(
    user.catId?.toString(),
    user.subcatId?.toString(),
  );

  res.status(statusCode).cookie("token", token, options).json({
    success: true,
    loginUser: userObject, // Make sure loginStep is included here
    token,
    subjectList,
  });
};
export default sendJwtToken;
