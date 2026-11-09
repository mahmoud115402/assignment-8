import { Router } from "express";
import * as MS from "./message.service.js";
import { authenticate } from "../../common/middleware/authentication.js";
import { Valiidation } from "../../common/middleware/validation.js";
import { Localmulter } from "../../common/middleware/multer.js";
import * as MV from "./message.validation.js";
import { Multer_Enum } from "../../common/enum/multer.enum.js";

const messageRouter = Router({strict: true , caseSensitive: true , mergeParams: true});

messageRouter.post(
  "/",
  Localmulter("messages", Multer_Enum.images).array("attachments", 3),
  Valiidation(MV.createMessageSchema),
  MS.createMessage
);
messageRouter.get("/",authenticate,MS.getMessages);
messageRouter.get("/:id", authenticate, MS.getMessageById);

export default messageRouter;