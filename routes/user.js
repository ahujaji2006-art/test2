import express from "express";
import { authorization } from "../middleware/auth.js";

import { registerUser,verifyOtp,userLogin} from "../controllers/user.js";

const router = express.Router()

router.post('/registerUser',registerUser)
router.post('/verifyOtp',authorization,verifyOtp)
router.post('/userLogin',authorization,userLogin)

export default router