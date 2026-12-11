import type { NextFunction, Request, Response } from "express";

function sanitizeInPlace(value: unknown): void {
  if (!value || typeof value !== "object") return;

  if (Array.isArray(value)) {
    value.forEach(sanitizeInPlace);
    return;
  }

  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key.startsWith("$") || key.includes(".") || key === "__proto__") {
      delete record[key];
    } else {
      sanitizeInPlace(record[key]);
    }
  }
}

export function sanitizeInput(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  sanitizeInPlace(req.body);
  sanitizeInPlace(req.query);
  sanitizeInPlace(req.params);
  next();
}
