import { secrets } from "base44:runtime";
import { CHECKLIST_TEMPLATE } from "@/lib/constants";

const DAY = 86400000;
const today = () => new Date().toISOString().slice(0, 10);

const daysSince = (value) => {
  if (!value) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / DAY));
};

const normKey = (value) =>
  String(value ?? "")
    .toUpperCase()
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/\b(LLC|L L C|INC|PC|P C|LTD|CO)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const cleanName = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/\s*\.\s*$/, "")
    .trim();

const cleanPayerName = (value) => {
  const raw = cleanName(value);
  const fixes = {
    "HARVARD PILGRIM HEALTH": "Harvard Pilgrim Health",
    "PSYCHIATRIC CONSULTANTS WELLNESS OF ATLANTA": "Psychiatric Consultants Wellness of Atlanta",
  };
  return fixes[raw.toUpperCase()] || raw;
};

const num = (value) => {
  const n = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const list = async (client, name) => {
  const result = await client.entities[name].list({ limit: 500 });
  return Array.isArray(result) ? result : result?.items ?? [];
};

/* ---------------------------------------------------------------- automations */

export async function runAutomations({ client }) {
  const [providers, checklist, portals, applications, requests, settingsList, notifications] = await Promise.all([
    list(client, "Provider"),
    list(client, "ChecklistItem"),
    list(client, "PortalRequirement"),
    list(client, "Application"),
    list(client, "MissingRequest"),
    list(client, "AppSettings"),
    list(client, "Notification"),
  ]);
  const settings = settingsList[0] || {};
  const escalationDays = Number(settings.escalation_days ?? 3);
  const managerEmail = settings.manager_email || "";

  const users = await list(client, "User").catch(() => []);
  const adminEmails = users.filter((user) => user.role === "admin").map((user) => user.email).filter(Boolean);
  const emailForRep = (repName) => {
    if (!repName) return "";
    const match = users.find((user) => normKey(user.full_name) === normKey(repName));
    return match?.email || "";
  };
  const recipientsFor = (repName) => {
    const found = [emailForRep(repName), managerEmail, ...adminEmails].filter(Boolean);
    return [...new Set(found)].slice(0, 3);
  };

  const desired = [];
  let markedNoResponse = 0;

  providers.forEach((provider) => {
    const items = checklist.filter(
      (item) => item.provider_id === provider.id && item.state === "missing" && (item.required_by_payers || []).length,
    );
    const portalItems = portals.filter(
      (item) =>
        item.provider_id === provider.id &&
        item.state === "required_not_available" &&
        (item.required_by_payers || []).length,
    );
    if (!items.length && !portalItems.length) return;
    const names = [...items.map((item) => item.label), ...portalItems.map((item) => item.portal_name)];
    const flagged = [...items, ...portalItems].map((item) => item.flagged_date).filter(Boolean).sort();
    const days = flagged.length ? daysSince(flagged[0]) : 0;
    const recipients = recipientsFor(provider.assigned_rep);
    const message = `Missing: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` +${names.length - 5} more` : ""}`;

    recipients.forEach((email) => {
      desired.push({
        kind: `missing:${provider.id}`,
        assignee_email: email,
        title: `${provider.full_name} is missing ${names.length} item${names.length === 1 ? "" : "s"}`,
        message: `${message} · ${days} day${days === 1 ? "" : "s"} missing`,
        priority: "high",
        link: `/providers/${provider.id}?tab=readiness`,
        provider_id: provider.id,
        days_missing: days,
      });
    });

    if (days > escalationDays && managerEmail) {
      desired.push({
        kind: `escalation:${provider.id}`,
        assignee_email: managerEmail,
        title: `Escalation — ${provider.full_name} missing ${days} days`,
        message,
        priority: "high",
        link: `/providers/${provider.id}?tab=readiness`,
        provider_id: provider.id,
        days_missing: days,
      });
    }
  });

  applications
    .filter((app) => ["submitted", "in_process", "pending"].includes(app.status))
    .forEach((app) => {
      if (!app.next_followup_date || app.next_followup_date >= today()) return;
      const provider = providers.find((item) => item.id === app.provider_id);
      const recipients = recipientsFor(app.assigned_rep || provider?.assigned_rep);
      recipients.forEach((email) => {
        desired.push({
          kind: `followup:${app.id}`,
          assignee_email: email,
          title: `Follow-up overdue — ${app.payer_name}`,
          message: `${provider?.full_name || "Provider"} · next follow-up was ${app.next_followup_date}`,
          priority: "high",
          link: `/follow-ups`,
          provider_id: app.provider_id,
          days_missing: daysSince(app.next_followup_date),
        });
      });
    });

  applications
    .filter((app) => app.status === "pending" && app.blocked_by_application)
    .forEach((app) => {
      const blocking = applications.find((item) => item.id === app.blocked_by_application);
      if (!blocking || blocking.status !== "approved") return;
      const provider = providers.find((item) => item.id === app.provider_id);
      recipientsFor(app.assigned_rep || provider?.assigned_rep).forEach((email) => {
        desired.push({
          kind: `unblock:${app.id}`,
          assignee_email: email,
          title: `${blocking.payer_name} approved — ${app.payer_name} can proceed`,
          message: `${provider?.full_name || "Provider"} · dependency cleared, update the pending application`,
          priority: "high",
          link: `/credentialing`,
          provider_id: app.provider_id,
          days_missing: 0,
        });
      });
    });

  checklist
    .filter((item) => item.expires_on && item.state === "available")
    .forEach((item) => {
      const provider = providers.find((entry) => entry.id === item.provider_id);
      const daysLeft = Math.ceil((new Date(item.expires_on).getTime() - Date.now()) / DAY);
      if (daysLeft > 90 || daysLeft < -30) return;
      recipientsFor(provider?.assigned_rep).forEach((email) => {
        desired.push({
          kind: `expiry:${item.id}`,
          assignee_email: email,
          title: `${item.label} expires in ${daysLeft} days`,
          message: `${provider?.full_name || "Provider"} · expires ${item.expires_on}`,
          priority: daysLeft <= 30 ? "high" : "normal",
          link: `/providers/${item.provider_id}/documents`,
          provider_id: item.provider_id,
          days_missing: 0,
        });
      });
    });

  let created = 0;
  let updated = 0;
  for (const entry of desired) {
    const existing = notifications.find(
      (note) => note.kind === entry.kind && note.assignee_email === entry.assignee_email && !note.cleared,
    );
    if (existing) {
      if (existing.message !== entry.message || existing.priority !== entry.priority) {
        await client.entities.Notification.update(existing.id, {
          message: entry.message,
          priority: entry.priority,
          days_missing: entry.days_missing,
        });
        updated += 1;
      }
    } else {
      await client.entities.Notification.create({ ...entry, cleared: false });
      created += 1;
    }
  }

  const desiredKeys = new Set(desired.map((entry) => `${entry.kind}|${entry.assignee_email}`));
  let cleared = 0;
  for (const note of notifications) {
    if (note.cleared) continue;
    if (desiredKeys.has(`${note.kind}|${note.assignee_email}`)) continue;
    await client.entities.Notification.update(note.id, { cleared: true });
    cleared += 1;
  }

  for (const request of requests) {
    if (!["request_sent", "pending"].includes(request.status)) continue;
    if (!request.next_follow_up_date || request.next_follow_up_date >= today()) continue;
    await client.entities.MissingRequest.update(request.id, { status: "no_response" });
    markedNoResponse += 1;
  }

  return { created, updated, cleared, markedNoResponse, evaluated: desired.length };
}

/* ------------------------------------------------------------------- LinxMD */

export async function syncProvider({ client, providerId }) {
  const settingsList = await list(client, "AppSettings");
  const settings = settingsList[0] || {};
  const apiKey = secrets.get("LINXMD_API_KEY");

  if (!settings.linxmd_base_url || !apiKey) {
    return {
      ok: false,
      configured: false,
      message:
        "LinxMD is not connected yet. Save the base URL, API key and webhook secret in Settings > Integrations, or use the manual and CSV fallback.",
      required: [
        "Base URL (https://mylinxmd.com)",
        "API key or OAuth client credentials",
        "Webhook signing secret",
        "Endpoint contract: provider profile, intake checklist, selected insurances",
      ],
    };
  }

  return {
    ok: false,
    configured: true,
    message:
      "Credentials are saved, but LinxMD has not published the endpoint contract yet, so no request was sent. The required endpoints are listed in Settings > Integrations.",
    required: [
      "GET provider profile by LinxMD provider ID",
      "GET intake checklist and uploaded documents",
      "GET selected insurances (payer, state, line of business)",
      "Webhook: intake submitted",
    ],
    providerId,
  };
}

/* -------------------------------------------------------------------- import */

const TRACKER_SCHEMA = {
  type: "object",
  properties: {
    rows: {
      type: "array",
      items: {
        type: "object",
        properties: {
          practice_name: { type: "string" },
          provider_name: { type: "string" },
          state: { type: "string" },
          medicare_status: { type: "string" },
          medicaid_status: { type: "string" },
          notes: { type: "string" },
        },
      },
    },
  },
};

const SUBMISSION_SCHEMA = {
  type: "object",
  properties: {
    rows: {
      type: "array",
      items: {
        type: "object",
        properties: {
          date: { type: "string" },
          practice_name: { type: "string" },
          provider_name: { type: "string" },
          rep: { type: "string" },
          payer_name: { type: "string" },
          reference_number: { type: "string" },
          note: { type: "string" },
        },
      },
    },
  },
};

const firstArray = (output) => {
  if (Array.isArray(output)) return output;
  if (!output || typeof output !== "object") return [];
  const found = Object.values(output).find((value) => Array.isArray(value));
  return found || [];
};

export async function importSheet({ client, fileUrl, kind }) {
  const extracted = await client.integrations.Core.ExtractDataFromUploadedFile({
    file_url: fileUrl,
    json_schema: kind === "submissions" ? SUBMISSION_SCHEMA : TRACKER_SCHEMA,
  });

  if (extracted?.status !== "success") {
    return { ok: false, error: extracted?.details || "The file could not be read.", changes: [] };
  }

  const rows = firstArray(extracted.output).filter((row) => row && (row.provider_name || row.practice_name));
  if (!rows.length) return { ok: false, error: "No provider rows were found in that sheet.", changes: [] };

  const [practices, providers, applications] = await Promise.all([
    list(client, "Practice"),
    list(client, "Provider"),
    list(client, "Application"),
  ]);

  const changes = [];
  const practiceByName = new Map(practices.map((practice) => [normKey(practice.name), practice]));
  const providerByName = new Map(providers.map((provider) => [normKey(provider.full_name), provider]));
  const appKeys = new Set(applications.map((app) => `${app.provider_id}|${normKey(app.payer_name)}|${app.state}`));

  let createdPractices = 0;
  let createdProviders = 0;
  let createdApplications = 0;
  let skipped = 0;

  for (const row of rows) {
    const practiceName = cleanName(row.practice_name);
    const providerName = cleanName(row.provider_name);
    const state = cleanName(row.state).toUpperCase().slice(0, 2);

    if (!providerName) {
      skipped += 1;
      changes.push({ type: "skipped", detail: `Row without a provider name: ${practiceName}` });
      continue;
    }

    let practice = practiceName ? practiceByName.get(normKey(practiceName)) : null;
    if (!practice && practiceName) {
      practice = await client.entities.Practice.create({
        name: practiceName,
        state: state || "",
        notes: cleanName(row.notes).slice(0, 400),
      });
      practiceByName.set(normKey(practiceName), practice);
      createdPractices += 1;
      changes.push({ type: "practice_created", detail: practiceName });
    } else if (practice && practiceName && practice.name !== practiceName) {
      changes.push({ type: "practice_merged", detail: `"${practiceName}" matched existing "${practice.name}"` });
    }

    let provider = providerByName.get(normKey(providerName));
    if (!provider) {
      provider = await client.entities.Provider.create({
        full_name: providerName,
        practice_id: practice?.id || "",
        states: state ? [state] : [],
        intake_status: "manual",
        active: true,
        assigned_rep: kind === "submissions" ? cleanName(row.rep) : "",
      });
      providerByName.set(normKey(providerName), provider);
      createdProviders += 1;
      changes.push({ type: "provider_created", detail: providerName });
    } else {
      const patch = {};
      if (!provider.practice_id && practice?.id) patch.practice_id = practice.id;
      if (state && !(provider.states || []).includes(state)) patch.states = [...(provider.states || []), state];
      if (Object.keys(patch).length) await client.entities.Provider.update(provider.id, patch);
      changes.push({ type: "provider_matched", detail: providerName });
    }

    if (kind === "submissions") {
      const payerName = cleanPayerName(row.payer_name);
      if (!payerName) {
        skipped += 1;
        continue;
      }
      const key = `${provider.id}|${normKey(payerName)}|${state}`;
      if (appKeys.has(key)) {
        skipped += 1;
        changes.push({ type: "skipped", detail: `Duplicate application: ${providerName} · ${payerName}` });
        continue;
      }
      const submittedDate = row.date ? new Date(row.date).toISOString().slice(0, 10) : today();
      await client.entities.Application.create({
        provider_id: provider.id,
        payer_name: payerName,
        state,
        line_of_business: "Commercial",
        status: "submitted",
        submitted_date: submittedDate,
        reference_number: cleanName(row.reference_number),
        assigned_rep: cleanName(row.rep),
        last_followup_date: submittedDate,
      });
      appKeys.add(key);
      createdApplications += 1;
      changes.push({ type: "application_created", detail: `${providerName} · ${payerName}` });
    } else {
      const statuses = [
        ["Medicare", row.medicare_status],
        ["Medicaid", row.medicaid_status],
      ];
      for (const [line, status] of statuses) {
        const text = String(status || "").toLowerCase();
        if (!text || text.includes("not required") || text === " ") continue;
        const payerName = line === "Medicare" ? "Medicare PECOS" : `${state || "State"} Medicaid`;
        const key = `${provider.id}|${normKey(payerName)}|${state}`;
        if (appKeys.has(key)) continue;
        const mapped = text.includes("approved")
          ? "approved"
          : text.includes("process")
            ? "in_process"
            : text.includes("panel closed")
              ? "panel_closed"
              : "submitted";
        await client.entities.Application.create({
          provider_id: provider.id,
          payer_name: payerName,
          state,
          line_of_business: line,
          status: mapped,
          submitted_date: today(),
          assigned_rep: provider.assigned_rep || "",
          last_worked_date: today(),
          expected_duration_days: 45,
        });
        appKeys.add(key);
        createdApplications += 1;
        changes.push({ type: "application_created", detail: `${providerName} · ${payerName} (${mapped})` });
      }
    }
  }

  return {
    ok: true,
    changes,
    counts: { createdPractices, createdProviders, createdApplications, skipped, rows: rows.length },
  };
}

/* --------------------------------------------------------------------- vault */

async function vaultKey() {
  const raw = secrets.get("PORTAL_VAULT_KEY");
  if (!raw) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const toBase64 = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

export async function savePortalSecret({ client, user, payload }) {
  if (!(user.role === "admin" || user.app_role === "manager" || user.app_role === "admin")) {
    return { ok: false, error: "Only managers can store portal logins." };
  }
  const key = await vaultKey();
  if (!key) return { ok: false, error: "Portal vault key is not configured yet (PORTAL_VAULT_KEY)." };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(payload.secret));

  const record = {
    practice_id: payload.practiceId || "",
    provider_id: payload.providerId || "",
    portal: payload.portal,
    label: payload.label || "",
    username: payload.username,
    secret_cipher: toBase64(cipher),
    secret_iv: toBase64(iv),
    notes: payload.notes || "",
    updated_by: user.email,
  };

  if (payload.id) {
    await client.entities.PortalCredential.update(payload.id, record);
  } else {
    await client.entities.PortalCredential.create(record);
  }
  await client.entities.AuditLog.create({
    actor: user.full_name || user.email,
    actor_email: user.email,
    action: "create",
    entity: "PortalCredential",
    summary: `Stored portal login for ${payload.portal} (${payload.username})`,
  });
  return { ok: true };
}

export async function listPortalSecrets({ client, user }) {
  if (!(user.role === "admin" || user.app_role === "manager" || user.app_role === "admin")) {
    return { ok: false, error: "Only managers can see portal logins.", items: [] };
  }
  const items = await list(client, "PortalCredential");
  return {
    ok: true,
    items: items.map((item) => ({
      id: item.id,
      portal: item.portal,
      label: item.label,
      username: item.username,
      notes: item.notes,
      practice_id: item.practice_id,
      provider_id: item.provider_id,
      updated_by: item.updated_by,
      updated_date: item.updated_date,
    })),
  };
}

export async function revealPortalSecret({ client, user, id }) {
  if (!(user.role === "admin" || user.app_role === "manager" || user.app_role === "admin")) {
    return { ok: false, error: "Only managers can reveal portal logins." };
  }
  const key = await vaultKey();
  if (!key) return { ok: false, error: "Portal vault key is not configured yet (PORTAL_VAULT_KEY)." };
  const record = await client.entities.PortalCredential.get(id);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(record.secret_iv) },
    key,
    fromBase64(record.secret_cipher),
  );
  await client.entities.AuditLog.create({
    actor: user.full_name || user.email,
    actor_email: user.email,
    action: "reveal",
    entity: "PortalCredential",
    entity_id: id,
    summary: `Revealed portal login for ${record.portal}`,
  });
  return { ok: true, secret: new TextDecoder().decode(plain) };
}

