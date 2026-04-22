import express from "express";
import { getProfiles, searchProfiles} from "..//controllers/profileController.js";

const router = express.Router();

// GET ALL PROFILES (filters + pagination + sorting)
router.get("/", getProfiles);

// NATURAL LANGUAGE SEARCH
router.get("/search", searchProfiles);

export default router;