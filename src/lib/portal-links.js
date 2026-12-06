const PORTAL_LINKS = {
  pecos: "https://pecos.cms.hhs.gov/pecos/login.do",
  caqh: "https://proview.caqh.org/",
  availity: "https://apps.availity.com/",
  uhcoptum: "https://www.uhcprovider.com/",
  cigna: "https://cignaforhcp.cigna.com/",
  horizon: "https://navinet.navimedix.com/",
};

const MEDICAID_LINKS = {
  AZ: "https://www.azahcccs.gov/PlansProviders/",
  CA: "https://pave.dhcs.ca.gov/",
  CO: "https://hcpf.colorado.gov/provider-enrollment",
  DC: "https://www.dc-medicaid.com/",
  FL: "https://www.flmmis.com/",
  GA: "https://www.mmis.georgia.gov/",
  MD: "https://eprep.health.maryland.gov/",
  NJ: "https://www.njmmis.com/",
  NY: "https://www.emedny.org/",
  PA: "https://www.dhs.pa.gov/providers/",
  TX: "https://www.tmhp.com/",
};

const key = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function portalLink(portal, state) {
  if (key(portal) === "medicaid") return MEDICAID_LINKS[String(state || "").toUpperCase()] || "";
  return PORTAL_LINKS[key(portal)] || "";
}