/* ------------------------------------------------------- provider bulk import */

const PROVIDER_INTAKE_SCHEMA = {
  type: "object",
  properties: {
    rows: {
      type: "array",
      items: {
        type: "object",
        properties: {
          practice_name: { type: "string" },
          provider_name: { type: "string" },
          credentials: { type: "string" },
          specialty: { type: "string" },
          npi: { type: "string" },
          caqh_id: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          state: { type: "string" },
          rep: { type: "string" },
          payers: {
            type: "string",
            description:
              "Comma-separated names of every payer with a ticked box in section 4 (Payers List), plus any written-in 'Other payer' names. Only ticked ones.",
          },
          board_certified: { type: "string", description: "Yes, No or Not Applicable, only if ticked" },
          caqh_username: { type: "string" },
          pecos_username: { type: "string", description: "PECOS/NPPES username. Never any password or SSN." },
          state_license_no: { type: "string" },
          group_npi: { type: "string" },
          tax_id: { type: "string", description: "Group EIN / Tax ID" },
          mailing_address: { type: "string", description: "Mailing/Billing address, or primary service location" },
          office_phone: { type: "string", description: "Appointment phone" },
          office_email: { type: "string" },
          contact_name: { type: "string", description: "Contact person name" },
        },
      },
      description:
        "One row for the provider on the LinxMD Credentialing & Recredentialing Checklist: Provider Name, Individual NPI, Specialty, Cell #, and Section 2 group/practice details. Read the filled form-field values. Ignore passwords and SSN.",
    },
  },
};

