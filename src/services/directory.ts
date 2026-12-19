export type EntityType = "Public" | "Private";
export type AdministrativeStatus = "A" | "C";
export type FacilityType = "P" | "S";

export interface Platform {
  registrationNumber: string;
  name: string;
}

export interface LegalUnit {
  idInstance: number;
  siren: string;
  businessName: string;
  entityType: EntityType;
  administrativeStatus: AdministrativeStatus;
}

export interface Facility {
  idInstance: number;
  siret: string;
  siren: string;
  name: string;
  facilityType: FacilityType;
  administrativeStatus: AdministrativeStatus;
  address: { addressLine1: string; postalCode: string; locality: string; countryCode: string };
}

export interface RoutingCode {
  idInstance: number;
  siret: string;
  routingIdentifier: string;
  routingCodeName: string;
  managesLegalCommitment: boolean;
  administrativeStatus: AdministrativeStatus;
}

export interface DirectoryLine {
  idInstance: number;
  addressingIdentifier: string;
  siren: string;
  siret?: string;
  routingIdentifier?: string;
  platform: Platform;
  effectiveDate: string;
  endDate?: string;
}

export const MOCK_PLATFORM: Platform = { registrationNumber: "0000", name: "Reformock" };
const OTHER_PLATFORM: Platform = { registrationNumber: "0001", name: "Autre plateforme (fictive)" };

// Jeu fixe et déterministe : un client peut s'appuyer sur ces identifiants dans ses tests.
// SIREN et SIRET sont valides au sens de la clé de Luhn, mais fictifs.
const LEGAL_UNITS: readonly LegalUnit[] = [
  {
    idInstance: 1,
    siren: "300014784",
    businessName: "ACME Industries",
    entityType: "Private",
    administrativeStatus: "A",
  },
  {
    idInstance: 2,
    siren: "412568909",
    businessName: "Boulangerie Martin",
    entityType: "Private",
    administrativeStatus: "A",
  },
  {
    idInstance: 3,
    siren: "217500032",
    businessName: "Commune de Testville",
    entityType: "Public",
    administrativeStatus: "A",
  },
  {
    idInstance: 4,
    siren: "521876342",
    businessName: "Transports Durand",
    entityType: "Private",
    administrativeStatus: "A",
  },
  {
    idInstance: 5,
    siren: "639241074",
    businessName: "Ateliers du Rhône",
    entityType: "Private",
    administrativeStatus: "C",
  },
];

function address(addressLine1: string, postalCode: string, locality: string) {
  return { addressLine1, postalCode, locality, countryCode: "FR" };
}

const FACILITIES: readonly Facility[] = [
  {
    idInstance: 1,
    siret: "30001478400015",
    siren: "300014784",
    name: "ACME Industries - Siège",
    facilityType: "P",
    administrativeStatus: "A",
    address: address("12 rue de la République", "75011", "Paris"),
  },
  {
    idInstance: 2,
    siret: "30001478400023",
    siren: "300014784",
    name: "ACME Industries - Usine de Lyon",
    facilityType: "S",
    administrativeStatus: "A",
    address: address("4 rue du Commerce", "69007", "Lyon"),
  },
  {
    idInstance: 3,
    siret: "41256890900011",
    siren: "412568909",
    name: "Boulangerie Martin",
    facilityType: "P",
    administrativeStatus: "A",
    address: address("8 rue Pasteur", "44000", "Nantes"),
  },
  {
    idInstance: 4,
    siret: "21750003200016",
    siren: "217500032",
    name: "Mairie de Testville",
    facilityType: "P",
    administrativeStatus: "A",
    address: address("1 place de la Mairie", "33000", "Bordeaux"),
  },
  {
    idInstance: 5,
    siret: "52187634200010",
    siren: "521876342",
    name: "Transports Durand",
    facilityType: "P",
    administrativeStatus: "A",
    address: address("27 rue des Lilas", "59000", "Lille"),
  },
  {
    idInstance: 6,
    siret: "63924107400017",
    siren: "639241074",
    name: "Ateliers du Rhône",
    facilityType: "P",
    administrativeStatus: "C",
    address: address("3 quai Victor Hugo", "69002", "Lyon"),
  },
];

const ROUTING_CODES: readonly RoutingCode[] = [
  {
    idInstance: 1,
    siret: "21750003200016",
    routingIdentifier: "SERV-FINANCES",
    routingCodeName: "Service des finances",
    managesLegalCommitment: true,
    administrativeStatus: "A",
  },
  {
    idInstance: 2,
    siret: "21750003200016",
    routingIdentifier: "SERV-TECHNIQUE",
    routingCodeName: "Services techniques",
    managesLegalCommitment: false,
    administrativeStatus: "A",
  },
];

