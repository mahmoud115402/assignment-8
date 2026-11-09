import { hashSync } from "bcrypt";
import sendEmail, { generate_otp } from "../../common/service/sendemail";
import { eventEmitter } from "../../common/utils/events";
import { getValue, setValue, ttl } from "../../DB/service/redis_service";
import { findOne } from "../../DB/DB.service";
import usermodel from "../../DB/models/user.model";

export const sendEmailOtp = async ({ email , isConfirmed }={}) => {
  const isBlocked_ttl = await ttl(`otp::block::${email}`);
  if (isBlocked_ttl > 0) {
    throw new Error(
      `you blocked and you can resend otp after ${isBlocked_ttl} seconds`,
    );
  }

  if (isBlocked_ttl < 0) {
    if (getValue(`otp::max::${email}`) >= 3) {
      await setValue({
        key: `otp::max::${email}`,
        value: 0,
        ttl: 60 * 5,
      });
    }
  }
  const otpTTl = await ttl(`otp::${email}`);
  if (otpTTl > 0) throw new Error(`you can resend otp after ${otpTTl} seconds`);

  const max_opt = await getValue(`otp::max::${email}`);
  if (max_opt >= 3) {
    await setValue({
      key: `otp::block::${email}`,
      value: "1",
      ttl: 60 * 10,
    });
    throw new Error(`you have exceeded the maximum numbers of tries`);
  }
  const user = await findOne({
    model: usermodel,
    filter: {
      email,
      isConfirmed: isConfirmed,
    },
  });
  if (!user) throw new Error("user not exist or already confirmed");
  const otp = await generate_otp();
  const otpHash = hashSync(otp, 12);

  await setValue({
    key: `otp::${email}`,
    value: otpHash,
    ttl: 60 * 20,
  });

  eventEmitter.emit("confirm_email", async () => {
    await sendEmail({
      to: email,
      subject: "Confirm Email",
      html: `<h1>otp:${otp}</h1>`,
    });
  });

  return { message: "Done", user };
};
