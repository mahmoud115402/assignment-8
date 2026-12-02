import { config } from "dotenv";
config();
import express from "express";
import connectDB from "./DB/connectionDB.js";
import userRouter from "./modules/users/user.controller.js";
import cors from "cors";
import connectionRedis from "./DB/service/connection.redis.js";
import messageRouter from "./modules/messages/message.controller.js";

const app = express();
const PORT = process.env.PORT;

const bootstrap = async () => {
app.set("caseSensitive routing", true);
app.set("strict routing", true);

  app.use(cors({ origin: "*" }));
  app.use(express.json());
  app.get("/", (req, res) =>
    res.status(200).json({ message: "Hello, World!" }),
  );

  await connectDB();
  await connectionRedis();

  app.use("/user", userRouter);
 app.use("/message", messageRouter);

  app.use("{/*demo}", (req, res, next) => {
    throw new Error(
      `Url:${req.originalUrl} With Method:${req.method} Not Found`,
      { cause: 404 },
    );
  });

  app.use((err, req, res, next) => {
    console.log(err);
    res
      .status(err.cause || 500)
      .json({ message: err.message, stack: err.stack });
  });

  app.listen(PORT, () =>
    console.log(`Server is running on http://localhost:${PORT}`),
  );
};

export default bootstrap;
