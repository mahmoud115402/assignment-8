import jwt from "jsonwebtoken";
import usermodel from "../../DB/models/user.model.js";

import { ttl } from "../../DB/service/redis_service.js";

export const authenticate = async (req, res, next) => {
  const { token } = req.headers;
  if (!token) {
    throw new Error("token not found");
  }

  const decoded = jwt.verify(token, "mahmoud123");
  if (!decoded?.id) {
    return res.status(400).json({ message: "InValid token" });
  }

  const user = await usermodel.findById(decoded.id);
  if (!user) {
    return res.status(404).json({ message: "user not found" });
  }

  if (!user?.isConfirmed) throw new Error("user not confirmed yet");

  if (user?.changeCredentialAt?.getTime() > decoded.iat * 1000) {
    throw new Error("InValid token, you should login again");
  }

  if ((await ttl(`revoke_token::${user._id}::${decoded.jti}`)) > 0) {
    throw new Error("InValid revoked token, you should login again");
  }

  req.user = user;
  req.decoded = decoded;
  next();
};
