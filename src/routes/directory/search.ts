import { DirectoryFilterError, MAX_RESULTS, searchDirectory } from "../../services/directory.ts";
import { sendError } from "../../utils/http.ts";

import type { DirectoryResource } from "../../services/directory.ts";
import type { Req, Res } from "../../utils/http.ts";

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

const SEARCH_KEYS = ["filters", "limit", "ignore"];

export function searchHandler(resource: DirectoryResource) {
  return function search(req: Req, res: Res): Res {
    const body = req.body ?? {};
    if (typeof body !== "object" || Array.isArray(body)) {
      return sendError(res, 400, "INVALID_PARAMETER", "Le corps doit être un objet JSON.");
    }
    // Un paramètre inconnu est refusé plutôt qu'ignoré : sinon la recherche rendrait tout.
    const unknown = Object.keys(body).filter((key) => !SEARCH_KEYS.includes(key));
    if (unknown.length > 0) {
      return sendError(
        res,
        400,
        "INVALID_PARAMETER",
        `Paramètre inconnu : ${unknown.join(", ")} (acceptés : ${SEARCH_KEYS.join(", ")}).`,
      );
    }
    const { filters, limit, ignore } = body;
    if (
      filters !== undefined &&
      (typeof filters !== "object" || filters === null || Array.isArray(filters))
    ) {
      return sendError(res, 400, "INVALID_FILTER", "'filters' doit être un objet.");
    }
    if (limit !== undefined && (!isNonNegativeInt(limit) || limit === 0)) {
      return sendError(res, 400, "INVALID_PARAMETER", "'limit' doit être un entier positif.");
    }
    if (ignore !== undefined && !isNonNegativeInt(ignore)) {
      return sendError(
        res,
        400,
        "INVALID_PARAMETER",
        "'ignore' doit être un entier positif ou nul.",
      );
    }
    try {
      const result = searchDirectory(resource, { filters, limit, ignore });
      // 206 : au-delà de MAX_RESULTS, la liste est tronquée alors que le client en demandait plus.
      const wanted = Math.min(limit ?? Infinity, result.total - result.ignore);
      const truncated = result.results.length < wanted && result.limit === MAX_RESULTS;
      return res.status(truncated ? 206 : 200).send(result);
    } catch (err) {
      if (err instanceof DirectoryFilterError) {
        return sendError(res, 400, "INVALID_FILTER", err.message);
      }
      throw err;
    }
  };
}
