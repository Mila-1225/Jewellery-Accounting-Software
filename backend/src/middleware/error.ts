import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void {
  console.error("Error:", err);

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation error",
      details: err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    });
    return;
  }

  if (err.name === "PrismaClientKnownRequestError") {
    const prismaErr = err as any;
    if (prismaErr.code === "P2002") {
      res.status(409).json({ error: "A record with this value already exists" });
      return;
    }
    if (prismaErr.code === "P2025") {
      res.status(404).json({ error: "Record not found" });
      return;
    }
  }

  const statusCode = (err as any).statusCode || 500;
  res.status(statusCode).json({
    error: err.message || "Internal server error",
  });
}

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = "AppError";
  }
}
