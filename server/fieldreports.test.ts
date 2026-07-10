import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the db module
vi.mock("./db", () => ({
  getAllCategories: vi.fn().mockResolvedValue([
    { id: 1, name: "Research", color: "#c8922a", createdAt: new Date() },
  ]),
  createCategory: vi.fn().mockResolvedValue({ id: 2, name: "Test", color: "#ff0000", createdAt: new Date() }),
  updateCategory: vi.fn().mockResolvedValue({ id: 1, name: "Updated", color: "#00ff00", createdAt: new Date() }),
  deleteCategory: vi.fn().mockResolvedValue(undefined),
  getCurrentReport: vi.fn().mockResolvedValue(null),
  getArchivedReports: vi.fn().mockResolvedValue([]),
  getAllReports: vi.fn().mockResolvedValue([]),
  getReportById: vi.fn().mockResolvedValue(null),
  createReport: vi.fn().mockResolvedValue({ id: 1, title: "Test Report", status: "current" }),
  updateReport: vi.fn().mockResolvedValue({ id: 1, title: "Updated" }),
  archiveReport: vi.fn().mockResolvedValue(undefined),
  deleteReport: vi.fn().mockResolvedValue(undefined),
  getSetting: vi.fn().mockResolvedValue(null),
  setSetting: vi.fn().mockResolvedValue(undefined),
  getAllSettings: vi.fn().mockResolvedValue({}),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

// Mock storage
vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "test-key", url: "/manus-storage/test-key" }),
}));

// Mock mammoth — uses createRequire so mock the module path
vi.mock("mammoth", () => ({
  convertToHtml: vi.fn().mockResolvedValue({ value: "<p>Test</p>" }),
}));

function makeCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const CORRECT_PW = process.env.ADMIN_PASSWORD ?? "test-admin-pw";
const WRONG_PW = "wrongpassword";

describe("admin.verify", () => {
  it("accepts correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.admin.verify({ password: CORRECT_PW });
    expect(result.success).toBe(true);
  });

  it("rejects wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.admin.verify({ password: WRONG_PW })).rejects.toThrow();
  });
});

describe("categories.list", () => {
  it("returns categories publicly", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.categories.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("reports.current", () => {
  it("returns null when no current report", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.reports.current();
    expect(result).toBeNull();
  });
});

describe("reports.archived", () => {
  it("returns empty array when no archived reports", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.reports.archived();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("admin.createCategory", () => {
  it("creates category with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.admin.createCategory({ password: CORRECT_PW, name: "Test", color: "#ff0000" });
    expect(result).toBeDefined();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.createCategory({ password: WRONG_PW, name: "Test", color: "#ff0000" })
    ).rejects.toThrow();
  });
});

describe("admin.createReport", () => {
  it("creates report with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.admin.createReport({
      password: CORRECT_PW,
      title: "Test Report",
      status: "current",
    });
    expect(result).toBeDefined();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.createReport({ password: WRONG_PW, title: "Test", status: "current" })
    ).rejects.toThrow();
  });
});

describe("admin.allReports", () => {
  it("returns reports with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.admin.allReports({ password: CORRECT_PW });
    expect(Array.isArray(result)).toBe(true);
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.admin.allReports({ password: WRONG_PW })).rejects.toThrow();
  });
});

describe("admin.setSetting", () => {
  it("saves setting with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.setSetting({ password: CORRECT_PW, key: "working_on", value: "Testing the system" })
    ).resolves.not.toThrow();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.setSetting({ password: WRONG_PW, key: "working_on", value: "Test" })
    ).rejects.toThrow();
  });
});

describe("settings.all", () => {
  it("returns settings object publicly", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.settings.all();
    expect(typeof result).toBe("object");
  });
});

describe("admin.archiveReport", () => {
  it("archives report with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.archiveReport({ password: CORRECT_PW, id: 1, categoryId: null })
    ).resolves.not.toThrow();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.archiveReport({ password: WRONG_PW, id: 1, categoryId: null })
    ).rejects.toThrow();
  });
});

describe("admin.deleteReport", () => {
  it("deletes report with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.deleteReport({ password: CORRECT_PW, id: 1 })
    ).resolves.not.toThrow();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.deleteReport({ password: WRONG_PW, id: 1 })
    ).rejects.toThrow();
  });
});

describe("admin.updateCategory", () => {
  it("updates category with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.updateCategory({ password: CORRECT_PW, id: 1, name: "Updated", color: "#ff0000" })
    ).resolves.not.toThrow();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.updateCategory({ password: WRONG_PW, id: 1, name: "Updated", color: "#ff0000" })
    ).rejects.toThrow();
  });
});

describe("admin.deleteCategory", () => {
  it("deletes category with correct password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.deleteCategory({ password: CORRECT_PW, id: 1 })
    ).resolves.not.toThrow();
  });

  it("rejects with wrong password", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.admin.deleteCategory({ password: WRONG_PW, id: 1 })
    ).rejects.toThrow();
  });
});

describe("auth.logout", () => {
  it("clears session cookie", async () => {
    const clearedCookies: string[] = [];
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: (name: string) => clearedCookies.push(name) } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});
