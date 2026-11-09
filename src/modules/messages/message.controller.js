import { Router } from "express";
import * as MS from "./message.service.js";
import { authenticate } from "../../common/middleware/authentication.js";
import { Valiidation } from "../../common/middleware/validation.js";
import { Localmulter } from "../../common/middleware/multer.js";
import * as MV from "./message.validation.js";
import { Multer_Enum } from "../../common/enum/multer.enum.js";

const messageRouter = Router();

messageRouter.post(
  "/",
  Localmulter("messages", Multer_Enum.images).array("attachments", 3),
  Valiidation(MV.createMessageSchema),
  MS.createMessage
);

export default messageRouter;