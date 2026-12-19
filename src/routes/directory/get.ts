import {
  findByInstance,
  findDirectoryLine,
  findFacility,
  findLegalUnit,
  findRoutingCode,
} from "../../services/directory.ts";
import { sendError } from "../../utils/http.ts";

import type { DirectoryResource } from "../../services/directory.ts";
import type { Req, Res } from "../../utils/http.ts";

// Les identifiants sont préfixés dans le chemin : `code-insee:{siren}`, `id-instance:{id}`,
// `siret:{siret}/code:{routingIdentifier}`, `code:{addressingIdentifier}`.
function splitRef(ref: string): [string, string] {
  const i = ref.indexOf(":");
  return i < 0 ? ["", ref] : [ref.slice(0, i), ref.slice(i + 1)];
}

function invalidRef(res: Res, ref: string, expected: string): Res {
  return sendError(
    res,
    400,
    "INVALID_IDENTIFIER",
    `Identifiant '${ref}' invalide (attendu : ${expected}).`,
  );
}

function sendFound(res: Res, item: unknown, label: string): Res {
  if (!item) {
    return sendError(res, 404, "MISSING_RESOURCE", `${label} introuvable dans l'annuaire.`);
  }
  return res.send(item);
}

function byInstance(res: Res, resource: DirectoryResource, value: string): Res {
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id)) {
    return invalidRef(res, `id-instance:${value}`, "id-instance:{entier}");
  }
  return sendFound(res, findByInstance(resource, id), `id-instance ${value}`);
}

export function getLegalUnit(req: Req, res: Res): Res {
  const [kind, value] = splitRef(req.params.ref);
  if (kind === "code-insee" && /^\d{9}$/.test(value)) {
    return sendFound(res, findLegalUnit(value), `SIREN ${value}`);
  }
  if (kind === "id-instance") {
    return byInstance(res, "siren", value);
  }
  return invalidRef(res, req.params.ref, "code-insee:{siren} ou id-instance:{id}");
}

export function getFacility(req: Req, res: Res): Res {
  const [kind, value] = splitRef(req.params.ref);
  if (kind === "code-insee" && /^\d{14}$/.test(value)) {
    return sendFound(res, findFacility(value), `SIRET ${value}`);
  }
  if (kind === "id-instance") {
    return byInstance(res, "siret", value);
  }
  return invalidRef(res, req.params.ref, "code-insee:{siret} ou id-instance:{id}");
}

export function getRoutingCode(req: Req, res: Res): Res {
  const { ref, siretRef, codeRef } = req.params;
  if (ref !== undefined) {
    const [kind, value] = splitRef(ref);
    if (kind === "id-instance") {
      return byInstance(res, "routing-code", value);
    }
    return invalidRef(res, ref, "id-instance:{id} ou siret:{siret}/code:{code}");
  }
  const [siretKind, siret] = splitRef(siretRef);
  const [codeKind, code] = splitRef(codeRef);
  if (siretKind !== "siret" || !/^\d{14}$/.test(siret) || codeKind !== "code" || !code) {
    return invalidRef(res, `${siretRef}/${codeRef}`, "siret:{siret}/code:{code}");
  }
  return sendFound(res, findRoutingCode(siret, code), `Code de routage ${code}`);
}

export function getDirectoryLine(req: Req, res: Res): Res {
  const [kind, value] = splitRef(req.params.ref);
  if (kind === "code" && value) {
    return sendFound(res, findDirectoryLine(value), `Ligne d'annuaire ${value}`);
  }
  if (kind === "id-instance") {
    return byInstance(res, "directory-line", value);
  }
  return invalidRef(res, req.params.ref, "code:{identifiant} ou id-instance:{id}");
}
