import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import {
  getAllCategories, createCategory, updateCategory, deleteCategory,
  getCurrentReport, getArchivedReports, getAllReports, getReportById,
  createReport, updateReport, archiveReport, deleteReport,
  getSetting, setSetting, getAllSettings,
} from "./db";
import { storagePut } from "./storage";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mammoth = require("mammoth") as { convertToHtml: (opts: { buffer: Buffer }) => Promise<{ value: string }> };

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "";

// Admin guard — checks a password token passed as a header or input
function requireAdmin(password: string) {
  if (password !== ADMIN_PASSWORD) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid admin password" });
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ── Public: Categories ────────────────────────────────────────────────────
  categories: router({
    list: publicProcedure.query(() => getAllCategories()),
  }),

  // ── Public: Reports ───────────────────────────────────────────────────────
  reports: router({
    current: publicProcedure.query(() => getCurrentReport()),
    archived: publicProcedure.query(() => getArchivedReports()),
    byId: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => getReportById(input.id)),
  }),

  // ── Public: Settings ──────────────────────────────────────────────────────
  settings: router({
    get: publicProcedure.input(z.object({ key: z.string() })).query(({ input }) => getSetting(input.key)),
    all: publicProcedure.query(() => getAllSettings()),
  }),

  // ── Admin ─────────────────────────────────────────────────────────────────
  admin: router({
    // Verify password
    verify: publicProcedure
      .input(z.object({ password: z.string() }))
      .mutation(({ input }) => {
        if (input.password !== ADMIN_PASSWORD) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid password" });
        }
        return { success: true };
      }),

    // Categories
    createCategory: publicProcedure
      .input(z.object({ password: z.string(), name: z.string(), color: z.string() }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        return createCategory({ name: input.name, color: input.color });
      }),

    updateCategory: publicProcedure
      .input(z.object({ password: z.string(), id: z.number(), name: z.string().optional(), color: z.string().optional() }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        return updateCategory(input.id, { name: input.name, color: input.color });
      }),

    deleteCategory: publicProcedure
      .input(z.object({ password: z.string(), id: z.number() }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        return deleteCategory(input.id);
      }),

    // Reports
    createReport: publicProcedure
      .input(z.object({
        password: z.string(),
        title: z.string(),
        description: z.string().optional(),
        fileKey: z.string().optional(),
        fileUrl: z.string().optional(),
        fileType: z.enum(["pdf", "docx", "md"]).optional(),
        fileName: z.string().optional(),
        convertedHtml: z.string().optional(),
        status: z.enum(["current", "archived"]).default("current"),
        categoryId: z.number().optional(),
      }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        const { password, ...data } = input;
        return createReport(data);
      }),

    updateReport: publicProcedure
      .input(z.object({
        password: z.string(),
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        status: z.enum(["current", "archived"]).optional(),
        categoryId: z.number().nullable().optional(),
      }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        const { password, id, ...data } = input;
        return updateReport(id, data as Parameters<typeof updateReport>[1]);
      }),

    archiveReport: publicProcedure
      .input(z.object({ password: z.string(), id: z.number(), categoryId: z.number().nullable() }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        return archiveReport(input.id, input.categoryId);
      }),

    deleteReport: publicProcedure
      .input(z.object({ password: z.string(), id: z.number() }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        return deleteReport(input.id);
      }),

    allReports: publicProcedure
      .input(z.object({ password: z.string() }))
      .query(({ input }) => {
        requireAdmin(input.password);
        return getAllReports();
      }),

    // Settings
    setSetting: publicProcedure
      .input(z.object({ password: z.string(), key: z.string(), value: z.string() }))
      .mutation(({ input }) => {
        requireAdmin(input.password);
        return setSetting(input.key, input.value);
      }),

    // File upload — receives base64 encoded file
    uploadFile: publicProcedure
      .input(z.object({
        password: z.string(),
        fileName: z.string(),
        fileType: z.enum(["pdf", "docx", "md"]),
        fileBase64: z.string(),
      }))
      .mutation(async ({ input }) => {
        requireAdmin(input.password);
        const buffer = Buffer.from(input.fileBase64, "base64");
        const mimeMap = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", md: "text/markdown" };
        const mime = mimeMap[input.fileType];
        const key = `field-reports/${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(key, buffer, mime);

        let convertedHtml: string | undefined;
        if (input.fileType === "docx") {
          try {
            const result = await mammoth.convertToHtml({ buffer });
            convertedHtml = result.value;
          } catch (e) {
            console.error("DOCX conversion failed:", e);
          }
        }
        if (input.fileType === "md") {
          convertedHtml = Buffer.from(input.fileBase64, "base64").toString("utf-8");
        }

        return { key, url, convertedHtml };
      }),
  }),
});

export type AppRouter = typeof appRouter;
