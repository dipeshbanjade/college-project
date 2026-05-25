const sendJwtToken = (user: any, statusCode: number, res: any) => {
  const token = user.getJwtToken();
  const cookieExpireDays = Number(process.env.JWT_COOKIE_EXPIRES_TIME) || 7;
  const options = {
    expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
  };

  res.status(statusCode).cookie("token", token, options).json({
    success: true,
    token,
    user,
  });
};

export default sendJwtToken;
