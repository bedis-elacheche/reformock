import { searchHandler } from "./search.ts";
import { getDirectoryLine, getFacility, getLegalUnit, getRoutingCode } from "./get.ts";

import type { FastifyInstance } from "fastify";

export function registerDirectoryRoutes(app: FastifyInstance): void {
  app.post("/siren/search", searchHandler("siren"));
  app.get("/siren/:ref", getLegalUnit);
  app.post("/siret/search", searchHandler("siret"));
  app.get("/siret/:ref", getFacility);
  app.post("/routing-code/search", searchHandler("routing-code"));
  app.get("/routing-code/:ref", getRoutingCode);
  app.get("/routing-code/:siretRef/:codeRef", getRoutingCode);
  app.post("/directory-line/search", searchHandler("directory-line"));
  app.get("/directory-line/:ref", getDirectoryLine);
}