const splitPayers = (value) =>
  String(value || "")
    .split(/[,;|]/)
    .map((part) => cleanPayerName(part))
    .filter(Boolean);

export async function ingestProviders({ client, rows, source = "import" }) {
  const [practices, providers, payers] = await Promise.all([
    list(client, "Practice"),
    list(client, "Provider"),
    list(client, "Payer"),
  ]);

  const changes = [];
  const practiceByName = new Map(practices.map((p) => [normKey(p.name), p]));
  const providerByName = new Map(providers.map((p) => [normKey(p.full_name), p]));
  let createdPractices = 0;
  let createdProviders = 0;
  let createdTargets = 0;
  let skipped = 0;

  for (const row of rows) {
    const providerName = cleanName(row.provider_name);
    const practiceName = cleanName(row.practice_name);
    const state = cleanName(row.state).toUpperCase().slice(0, 2);

    if (!providerName) {
      skipped += 1;
      changes.push({ type: "skipped", detail: "Row without a provider name" });
      continue;
    }

    let practice = null;
    if (practiceName) {
      practice = practiceByName.get(normKey(practiceName));
      if (!practice) {
        practice = await client.entities.Practice.create({
          name: practiceName,
          state,
          contact_name: cleanName(row.contact_name) || providerName,
          email: cleanName(row.office_email) || cleanName(row.email),
          phone: cleanName(row.office_phone) || cleanName(row.phone),
          notes: [
            row.group_npi && `Group NPI: ${cleanName(row.group_npi)}`,
            row.tax_id && `Tax ID: ${cleanName(row.tax_id)}`,
            row.mailing_address && `Address: ${cleanName(row.mailing_address)}`,
          ]
            .filter(Boolean)
            .join("\n"),
        });
        practiceByName.set(normKey(practiceName), practice);
        createdPractices += 1;
        changes.push({ type: "practice_created", detail: practiceName });
      }
    }

    let provider = providerByName.get(normKey(providerName));
    if (!provider) {
      provider = await client.entities.Provider.create({
        full_name: providerName,
        practice_id: practice?.id || "",
        credentials: cleanName(row.credentials),
        specialty: cleanName(row.specialty),
        npi: cleanName(row.npi),
        caqh_id: cleanName(row.caqh_id),
        email: cleanName(row.email),
        phone: cleanName(row.phone),
        states: state ? [state] : [],
        assigned_rep: cleanName(row.rep),
        intake_status: "manual",
        app_total: num(row.no_of_applications),
        app_approved: num(row.approved),
        app_pending: num(row.pending),
        app_rejected: num(row.rejected),
        app_submitted: num(row.submitted),
        app_suspended: num(row.suspended),
        active: true,
        description: [
          row.state_license_no && `State licence no: ${cleanName(row.state_license_no)}`,
          row.board_certified && `Board certified: ${cleanName(row.board_certified)}`,
          row.caqh_username && `CAQH username: ${cleanName(row.caqh_username)}`,
          row.pecos_username && `PECOS/NPPES username: ${cleanName(row.pecos_username)}`,
        ]
          .filter(Boolean)
          .join(" · ")
          .slice(0, 1000),
      });
      providerByName.set(normKey(providerName), provider);
      createdProviders += 1;
      changes.push({ type: "provider_created", detail: providerName });

      await client.entities.PortalRequirement.create({
        provider_id: provider.id,
        portal_name: "CAQH ProView",
        required_by_payers: [],
        state: "required_not_available",
        notes: "Created automatically for every provider.",
        flagged_date: today(),
      });

      const payerNames = splitPayers(row.payers);
      const payerObjs = payerNames
        .map((name) => ({ name, type: payers.find((p) => normKey(p.name) === normKey(name))?.type }))
        .filter((p) => p.name);

      if (payerObjs.length) {
        await client.entities.ProviderPayerTarget.bulkCreate(
          payerObjs.map((p) => ({
            provider_id: provider.id,
            payer_id: payers.find((pp) => normKey(pp.name) === normKey(p.name))?.id || "",
            payer_name: p.name,
            state,
            line_of_business: p.type === "Medicare" ? "Medicare" : p.type === "Medicaid" ? "Medicaid" : "Commercial",
            source,
          })),
        );
        createdTargets += payerObjs.length;
      }

      const templateItems = CHECKLIST_TEMPLATE.filter((item) => {
        if (item.scope === "all") return true;
        const types = payerObjs.map((p) => p.type);
        if (item.scope === "commercial") return types.some((t) => t === "Commercial" || t === "Medicare Advantage");
        if (item.scope === "medicaid") return types.includes("Medicaid");
        if (item.scope === "medicare") return types.includes("Medicare");
        return true;
      });

      if (templateItems.length) {
        await client.entities.ChecklistItem.bulkCreate(
          templateItems.map((item) => ({
            provider_id: provider.id,
            label: item.label,
            category: item.category,
            required_by_payers: payerNames,
            state: "missing",
            source,
            flagged_date: today(),
          })),
        );
      }
    } else {
      const patch = {};
      if (!provider.practice_id && practice?.id) patch.practice_id = practice.id;
      if (state && !(provider.states || []).includes(state)) patch.states = [...(provider.states || []), state];
      if (!provider.npi && row.npi) patch.npi = cleanName(row.npi);
      if (!provider.specialty && row.specialty) patch.specialty = cleanName(row.specialty);
      ["no_of_applications", "approved", "pending", "rejected", "submitted", "suspended"].forEach((field) => {
        const target = field === "no_of_applications" ? "app_total" : `app_${field}`;
        const n = num(row[field]);
        if (n > 0) patch[target] = n;
      });
      if (Object.keys(patch).length) await client.entities.Provider.update(provider.id, patch);
      changes.push({ type: "provider_matched", detail: providerName });
    }
  }

  return {
    ok: true,
    changes,
    counts: { createdPractices, createdProviders, createdTargets, skipped, rows: rows.length },
  };
}

