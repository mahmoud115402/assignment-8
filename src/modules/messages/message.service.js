import * as dbService from "../../DB/DB.service.js";
import messagemodel from "../../DB/models/message.model.js";
import usermodel from "../../DB/models/user.model.js";

export const createMessage = async (req, res, next) => {
  try {
    const { content, userId } = req.body;

    if (!content && !req?.files?.length) {
      throw new Error("content is required");
    }

    const userExist = await dbService.findById({
      model: usermodel,
      id: userId,
    });

    if (!userExist) throw new Error("user not exist");

    const urls = [];
    if (req?.files?.length) {
      for (const file of req.files) {
        urls.push(file.path);
      }
    }

    const message = await dbService.create({
      model: messagemodel,
      data: {
        content,
        attachments: urls,
        userId,
      },
    });

    return res.status(201).json({ message: "Done", message });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
    const messages = await dbService.find({
        model: messagemodel,
        filter: {
            userId: req.user._id
        }
    })

    return res.status(200).json({ message: "Done", messages })
};
export const getMessageById = async (req, res, next) => {
    const message = await dbService.findOne({
        model: messagemodel,
        filter: {
            _id: req.params.id,
            userId: req.user._id
        }
    })

    return res.status(200).json({ message: "Done", data: message })
}