import { Encrypt } from "../../common/security/encrypt.js";
import { compare, Hash } from "../../common/security/hash.js";
import * as dbsevice from "../../DB/DB.service.js";
import usermodel from "../../DB/models/user.model.js";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { providerEnum } from "../../common/enum/user.enum.js";
import { generate_otp } from "../../common/service/sendemail.js";
import {
  deleteKey,
  getValue,
  keys,
  setValue,
} from "../../DB/service/redis_service.js";
import { eventEmitter } from "../../common/utils/events.js";

const client = new OAuth2Client();

export const signup = async (req, res, next) => {
  const { fname, lname, email, password, age, gender, phone } = req.body;

  const emailExist = await dbsevice.findOne({
    model: usermodel,
    filter: { email: email.toLowerCase() },
  });

  if (emailExist) {
    throw new Error("email already exist");
  }
  const otp = await generate_otp();
  const otphash = await Hash(otp, 12);

  eventEmitter.emit("confirmEmail", async () => {
    await sendEmail({
      to: email,
      subject: "Confirm  email",
      html: `<h1>otp:${otp}</h1>`,
    });

    await setValue({
      key: `otp::${email}`,
      value: otphash,
      ttl: 60 * 2,
    });
    await setValue({
      key: `otp::max::${email}`,
      value: 1,
      ttl: 60 * 5,
    });
  });

  const user = await dbsevice.create({
    model: usermodel,
    data: {
      fname,
      lname,
      email,
      password: await Hash(password),
      age,
      gender,
      phone: Encrypt(phone),
      profileImage: req.file?.path,
    },
  });

  return res.status(201).json({ message: "done", user });
};

export const signupwithgmail = async (req, res, next) => {
  const { idToken } = req.body;

  const decoded = await client.verifyIdToken({
    idToken,
    audience:
      "761848223403-fdp54dj1cbcnt3946kgp8rjvtos2rssb.apps.googleusercontent.com",
  });
  const { family_name, given_name, picture, email_verified, email } =
    decoded.getPayload();
  let user = await usermodel.findOne({
    email: email.toLowerCase(),
    provider: providerEnum.GOOGLE,
  });
  if (!user) {
    user = await usermodel.create({
      fname: given_name,
      lname: family_name,
      email: email.toLowerCase(),
      profileImage: picture,
      isConfirmed: email_verified,
      provider: providerEnum.GOOGLE,
    });
  }
  const accessToken = jwt.sign(
    { id: user._id, email: user.email },
    "mahmoud123",
  );
  const refreshToken = jwt.sign({ id: user._id }, "mahmoud1234");

  return res
    .status(200)
    .json({ message: "done", tokens: { accessToken, refreshToken } });
};

export const signin = async (req, res, next) => {
  const { email, password } = req.body;
  const user = await dbsevice.findOne({
    model: usermodel,
    filter: { email: email.toLowerCase(), provider: providerEnum.SYSTEM },
  });

  if (!user) {
    throw new Error("user does not exist or invalid provider");
  }

  // if (user.isConfirmed !== true) {
  //   throw new Error("email not confirmed");
  // }

  if (!(await compare(password, user.password))) {
    throw new Error("invalid password");
  }
  const accessToken = jwt.sign(
    { id: user._id, email: user.email },
    "mahmoud123",
    { audience: "http://localhost:4000", issuer: "http://localhost:3000" },
  );
  const refreshToken = jwt.sign({ id: user._id }, "mahmoud1234");

  return res
    .status(200)
    .json({ message: "done", tokens: { accessToken, refreshToken } });
};

export const getProfile = async (req, res, next) => {
  return res.status(200).json({ message: "Done", user: req.user });
};

export const logout = async (req, res, next) => {
  const { flag } = req.query;

  if (flag === "all") {
    req.user.changeCredentialAt = new Date();
    await req.user.save();

    await deleteKey(await keys(`revoke_token::${req.user._id}`));
  } else {
    await setValue({
      key: `revoke_token::${req.user._id}::${req.decoded.jti}`,
      value: req.decoded.jti,
      ttl: req.decoded.exp - Math.floor(Date.now() / 1000),
    });
  }

  return res.status(200).json({ message: "done" });
};