export async function importProvidersFromCsv({ client, user, rows }) {
  const result = await ingestProviders({ client, rows, source: "import" });
  await client.entities.AuditLog.create({
    actor: user?.full_name || user?.email,
    actor_email: user?.email,
    action: "import",
    entity: "Provider",
    summary: `CSV import: ${result.counts.createdProviders} providers, ${result.counts.createdPractices} practices`,
  });
  return result;
}

export async function importProvidersFromPdf({ client, user, fileUrl }) {
  const extracted = await client.integrations.Core.ExtractDataFromUploadedFile({
    file_url: fileUrl,
    json_schema: PROVIDER_INTAKE_SCHEMA,
  });
  if (extracted?.status !== "success") {
    return { ok: false, error: extracted?.details || "The PDF could not be read.", changes: [] };
  }
  const rows = firstArray(extracted.output).filter((r) => r && r.provider_name);
  if (!rows.length) return { ok: false, error: "No providers were found in that PDF.", changes: [] };
  const result = await ingestProviders({ client, rows, source: "import" });
  await client.entities.AuditLog.create({
    actor: user?.full_name || user?.email,
    actor_email: user?.email,
    action: "import",
    entity: "Provider",
    summary: `PDF import: ${result.counts.createdProviders} providers, ${result.counts.createdPractices} practices`,
  });
  return result;
}

