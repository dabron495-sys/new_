import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import creatorsRouter from "./creators";
import productsRouter from "./products";
import servicesRouter from "./services";
import postsRouter from "./posts";
import subscriptionsRouter from "./subscriptions";
import paymentsRouter from "./payments";
import checkoutRouter from "./checkout";
import discoverRouter from "./discover";
import disputesRouter from "./disputes";
import analyticsRouter from "./analytics";
import walletRouter from "./wallet";
import messagesRouter from "./messages";
import notificationsRouter from "./notifications";
import searchRouter from "./search";
import livestreamsRouter from "./livestreams";
import adminRouter from "./admin";
import { optionalAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

// Health
router.use(healthRouter);

// Auth
router.use(authRouter);

// Admins are ops-only accounts: block them from the buyer/creator surface so
// the admin dashboard is their only workspace. Applied before mounting the
// user-facing routers below; admin routes are mounted separately afterwards.
router.use(optionalAuth, (req: AuthRequest, res, next) => {
  if (req.userRole === "admin") {
    res.status(403).json({ error: { code: "ADMIN_ACCOUNT", message: "Admin accounts can only use the admin dashboard.", status: 403 } });
    return;
  }
  next();
});

// User-facing routes
router.use(usersRouter);
router.use(creatorsRouter);
router.use(productsRouter);
router.use(servicesRouter);
router.use(postsRouter);
router.use(subscriptionsRouter);
router.use(paymentsRouter);
router.use(checkoutRouter);
router.use(discoverRouter);
router.use(disputesRouter);
router.use(analyticsRouter);
router.use(walletRouter);
router.use(messagesRouter);
router.use(notificationsRouter);
router.use(searchRouter);
router.use(livestreamsRouter);

// Admin routes (dispute/appeal admin endpoints are inside disputesRouter, already mounted above)
router.use(adminRouter);

export default router;