export const refreshtoken = async (req, res, next) => {
  const { authorization } = req.headers;

  if (!authorization) {
    throw new Error("authorization is required", { cause: 400 });
  }
  const decoded = jwt.verify(authorization, "mahmoud1234");
  if (!decoded?.id) {
    throw new Error("invalid token");
  }

  const user = await dbsevice.findOne({
    model: usermodel,
    filter: {
      _id: decoded.id,
    },
  });
  if (!user) {
    throw new Error("user not exist");
  }

  if (
    user.changecredentialsAt &&
    user.changecredentialsAt.getTime() / 1000 > decoded.iat
  ) {
    throw new Error("token is invalid");
  }
  const accessToken = jwt.sign(
    { id: user._id, email: user.email },
    "mahmoud123",
    { audience: "http://localhost:4000", issuer: "http://localhost:3000" },
  );

  return res.status(200).json({ message: "done", accessToken });
};

export const shareProfile = async (req, res, next) => {
  const { id } = req.params;
  const user = await dbsevice.findById({
    model: usermodel,
    id: id,
    options: { password: -1 },
  });
  if (!user) {
    throw new Error("user not found");
  }
  return res.status(200).json({ message: "Done", user });
};

export const updateProfile = async (req, res, next) => {
  const { fname, lname, age, gender, phone } = req.body;

  let updateQuery = {};

  if (fname !== undefined) {
    updateQuery.fname = fname;
  }
  if (lname !== undefined) {
    updateQuery.lname = lname;
  }
  if (age !== undefined) {
    updateQuery.age = age;
  }
  if (gender !== undefined) {
    updateQuery.gender = gender;
  }
  if (phone !== undefined) {
    updateQuery.phone = Encrypt(phone);
  }

  let user = await dbsevice.findByIdAndUpdate({
    model: usermodel,
    id: req.user._id,
    update: updateQuery,
  });

  return res.status(201).json({ message: "Donne", user });
};

export const updatePassword = async (req, res, next) => {
  const { oldPassword, newPassword } = req.body;

  console.log(!Compare(oldPassword, req.user.password));

  if (!(await Compare(oldPassword, req.user.password))) {
    throw new Error("InValid old password");
  }

  req.user.password = await Hash(newPassword);

  await req.user.save();

  return res.status(201).json({ message: "Donne", user });
};

export const uploadProfileImage = async (req, res, next) => {
  if (!req.file) {
    throw new Error("image is required", { cause: 400 });
  }

  const user = await dbsevice.findByIdAndUpdate({
    model: usermodel,
    id: req.user._id,
    update: { profileImage: req.file.path },
  });

  return res.status(200).json({ message: "done", user });
};

export const confirmEmail = async (req, res, next) => {
  const { email, otp } = req.body;

  const otpValue = await getValue(`otp::${email}`);
  if (!otpValue) {
    throw new Error("otp expired", { cause: 400 });
  }

  if (!(await compare(otp, otpValue))) {
    throw new Error("invalid otp", { cause: 400 });
  }

  const user = await dbsevice.findOneAndUpdate({
    model: usermodel,
    filter: { email, isConfirmed: false },
    update: { isConfirmed: true },
  });
  if (!user) {
    throw new Error("user not exist or already confirmed", { cause: 400 });
  }

  await deleteKey(`otp::${email}`);

  return res.status(200).json({ message: "done" });
};
export const reSendOtp = async (req, res, next) => {
  const { email } = req.body;
  await sendEmailOtp({ email, isConfirmed: false });

  return res.status(201).json({ message: "Done", user });
};
export const forgotPassword = async (req, res, next) => {
  const { email } = req.body;
  await sendEmailOtp({ email, isConfirmed: true });

  return res.status(201).json({ message: "Done", user });
};

export const resetPassword = async (req, res, next) => {
  const { email, code, password } = req.body;

  const otp = await getValue(`otp::${email}`);
  if (!otp) throw new Error(`token expire`);

  if (!compareSync(code, otp)) throw new Error("inValid otp");

  const user = await dbService.findOneAndUpdate({
    model: usermodel,
    filter: {
      email,
      isConfirmed: { $exists: true },
    },
    update: {
      password: hashSync(password, 12),
      changecredentialsAt: new Date(),
    },
  });
  if (!user)
    throw new Error("user not exist or already confirmed", { cause: 400 });

  await deleteKey(`otp::${email}`);

  return res.status(200).json({ message: "Done" });
};