/* ------------------------------------------------------ credentialing grid */

const CRED_GRID_SCHEMA = {
  type: "object",
  properties: {
    practice_name: {
      type: "string",
      description: "The practice/client name from the workbook header or sheet title.",
    },
    summary: {
      type: "object",
      properties: {
        total: { type: "number" },
        approved: { type: "number" },
        pending: { type: "number" },
        submitted: { type: "number" },
        in_process: { type: "number" },
      },
    },
    cred_updates: {
      type: "array",
      description: "Rows from the Cred Updates sheet (after the summary block): one per payer/provider status.",
      items: {
        type: "object",
        properties: {
          payer: { type: "string" },
          provider_name: { type: "string" },
          status: { type: "string" },
          submission_date: { type: "string" },
          turnaround_time: { type: "string" },
          remarks: { type: "string" },
          followup_date_remarks: { type: "string" },
        },
      },
    },
    panel_closed: {
      type: "array",
      description: "Rows from the Panel Closed sheet.",
      items: {
        type: "object",
        properties: {
          payer: { type: "string" },
          provider_name: { type: "string" },
          status: { type: "string" },
          submission_date: { type: "string" },
          remarks: { type: "string" },
        },
      },
    },
    approved: {
      type: "array",
      description: "Rows from the Approved sheet.",
      items: {
        type: "object",
        properties: {
          payer: { type: "string" },
          provider_name: { type: "string" },
          status: { type: "string" },
          effective_date: { type: "string" },
          recred_date: { type: "string" },
          provider_id: { type: "string" },
          lobs: { type: "string" },
        },
      },
    },
  },
};

