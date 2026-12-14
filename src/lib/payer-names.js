// One insurance name per company, no plan or product names.
const RULES = [
  [/anthem|bcbs|blue\s*cross|blue\s*sh[ie]+ld|healthy\s*blue|highmark|carefirst|wellpoint/i, "BCBS"],
  [/\buhc\b|united\s*health|unitedhealth|united\s*behavioral|optum|oxford/i, "UHC"],
  [/aetna/i, "Aetna"],
  [/cigna|evernorth/i, "Cigna"],
  [/humana/i, "Humana"],
  [/tricare|triwest/i, "Tricare"],
  [/molina/i, "Molina"],
  [/ambetter/i, "Ambetter"],
  [/oscar/i, "Oscar"],
  [/kaiser/i, "Kaiser Permanente"],
  [/medical\s*mutual/i, "Medical Mutual"],
  [/multiplan/i, "Multiplan"],
  [/^champ\s*va$/i, "CHAMPVA"],
  [/veter[a-z]*\s*affairs|^va\b/i, "VA"],
  [/fallon/i, "Fallon Health"],
  [/carelon/i, "Carelon"],
  [/well\s*care/i, "Wellcare"],
  [/clover/i, "Clover"],
  [/ameri\s*health/i, "AmeriHealth"],
  [/wellsense|bmc\s*healthnet/i, "WellSense"],
  [/allways|mass\s*general\s*brigham/i, "Mass General Brigham Health Plan"],
  [/health\s*new\s*england/i, "Health New England"],
  [/modivcare|motivecare/i, "Modivcare"],
  [/caresour/i, "CareSource"],
  [/^(nc|delaware|virginia)\s*medicaid|^medicaid\s*md$/i, "Medicaid"],
];

export function normalizePayerName(value) {
  const name = String(value || "").replace(/\s+/g, " ").trim();
  if (!name) return name;
  const rule = RULES.find(([pattern]) => pattern.test(name));
  return rule ? rule[1] : name;
}