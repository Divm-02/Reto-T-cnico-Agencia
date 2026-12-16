import "dotenv/config";
import express from "express";
import cors from "cors";
import routes from "./routes";
import { errorHandler } from "./middlewares/errorHandler";
import { app } from "./app";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", routes);
app.use(errorHandler); // siempre al final

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server en http://localhost:${PORT}`));