const mapGridStatus = (raw) => {
  const t = String(raw || "").toLowerCase().trim();
  if (!t) return "submitted";
  if (t.includes("panel closed") || t === "closed") return "panel_closed";
  if (t.includes("inn") || t === "approved" || t.includes("in network") || t.includes("complete")) return "approved";
  if (t.includes("in process") || t.includes("in-process") || t.includes("processing") || t.includes("under review"))
    return "in_process";
  if (t.includes("pending")) return "pending";
  if (t.includes("denied") || t.includes("declined") || t.includes("rejected")) return "denied";
  if (t.includes("not started") || t === "new" || t === "to do") return "not_started";
  if (t.includes("submitted")) return "submitted";
  return "submitted";
};

const gridLobFor = (payerName) => {
  const n = String(payerName || "").toLowerCase();
  if (n.includes("medicaid")) return "Medicaid";
  if (n.includes("medicare")) return "Medicare";
  return "Commercial";
};

const parseGridDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  const m = String(value).match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${year}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  }
  return "";
};

const parseGridDays = (value) => {
  const m = String(value || "").match(/(\d+)/);
  return m ? Number(m[1]) : null;
};

const stringifyId = (value) => (value == null ? "" : String(value).replace(/\.0+$/, "").trim());

export async function importCredentialingGrid({ client, user, fileUrl, practiceId }) {
  const extracted = await client.integrations.Core.ExtractDataFromUploadedFile({
    file_url: fileUrl,
    json_schema: CRED_GRID_SCHEMA,
  });
  if (extracted?.status !== "success") {
    return { ok: false, error: extracted?.details || "The file could not be read.", changes: [] };
  }
  const grid = extracted.output || {};
  const practiceNameFromFile = cleanName(grid.practice_name || "");

  const [practices, providers, payers, applications] = await Promise.all([
    list(client, "Practice"),
    list(client, "Provider"),
    list(client, "Payer"),
    list(client, "Application"),
  ]);

  let practice = practiceId ? practices.find((p) => p.id === practiceId) : null;
  if (!practice && practiceNameFromFile) {
    practice =
      practices.find((p) => normKey(p.name) === normKey(practiceNameFromFile)) ||
      (await client.entities.Practice.create({
        name: practiceNameFromFile,
        state: "",
        notes: "Created from credentialing grid import.",
      }));
  }
  const practiceState = practice?.state || "";
  const practiceIdResolved = practice?.id || "";

  const providerByName = new Map(providers.map((p) => [normKey(p.full_name), p]));
  const payerByName = new Map(payers.map((p) => [normKey(p.name), p]));
  const appKey = (providerId, payerName, state) => `${providerId}|${normKey(payerName)}|${state}`;
  const appMap = new Map(
    applications.map((a) => [appKey(a.provider_id, a.payer_name, a.state || ""), a]),
  );

  const changes = [];
  let createdProviders = 0;
  let createdApplications = 0;
  let updatedApplications = 0;
  let createdFollowups = 0;

  const resolveProvider = async (name) => {
    const clean = cleanName(name);
    if (!clean) return null;
    let provider = providerByName.get(normKey(clean));
    if (!provider) {
      provider = await client.entities.Provider.create({
        full_name: clean,
        practice_id: practiceIdResolved,
        states: practiceState ? [practiceState] : [],
        intake_status: "manual",
        active: true,
      });
      providerByName.set(normKey(clean), provider);
      createdProviders += 1;
      changes.push({ type: "provider_created", detail: clean });
    } else if (!provider.practice_id && practiceIdResolved) {
      await client.entities.Provider.update(provider.id, { practice_id: practiceIdResolved });
    }
    return provider;
  };

  const resolvePayer = async (name) => {
    const clean = cleanPayerName(name);
    if (!clean) return null;
    let payer = payerByName.get(normKey(clean));
    if (!payer) {
      const lob = gridLobFor(clean);
      payer = await client.entities.Payer.create({
        name: clean,
        type: lob === "Medicare" ? "Medicare" : lob === "Medicaid" ? "Medicaid" : "Commercial",
        states: practiceState ? [practiceState] : [],
        active: true,
      });
      payerByName.set(normKey(clean), payer);
      changes.push({ type: "payer_created", detail: clean });
    }
    return payer;
  };

  const upsert = async (row, sheet) => {
    const provider = await resolveProvider(row.provider_name);
    const payer = await resolvePayer(row.payer);
    if (!provider || !payer) {
      changes.push({ type: "skipped", detail: "Row missing provider or payer" });
      return;
    }
    const state = practiceState || "";
    const status = mapGridStatus(row.status);
    const lob = gridLobFor(payer.name);
    const key = appKey(provider.id, payer.name, state);
    const submittedDate = parseGridDate(row.submission_date);
    const effectiveDate = parseGridDate(row.effective_date);
    const recredDate = parseGridDate(row.recred_date);
    const turnDays = parseGridDays(row.turnaround_time);
    const description = [
      recredDate && `Re-cred: ${recredDate}`,
      row.lobs && `LOBs: ${cleanName(row.lobs)}`,
      row.remarks && `Remarks: ${cleanName(row.remarks)}`,
      row.followup_date_remarks && `Follow-up: ${cleanName(row.followup_date_remarks)}`,
    ]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 1000);

    const patch = {
      provider_id: provider.id,
      payer_id: payer.id,
      payer_name: payer.name,
      state,
      line_of_business: lob,
      status,
      submitted_date: submittedDate || today(),
      last_worked_date: today(),
      description,
    };
    if (turnDays != null) patch.payer_stated_processing_days = turnDays;
    if (effectiveDate) patch.effective_date = effectiveDate;
    if (row.provider_id) patch.payer_provider_id = stringifyId(row.provider_id);
    if (sheet === "panel_closed") {
      patch.panel_closed_note = cleanName(row.remarks) || "";
      patch.panel_closed_date = submittedDate || "";
    }
    if (sheet === "cred_updates") {
      const fu = parseGridDate(row.followup_date_remarks);
      if (fu) patch.next_followup_date = fu;
      if (submittedDate) patch.last_followup_date = submittedDate;
    }
    if (status === "pending") patch.pending_note = cleanName(row.remarks) || "";

    let app = appMap.get(key);
    if (app) {
      const fromStatus = app.status;
      await client.entities.Application.update(app.id, patch);
      app = { ...app, ...patch };
      appMap.set(key, app);
      updatedApplications += 1;
      changes.push({ type: "application_updated", detail: `${provider.full_name} · ${payer.name} (${status})` });
      if (fromStatus !== status) {
        await client.entities.StatusHistory.create({
          application_id: app.id,
          from_status: fromStatus,
          to_status: status,
          reason: `Credentialing grid import (${sheet})`,
          changed_by: user?.full_name || user?.email || "import",
          date: today(),
        });
      }
    } else {
      app = await client.entities.Application.create(patch);
      appMap.set(key, app);
      createdApplications += 1;
      changes.push({ type: "application_created", detail: `${provider.full_name} · ${payer.name} (${status})` });
      await client.entities.StatusHistory.create({
        application_id: app.id,
        from_status: "not_started",
        to_status: status,
        reason: `Credentialing grid import (${sheet})`,
        changed_by: user?.full_name || user?.email || "import",
        date: today(),
      });
    }

    const remarkText = cleanName(row.remarks || row.followup_date_remarks);
    if (remarkText) {
      const fdate = parseGridDate(row.followup_date_remarks) || submittedDate || today();
      await client.entities.Followup.create({
        application_id: app.id,
        provider_id: provider.id,
        date: fdate,
        method: "email",
        summary: remarkText.slice(0, 500),
        outcome:
          status === "approved" ? "approved" : status === "denied" ? "denied" : status === "in_process" ? "progress" : "no_change",
        author: user?.full_name || user?.email || "import",
      });
      createdFollowups += 1;
    }
  };

  for (const row of grid.cred_updates || []) await upsert(row, "cred_updates");
  for (const row of grid.panel_closed || []) await upsert(row, "panel_closed");
  for (const row of grid.approved || []) await upsert(row, "approved");

  await client.entities.AuditLog.create({
    actor: user?.full_name || user?.email,
    actor_email: user?.email,
    action: "import",
    entity: "Application",
    summary: `Credentialing grid import: ${createdApplications} new, ${updatedApplications} updated, ${createdFollowups} follow-ups`,
  });

  return {
    ok: true,
    changes,
    counts: {
      createdProviders,
      createdApplications,
      updatedApplications,
      createdFollowups,
      rows: (grid.cred_updates?.length || 0) + (grid.panel_closed?.length || 0) + (grid.approved?.length || 0),
      skipped: changes.filter((c) => c.type === "skipped").length,
    },
    practice: practice ? { id: practice.id, name: practice.name } : null,
    summary: grid.summary || null,
  };
}