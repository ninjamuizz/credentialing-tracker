import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const ENTITY_MAP = {
  practices: "Practice",
  providers: "Provider",
  payers: "Payer",
  targets: "ProviderPayerTarget",
  checklistItems: "ChecklistItem",
  portalRequirements: "PortalRequirement",
  requests: "MissingRequest",
  applications: "Application",
  followups: "Followup",
  attachments: "ApplicationAttachment",
  statusHistory: "StatusHistory",
  notifications: "Notification",
  settingsList: "AppSettings",
};

const EMPTY = Object.fromEntries(Object.keys(ENTITY_MAP).map((key) => [key, []]));

const TrackerContext = createContext(null);

const KEY_BY_ENTITY = Object.fromEntries(Object.entries(ENTITY_MAP).map(([key, name]) => [name, key]));

async function loadAll(entityName) {
  try {
    const result = await base44.entities[entityName].list({ limit: 500, sort: "-created_date" });
    return Array.isArray(result) ? result : result?.items ?? [];
  } catch (loadError) {
    // A role without read access to one list (403) must not take down the whole app.
    if (loadError?.status === 403 || loadError?.response?.status === 403) return [];
    throw loadError;
  }
}

export function TrackerProvider({ children }) {
  const { user } = useAuth();
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const entries = await Promise.all(
        Object.entries(ENTITY_MAP).map(async ([key, entityName]) => [key, await loadAll(entityName)]),
      );
      setData(Object.fromEntries(entries));
      setError(null);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
      setVersion((value) => value + 1);
    }
  }, []);

  // After a single save, reload only the list that changed instead of all 13.
  const refreshEntity = useCallback(async (entityName) => {
    const key = KEY_BY_ENTITY[entityName];
    if (!key) return;
    const items = await loadAll(entityName);
    setData((current) => ({ ...current, [key]: items }));
    setVersion((value) => value + 1);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => base44.entities.Notification.subscribe((event) => {
    setData((current) => ({ ...current, notifications: event.type === "delete"
      ? current.notifications.filter((note) => note.id !== event.id)
      : [event.data, ...current.notifications.filter((note) => note.id !== event.id)] }));
  }), []);

  useEffect(() => {
    let timer;
    const unsubscribe = base44.entities.Application.subscribe((event) => {
      setData((current) => ({ ...current, applications: event.type === "delete"
        ? current.applications.filter((app) => app.id !== event.id)
        : [event.data, ...current.applications.filter((app) => app.id !== event.id)] }));
      clearTimeout(timer);
      timer = setTimeout(() => setVersion((value) => value + 1), 1000);
    });
    return () => { clearTimeout(timer); unsubscribe(); };
  }, []);

  const logAudit = useCallback(
    async (action, entity, entityId, summary) => {
      try {
        await base44.entities.AuditLog.create({
          actor: user?.full_name || user?.email || "System",
          actor_email: user?.email || "",
          action,
          entity,
          entity_id: entityId || "",
          summary,
        });
      } catch {
        // Audit failures never block the user's action.
      }
    },
    [user],
  );

  const create = useCallback(
    async (entityName, payload, summary) => {
      const record = await base44.entities[entityName].create(payload);
      logAudit("create", entityName, record?.id, summary || `Created ${entityName}`);
      await refreshEntity(entityName);
      return record;
    },
    [logAudit, refreshEntity],
  );

  const update = useCallback(
    async (entityName, id, payload, summary) => {
      const record = await base44.entities[entityName].update(id, payload);
      logAudit("update", entityName, id, summary || `Updated ${entityName}`);
      await refreshEntity(entityName);
      return record;
    },
    [logAudit, refreshEntity],
  );

  const remove = useCallback(
    async (entityName, id, summary) => {
      await base44.entities[entityName].delete(id);
      logAudit("delete", entityName, id, summary || `Deleted ${entityName}`);
      await refreshEntity(entityName);
    },
    [logAudit, refreshEntity],
  );

  const recordStatusChange = useCallback(
    async (application, toStatus, reason, actorName) => {
      await base44.entities.StatusHistory.create({
        application_id: application.id,
        from_status: application.status,
        to_status: toStatus,
        reason: reason || "",
        changed_by: actorName || user?.full_name || user?.email || "System",
        date: new Date().toISOString(),
      });
      await refreshEntity("StatusHistory");
    },
    [user, refreshEntity],
  );

  const value = useMemo(
    () => ({
      ...data,
      settings: data.settingsList[0] || null,
      loading,
      error,
      version,
      refresh,
      refreshEntity,
      create,
      update,
      remove,
      logAudit,
      recordStatusChange,
      user,
    }),
    [data, loading, error, version, refresh, refreshEntity, create, update, remove, logAudit, recordStatusChange, user],
  );

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const context = useContext(TrackerContext);
  if (!context) throw new Error("useTracker must be used inside TrackerProvider");
  return context;
}