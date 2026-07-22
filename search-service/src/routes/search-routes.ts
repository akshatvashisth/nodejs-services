import express from "express";
import { searchPostController } from "../controllers/search-controller";
import { authenticateRequest } from "../middleware/authMiddleware";

const router = express.Router();

router.use(authenticateRequest);
router.get("/posts", searchPostController);

export default router;
