import mongoose from "mongoose";
import {
  GenderEnum,
  providerEnum,
  roleEnum,
} from "../../common/enum/user.enum.js";

const messageSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: function () {
        return this.attachments.length ? false : true;
      },
      trim: true,
    },

    attachments: [string],
    userId: {
      type: mongoose.Types.ObjectId,
      ref: "user",
      required: true,
    },
  },
  {
    timestamps: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);
const messagemodel = mongoose.model("message", messageSchema);

export default messagemodel;
