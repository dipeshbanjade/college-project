const sendJwtToken = (user: any, statusCode: number, res: any) => {
  const token = user.getJwtToken();
  const cookieExpireDays = Number(process.env.JWT_COOKIE_EXPIRES_TIME) || 7;
  const options = {
    expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
  };

  // Convert user to object and add token
  const userObject = user.toObject ? user.toObject() : { ...user };
  userObject.token = token;

  res.status(statusCode).cookie("token", token, options).json({
    success: true,
    loginUser: userObject, // Make sure loginStep is included here
    token,
  });
};
export default sendJwtToken;