// Trois mailles d'adressage : SIREN seul, SIREN_SIRET, SIREN_SIRET_CODEROUTAGE.
// Ateliers du Rhône (cessée) n'a aucune ligne : un destinataire introuvable.
const DIRECTORY_LINES: readonly DirectoryLine[] = [
  {
    idInstance: 1,
    addressingIdentifier: "300014784",
    siren: "300014784",
    platform: MOCK_PLATFORM,
    effectiveDate: "2026-09-01",
  },
  {
    idInstance: 2,
    addressingIdentifier: "300014784_30001478400023",
    siren: "300014784",
    siret: "30001478400023",
    platform: MOCK_PLATFORM,
    effectiveDate: "2026-09-01",
  },
  {
    idInstance: 3,
    addressingIdentifier: "412568909_41256890900011",
    siren: "412568909",
    siret: "41256890900011",
    platform: MOCK_PLATFORM,
    effectiveDate: "2026-09-01",
  },
  {
    idInstance: 4,
    addressingIdentifier: "217500032_21750003200016_SERV-FINANCES",
    siren: "217500032",
    siret: "21750003200016",
    routingIdentifier: "SERV-FINANCES",
    platform: MOCK_PLATFORM,
    effectiveDate: "2026-09-01",
  },
  {
    idInstance: 5,
    addressingIdentifier: "217500032_21750003200016_SERV-TECHNIQUE",
    siren: "217500032",
    siret: "21750003200016",
    routingIdentifier: "SERV-TECHNIQUE",
    platform: MOCK_PLATFORM,
    effectiveDate: "2026-09-01",
  },
  {
    idInstance: 6,
    addressingIdentifier: "521876342",
    siren: "521876342",
    platform: OTHER_PLATFORM,
    effectiveDate: "2026-09-01",
  },
];

export type DirectoryResource = "siren" | "siret" | "routing-code" | "directory-line";

interface ResourceDef<T extends object> {
  items: readonly T[];
  // Critères acceptés dans `filters` : égalité stricte, sauf ceux de `contains`.
  filters: readonly (keyof T & string)[];
  contains?: readonly (keyof T & string)[];
}

interface AnyResourceDef {
  items: readonly object[];
  filters: readonly string[];
  contains?: readonly string[];
}

function defineResource<T extends object>(def: ResourceDef<T>): AnyResourceDef {
  return def;
}

const RESOURCES: Record<DirectoryResource, AnyResourceDef> = {
  siren: defineResource<LegalUnit>({
    items: LEGAL_UNITS,
    filters: ["siren", "businessName", "entityType", "administrativeStatus"],
    contains: ["businessName"],
  }),
  siret: defineResource<Facility>({
    items: FACILITIES,
    filters: ["siret", "siren", "name", "facilityType", "administrativeStatus"],
    contains: ["name"],
  }),
  "routing-code": defineResource<RoutingCode>({
    items: ROUTING_CODES,
    filters: ["siret", "routingIdentifier", "administrativeStatus"],
  }),
  "directory-line": defineResource<DirectoryLine>({
    items: DIRECTORY_LINES,
    filters: ["addressingIdentifier", "siren", "siret", "routingIdentifier"],
  }),
};

export const MAX_RESULTS = 200;

export interface DirectorySearchParams {
  filters?: Record<string, unknown>;
  limit?: number;
  ignore?: number;
}

export interface DirectorySearchResult {
  total: number;
  limit: number;
  ignore: number;
  results: unknown[];
}

export class DirectoryFilterError extends Error {}

function normalize(value: unknown): string {
  return String(value).toLocaleLowerCase("fr");
}

export function searchDirectory(
  resource: DirectoryResource,
  { filters = {}, limit = MAX_RESULTS, ignore = 0 }: DirectorySearchParams,
): DirectorySearchResult {
  const def = RESOURCES[resource];
  const allowed = def.filters;
  const contains = def.contains ?? [];
  for (const [key, value] of Object.entries(filters)) {
    if (!allowed.includes(key)) {
      throw new DirectoryFilterError(
        `Critère inconnu '${key}' pour ${resource} (acceptés : ${allowed.join(", ")}).`,
      );
    }
    if (!["string", "number", "boolean"].includes(typeof value)) {
      throw new DirectoryFilterError(`Le critère '${key}' doit être une valeur simple.`);
    }
  }
  const matches = def.items.filter((item) =>
    Object.entries(filters).every(([key, expected]) => {
      const actual = (item as Record<string, unknown>)[key];
      if (actual === undefined) {
        return false;
      }
      if (contains.includes(key)) {
        return normalize(actual).includes(normalize(expected));
      }
      return String(actual) === String(expected);
    }),
  );
  const size = Math.min(limit, MAX_RESULTS);
  return {
    total: matches.length,
    limit: size,
    ignore,
    results: matches.slice(ignore, ignore + size),
  };
}

export function findLegalUnit(siren: string): LegalUnit | undefined {
  return LEGAL_UNITS.find((u) => u.siren === siren);
}

export function findFacility(siret: string): Facility | undefined {
  return FACILITIES.find((f) => f.siret === siret);
}

export function findRoutingCode(siret: string, routingIdentifier: string): RoutingCode | undefined {
  return ROUTING_CODES.find((r) => r.siret === siret && r.routingIdentifier === routingIdentifier);
}

export function findDirectoryLine(addressingIdentifier: string): DirectoryLine | undefined {
  return DIRECTORY_LINES.find((l) => l.addressingIdentifier === addressingIdentifier);
}

export function findByInstance(resource: DirectoryResource, idInstance: number): unknown {
  return (RESOURCES[resource].items as readonly { idInstance: number }[]).find(
    (item) => item.idInstance === idInstance,
  );
}
